-- Z1 real, cross-browser Orders backend on Supabase (Postgres + security-definer functions).
-- Run once in Supabase → SQL Editor, after profiles.sql and support.sql are already applied.
--
-- Orders are the first piece of this project's demo economy moved onto a real, shared backend.
-- Before this, every store (wallet, club, orders, …) lived only in that one browser's localStorage,
-- so the Admin panel on one browser/device could never see an order placed on another browser or
-- device — there was no shared storage at all. This table is now the single, authoritative source
-- of truth for orders, shared by every browser and device.
--
-- Security model, mirroring support.sql:
--   * a signed-in player (a real Supabase account, same as profiles.sql) can only create, read and
--     resubmit their OWN orders — enforced via auth.uid(), a real per-account identity;
--   * the Admin panel's own sign-in is local and demo-only on purpose (never a real Supabase
--     account — see auth.js's signInAdminLocal), so it has no auth.uid() of its own. Admin access
--     instead reuses the SAME operator key already set up for Live Support
--     (support_config.admin_key / support_is_op(), from support.sql) — one key for the whole
--     LiveOps console, nothing new to configure.
-- The client still works fully offline (no operator key saved yet, or the network is unreachable):
-- src/orders.js keeps a localStorage mirror and falls back to it on any failure, exactly like every
-- other Supabase feature in this project (see the order-issue email Edge Function).
--
-- Every write below (create_order/resubmit_order/admin_set_order) stamps a `_syncedAt` millisecond
-- timestamp into the order's own `data`. The client's periodic admin/player poll compares this per
-- order instead of blindly trusting whichever side it fetched last — without it, an admin's own
-- status change (e.g. flagging an order "error") could be reverted a few seconds later by the next
-- poll fetching a not-yet-updated remote row and overwriting the just-made local change.

create table if not exists public.orders (
  id         text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  data       jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_user on public.orders (user_id);
create index if not exists orders_created on public.orders (created_at desc);

alter table public.orders enable row level security;
-- No direct policies: every access goes through the functions below (same model as
-- support_tickets in support.sql), so the rules that matter — an order's coin amount can never be
-- edited after creation, the admin key is checked server-side, a player can only ever touch their
-- own rows — live in one place instead of being scattered across RLS predicates.

-- A player creates their own order. Forces status to "pending" and credited/refunded to false
-- regardless of what the client sends — the coin amount this order carries is what later funds a
-- real wallet credit, so creation must not be spoofable into "already completed".
create or replace function public.create_order(p_id text, p_data jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_data jsonb;
  now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  if octet_length(coalesce(p_data, '{}')::text) > 20000 then raise exception 'order too large'; end if;
  v_data := (p_data || jsonb_build_object('id', p_id, 'userId', v_uid::text, 'status', 'pending', 'credited', false, '_syncedAt', now_ms)) - 'refunded';
  insert into public.orders (id, user_id, data) values (p_id, v_uid, v_data)
    on conflict (id) do nothing;
  return v_data;
end $$;

-- A player's own order list, most recent first.
create or replace function public.my_orders() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(data order by created_at desc), '[]'::jsonb)
  from public.orders where user_id = auth.uid()
$$;

-- A player fixing their own order once the admin flagged it "error": only these fields may
-- change, status always returns to "pending", and the order's coin amount/price is never
-- touched here (the balance was already reserved at checkout, this only edits delivery details).
create or replace function public.resubmit_order(p_id text, p_fields jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); o record; allowed jsonb; v_data jsonb;
  now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  select * into o from public.orders where id = p_id and user_id = v_uid;
  if o.id is null then raise exception 'order not found'; end if;
  if o.data->>'status' != 'error' then raise exception 'order is not flagged for a fix'; end if;
  select coalesce(jsonb_object_agg(key, value), '{}') into allowed from jsonb_each(coalesce(p_fields, '{}'))
    where key in ('platform', 'platformId', 'dest', 'gameId', 'gameEmail', 'note');
  v_data := (o.data || allowed || jsonb_build_object('status', 'pending', '_syncedAt', now_ms))
    || jsonb_build_object('issue', (o.data->'issue') || jsonb_build_object('resolved', true, 'fixedAt', now_ms));
  update public.orders set data = v_data, updated_at = now() where id = p_id;
  return v_data;
end $$;

-- Admin side: every order, for the LiveOps console's "Orders" tab. Requires the same operator key
-- as Live Support (support_is_op), never a Supabase session, since the admin login stays local-only.
create or replace function public.admin_orders_list(p_key text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  return coalesce((select jsonb_agg(data order by created_at desc) from (
    select data, created_at from public.orders order by created_at desc limit 500) x), '[]'::jsonb);
end $$;

-- Admin status change / issue flag. Only these keys may ever change here — never total, price,
-- coins or user_id — so even a leaked or misused operator key can delay or flag an order, never
-- move money beyond what create_order already fixed at checkout.
create or replace function public.admin_set_order(p_key text, p_id text, p_patch jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare o record; allowed jsonb; v_data jsonb;
  now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  select * into o from public.orders where id = p_id;
  if o.id is null then raise exception 'order not found'; end if;
  select coalesce(jsonb_object_agg(key, value), '{}') into allowed from jsonb_each(coalesce(p_patch, '{}'))
    where key in ('status', 'issue', 'refunded');
  v_data := o.data || allowed || jsonb_build_object('_syncedAt', now_ms);
  update public.orders set data = v_data, updated_at = now() where id = p_id;
  return v_data;
end $$;

grant execute on function
  public.create_order(text, jsonb), public.my_orders(), public.resubmit_order(text, jsonb)
  to authenticated;
grant execute on function
  public.admin_orders_list(text), public.admin_set_order(text, text, jsonb)
  to anon, authenticated;
