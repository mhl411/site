-- Z1 security layer. Run once in Supabase → SQL Editor, after support.sql (it uses support_is_op).
--
-- 1) admin_verify(key): the admin console's sign-in. The admin page used to accept a hard-coded
--    admin/admin123 account that lived in the public repo; now the only credential is the operator
--    key (support_config.admin_key), checked here on the server. Wrong guesses are logged and
--    throttled (10 misses in 10 minutes → locked for the rest of that window).
-- 2) security_events: audit log of suspicious activity (failed sign-ins, wrong admin keys,
--    password-reset requests, rejected orders). RLS on, no policies: nobody reads it directly.
-- 3) create_order gets server-side sanity checks on amounts and prices.

create table if not exists public.security_events (
  id         bigserial primary key,
  at         timestamptz not null default now(),
  kind       text not null,
  detail     text,
  uid        uuid,
  ua         text
);
create index if not exists security_events_at on public.security_events (at desc);
alter table public.security_events enable row level security;
revoke all on public.security_events from anon, authenticated;

-- Anyone may report an event (the sign-in form is public), but only a short, whitelisted kind is
-- stored, text is truncated, and a flood is dropped (max 300 rows per 10 minutes overall).
create or replace function public.log_security_event(p_kind text, p_detail text default null) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_kind not in ('login_failed','login_ok_new_device','reset_requested','admin_key_failed','admin_login','signup','order_rejected') then return; end if;
  if (select count(*) from security_events where at > now() - interval '10 minutes') >= 300 then return; end if;
  insert into security_events (kind, detail, uid, ua)
  values (p_kind, left(coalesce(p_detail, ''), 200), auth.uid(),
          left(coalesce(current_setting('request.headers', true)::jsonb ->> 'user-agent', ''), 160));
end $$;

create or replace function public.admin_verify(p_key text) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare misses int;
begin
  select count(*) into misses from security_events where kind = 'admin_key_failed' and at > now() - interval '10 minutes';
  if misses >= 10 then raise exception 'too many attempts, try again later'; end if;
  if support_is_op(p_key) then
    insert into security_events (kind, detail, ua) values ('admin_login', 'ok', left(coalesce(current_setting('request.headers', true)::jsonb ->> 'user-agent', ''), 160));
    return true;
  end if;
  insert into security_events (kind, detail, ua) values ('admin_key_failed', 'wrong operator key', left(coalesce(current_setting('request.headers', true)::jsonb ->> 'user-agent', ''), 160));
  return false;
end $$;

create or replace function public.admin_list_security_events(p_key text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  return coalesce((select jsonb_agg(to_jsonb(e) order by e.at desc) from (select id, at, kind, detail, uid, ua from security_events order by at desc limit 200) e), '[]'::jsonb);
end $$;

grant execute on function public.log_security_event(text, text), public.admin_verify(text), public.admin_list_security_events(text) to anon, authenticated;

-- Server-side checks on a new order. There is no real-money payment in the orders table (it carries
-- demo points), but the numbers must still be sane: positive, bounded, and the price can't be
-- negative or above the base price. Violations are rejected and logged.
create or replace function public.create_order(p_id text, p_data jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_data jsonb; v_coins numeric; v_price numeric; v_base numeric;
  now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  if octet_length(coalesce(p_data, '{}')::text) > 20000 then raise exception 'order too large'; end if;
  if p_id is null or p_id !~ '^#ORD-[0-9]{4,8}$' then raise exception 'bad order id'; end if;
  begin
    v_coins := (p_data->>'coins')::numeric; v_price := coalesce((p_data->>'price')::numeric, 0); v_base := coalesce((p_data->>'base')::numeric, v_price);
  exception when others then
    insert into security_events (kind, detail, uid) values ('order_rejected', 'non-numeric fields ' || p_id, v_uid);
    raise exception 'bad order numbers';
  end;
  if v_coins is null or v_coins <= 0 or v_coins > 1000000000 or v_price < 0 or v_base < 0 or v_price > v_base + 0.0001 then
    insert into security_events (kind, detail, uid) values ('order_rejected', 'out-of-range ' || p_id || ' coins=' || coalesce(v_coins::text,'null') || ' price=' || v_price, v_uid);
    raise exception 'bad order numbers';
  end if;
  v_data := (p_data || jsonb_build_object('id', p_id, 'userId', v_uid::text, 'status', 'pending', 'credited', false, '_syncedAt', now_ms)) - 'refunded';
  insert into public.orders (id, user_id, data) values (p_id, v_uid, v_data)
    on conflict (id) do nothing;
  return v_data;
end $$;
