-- Z1-FUT live support chat on Supabase.
-- Run once in Supabase → SQL Editor. Then read your operator key:
--   select admin_key from support_config;
-- and enter it once in admin.html → Support (Live Chat).
--
-- Security model: the tables have RLS on and NO policies, so the public anon key cannot read or
-- write them directly. Everything goes through the functions below:
--   * a visitor only sees tickets created with their own random browser token;
--   * the operator functions require the admin key stored in support_config.

create extension if not exists pgcrypto;

create table if not exists public.support_tickets (
  id          text primary key,
  owner_token text not null,
  data        jsonb not null,
  updated_at  timestamptz not null default now()
);
create index if not exists support_tickets_owner on public.support_tickets (owner_token);
create index if not exists support_tickets_updated on public.support_tickets (updated_at desc);

create table if not exists public.support_config (
  id        int primary key default 1 check (id = 1),
  admin_key text not null default encode(gen_random_bytes(16), 'hex'),
  op_ping   timestamptz
);
insert into public.support_config (id) values (1) on conflict do nothing;

alter table public.support_tickets enable row level security;
alter table public.support_config  enable row level security;

-- helpers -------------------------------------------------------------------------------------
create or replace function public.support_ms() returns bigint language sql volatile as
$$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;

create or replace function public.support_mid() returns text language sql volatile as
$$ select substr(md5(random()::text || clock_timestamp()::text), 1, 10) $$;

-- operator online (heartbeat in the last 12 s) + real average first-reply time in minutes
create or replace function public.support_meta() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'online', coalesce((select op_ping > now() - interval '12 seconds' from support_config where id = 1), false),
    'avg', (select case when count(*) = 0 then null else greatest(1, round(avg(d) / 60000.0))::int end from (
      select (select min((m->>'at')::bigint) from jsonb_array_elements(t.data->'msgs') m where m->>'from' = 'op')
           - (select min((m->>'at')::bigint) from jsonb_array_elements(t.data->'msgs') m where m->>'from' = 'user') as d
      from support_tickets t order by t.updated_at desc limit 200) x where d > 0)
  )
$$;

create or replace function public.support_is_op(p_key text) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from support_config where id = 1 and admin_key = p_key) $$;

-- visitor --------------------------------------------------------------------------------------
create or replace function public.support_user_list(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select support_meta() || jsonb_build_object('tickets', coalesce((
    select jsonb_agg(data order by updated_at desc) from (
      select data, updated_at from support_tickets where owner_token = p_token order by updated_at desc limit 20) x), '[]'::jsonb))
$$;

create or replace function public.support_user_send(p_token text, p_owner text, p_text text, p_meta jsonb) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  t record; now_ms bigint := support_ms(); meta jsonb; msg jsonb; online boolean; new_id text;
begin
  if length(coalesce(p_token, '')) < 16 or length(p_token) > 64 then raise exception 'bad token'; end if;
  if length(trim(coalesce(p_text, ''))) = 0 or length(p_text) > 1000 then raise exception 'bad text'; end if;
  if octet_length(coalesce(p_meta, '{}')::text) > 6000 then raise exception 'meta too large'; end if;
  select coalesce(jsonb_object_agg(key, value), '{}') into meta from jsonb_each(coalesce(p_meta, '{}'))
    where key in ('nick', 'userId', 'guest', 'vip', 'lastOrder', 'snap');
  msg := jsonb_build_object('id', support_mid(), 'from', 'user', 'text', trim(p_text), 'at', now_ms);
  select * into t from support_tickets where owner_token = p_token and data->>'owner' = p_owner and data->>'status' = 'open'
    order by updated_at desc limit 1;
  if t.id is null then
    if (select count(*) from support_tickets where owner_token = p_token and updated_at > now() - interval '1 hour') >= 10 then
      raise exception 'too many tickets'; end if;
    select coalesce(op_ping > now() - interval '12 seconds', false) into online from support_config where id = 1;
    new_id := 'T-' || upper(substr(support_mid(), 1, 6));
    insert into support_tickets (id, owner_token, data) values (new_id, p_token,
      meta || jsonb_build_object('id', new_id, 'owner', p_owner, 'status', 'open', 'createdAt', now_ms, 'updatedAt', now_ms,
        'opRead', 0, 'userRead', now_ms, 'bonus', 0,
        'msgs', jsonb_build_array(msg, jsonb_build_object('id', support_mid(), 'from', 'bot', 'at', now_ms + 1, 'text',
          case when online then 'Your request has been passed to a free operator. Please wait for a reply in this window…'
               else 'Your request is saved. No operator is online right now: the reply will appear in this window as soon as one is.' end))));
  else
    if jsonb_array_length(t.data->'msgs') >= 400 then raise exception 'conversation too long'; end if;
    update support_tickets set updated_at = now(),
      data = (data || meta || jsonb_build_object('updatedAt', now_ms)) || jsonb_build_object('msgs', (data->'msgs') || jsonb_build_array(msg))
      where id = t.id;
  end if;
end $$;

create or replace function public.support_user_read(p_token text, p_id text) returns void
language sql volatile security definer set search_path = public as
$$ update support_tickets set data = jsonb_set(data, '{userRead}', to_jsonb(support_ms())) where id = p_id and owner_token = p_token $$;

-- operator -------------------------------------------------------------------------------------
-- Listing also records the operator heartbeat (the desk polls every few seconds).
create or replace function public.support_op_list(p_key text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  update support_config set op_ping = now() where id = 1;
  return support_meta() || jsonb_build_object('tickets', coalesce((
    select jsonb_agg(data order by updated_at desc) from (
      select data, updated_at from support_tickets order by updated_at desc limit 200) x), '[]'::jsonb));
end $$;

create or replace function public.support_op_send(p_key text, p_id text, p_text text, p_nick text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare now_ms bigint := support_ms();
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  if length(trim(coalesce(p_text, ''))) = 0 or length(p_text) > 1000 then raise exception 'bad text'; end if;
  update support_tickets set updated_at = now(),
    data = (data || jsonb_build_object('status', 'open', 'updatedAt', now_ms, 'opRead', now_ms))
      || jsonb_build_object('msgs', (data->'msgs') || jsonb_build_array(jsonb_build_object(
        'id', support_mid(), 'from', 'op', 'text', trim(p_text), 'at', now_ms, 'nick', left(coalesce(p_nick, ''), 32))))
    where id = p_id;
end $$;

-- status / bonus / read marker, with an optional system line shown in the chat
create or replace function public.support_op_update(p_key text, p_id text, p_patch jsonb, p_note text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare now_ms bigint := support_ms(); patch jsonb;
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  select coalesce(jsonb_object_agg(key, value), '{}') into patch from jsonb_each(coalesce(p_patch, '{}'))
    where key in ('status', 'bonus', 'opRead');
  if p_note is not null and length(p_note) > 0 then
    patch := patch || jsonb_build_object('updatedAt', now_ms);
    update support_tickets set updated_at = now(),
      data = (data || patch) || jsonb_build_object('msgs', (data->'msgs') || jsonb_build_array(jsonb_build_object(
        'id', support_mid(), 'from', 'system', 'text', left(p_note, 300), 'at', now_ms)))
      where id = p_id;
  else
    update support_tickets set data = data || patch where id = p_id;
  end if;
end $$;

revoke all on function public.support_meta(), public.support_is_op(text) from public, anon, authenticated;
grant execute on function
  public.support_user_list(text), public.support_user_send(text, text, text, jsonb), public.support_user_read(text, text),
  public.support_op_list(text), public.support_op_send(text, text, text, text), public.support_op_update(text, text, jsonb, text)
  to anon, authenticated;
