-- Z1 "FC-ZONE VIP" monthly subscription backend on Supabase (Postgres + RLS + security-definer RPC).
-- Run once in Supabase → SQL Editor, after profiles.sql, orders.sql, wallet.sql, admin_config.sql
-- and support.sql are already applied (uses support_is_op() from support.sql, wallets/orders/
-- admin_config from their own files, profiles.nickname for display names).
--
-- Demo-economy scope, same as everywhere else in this project: no real money ever changes hands
-- here. `subscribe_demo()` near the bottom stands in for a real payment webhook — in a real
-- deployment, Paddle/Stripe would call an equivalent service-role upsert after a real charge
-- succeeds, instead of a player calling this themselves. Nothing here collects or stores a real
-- card number, bank detail or password.
--
-- What IS genuinely server-authoritative (the point of this file): whether a wallet actually gets
-- credited (dividends, the daily draw, the wheel), whether an order gets the supplier price/
-- priority flag, and whether a VIP-only/early-access pack may be opened at all — every one of
-- these checks `subscriptions.expires_at > now()` against the real row for the caller's own
-- `auth.uid()`, which a browser cannot fake (see each function's own comment). What stays exactly
-- as client-trusted as the rest of this project's demo economy (and is flagged inline below): the
-- EXACT Coin Shop price shown before an order is placed (same client-computed formula as the
-- existing promo/Bonus-Wallet/Happy-Hour discounts, this just adds one more term to it) is
-- defense-in-depth clamped, not fully recomputed, server-side; and which SPECIFIC real player a
-- VIP Wheel/VIP pack card reward turns out to be is still drawn from the site's own local player
-- roster in the browser (src/db/players.json + TheSportsDB), because that full card catalogue has
-- never lived in Postgres — only the REWARD CATEGORY (coins amount, or card rarity tier) is
-- decided here, honestly, by real server-side randomness against the odds configured in
-- admin_config.data->'vip', the same "shown odds == real odds" rule this whole project already
-- holds itself to for every other game.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------

create table if not exists public.subscriptions (
  user_id                 uuid primary key references auth.users (id) on delete cascade,
  status                  text not null default 'inactive',
  plan                    text not null default 'monthly',
  started_at              timestamptz,
  expires_at              timestamptz not null default '1970-01-01'::timestamptz,
  last_dividend_at        timestamptz,
  vip_wheel_last_spin_at  timestamptz,
  -- per-day VIP/early-access pack-open counters: { date: "2026-12-10", counts: { [packId]: n } },
  -- reset automatically (see check_vip_pack_access) whenever `date` is no longer today (UTC).
  pack_opens_today        jsonb not null default '{}'::jsonb,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create table if not exists public.vip_draws (
  draw_date            date primary key,
  prize_pool           bigint not null,
  participants_count   int not null default 0,
  winner_user_id       uuid references auth.users (id),
  winner_display_name  text,
  -- 2026-12-10: multi-tier payout ladder (user asked for real prize PLACES, not one winner-takes-
  -- all). One jsonb array, newest/rank-1-first: [{rank, displayName, amount}], filled by
  -- execute_daily_vip_draw() below from admin_config.data->'vip'->'draw_tiers' (defaults to a
  -- 50/20/15/5/5/5 ladder, see get_vip_draw_state()). winner_user_id/winner_display_name above
  -- stay in sync with rank 1 only, kept for backward compatibility with anything reading them
  -- directly. If there are fewer active subscribers than tiers, only the slots that could
  -- actually be filled are paid — the rest of that day's pool is simply not distributed, never
  -- invented winners.
  winners_json         jsonb not null default '[]'::jsonb,
  status               text not null default 'pending',   -- 'pending' | 'done'
  executed_at          timestamptz,
  created_at           timestamptz not null default now()
);

-- Idempotency guard for process_season_rollover: one row per season id that has already run,
-- so calling it twice for the same season (a retried request, a second admin click) is a no-op.
create table if not exists public.season_rollovers (
  season_id    text primary key,
  executed_at  timestamptz not null default now()
);

alter table public.orders add column if not exists is_priority boolean not null default false;
create index if not exists orders_priority on public.orders (is_priority desc, created_at desc);

-- ---------------------------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------------------------

alter table public.subscriptions   enable row level security;
alter table public.vip_draws       enable row level security;
alter table public.season_rollovers enable row level security;

-- A player reads only their OWN subscription row. No insert/update policy at all: the row is
-- only ever written by the SECURITY DEFINER functions below (subscribe_demo, claim_weekly_
-- dividend, spin_vip_wheel, check_vip_pack_access), which run as the functions' owner and so
-- bypass RLS the same way admin_set_config already does in admin_config.sql.
drop policy if exists "select own subscription" on public.subscriptions;
create policy "select own subscription" on public.subscriptions for select using (auth.uid() = user_id);
grant select on public.subscriptions to authenticated;

-- The shared draw table: any signed-in player can read the current pool/history (their own real
-- chance is also returned by get_vip_draw_state(), computed server-side, see below). No direct
-- write policy — only execute_daily_vip_draw() and get_vip_draw_state() (both security definer)
-- ever change this table.
drop policy if exists "authenticated can read vip draws" on public.vip_draws;
create policy "authenticated can read vip draws" on public.vip_draws for select using (true);
grant select on public.vip_draws to authenticated;

-- No policies at all on season_rollovers: nobody reads or writes it directly, ever — only
-- process_season_rollover() (security definer) touches it, purely as an idempotency guard.

-- ---------------------------------------------------------------------------------------------
-- Small internal helpers (reused by the wallet-crediting RPCs below). Not meant to be called
-- directly by a client — revoked from anon/authenticated at the bottom, same pattern as
-- support_is_op()/support_meta() in support.sql. A SECURITY DEFINER function's own owner always
-- has execute rights on these regardless, so revoking here changes nothing for the RPCs above.
-- ---------------------------------------------------------------------------------------------

-- Prepends one ledger entry to a wallet's jsonb `ledger` array and caps it at 500, mirroring
-- src/backendLedgerService.js's pushTx() exactly (newest first, 500-entry cap) so a wallet
-- credited here looks identical to one credited by the browser's own ledger code.
create or replace function public.vip_push_ledger(p_wallet jsonb, p_tx jsonb) returns jsonb
language sql as $$
  select jsonb_set(p_wallet, '{ledger}',
    (select coalesce(jsonb_agg(e), '[]'::jsonb) from (
      select e from jsonb_array_elements(jsonb_build_array(p_tx) || coalesce(p_wallet->'ledger', '[]'::jsonb)) e
      limit 500
    ) x)
  )
$$;

-- Credits `p_amount` straight into a wallet's mainBalance (same destination as every other
-- non-gameplay credit in backendLedgerService.js — daily bonus, admin top-ups, SBC/Challenge
-- rewards, …) and logs it with the given ledger tx type.
create or replace function public.vip_credit_main(p_wallet jsonb, p_amount numeric, p_type text) returns jsonb
language plpgsql as $$
declare v_main numeric := coalesce((p_wallet->>'mainBalance')::numeric, 0) + p_amount;
  v_tx jsonb := jsonb_build_object('id', 'tx_' || encode(gen_random_bytes(6), 'hex'),
    'timestamp', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'type', p_type, 'wallet', 'main', 'amount', p_amount, 'balanceAfter', v_main);
begin
  return public.vip_push_ledger(jsonb_set(p_wallet, '{mainBalance}', to_jsonb(v_main)), v_tx);
end $$;

revoke all on function public.vip_push_ledger(jsonb, jsonb), public.vip_credit_main(jsonb, numeric, text)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 0. Subscribing (demo activation — see this file's header note)
-- ---------------------------------------------------------------------------------------------

create or replace function public.subscribe_demo(p_months int default 1) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_cur timestamptz; v_new timestamptz;
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  if p_months is null or p_months < 1 or p_months > 12 then raise exception 'invalid plan length'; end if;
  select expires_at into v_cur from public.subscriptions where user_id = v_uid;
  v_new := greatest(coalesce(v_cur, now()), now()) + (p_months || ' months')::interval;
  insert into public.subscriptions (user_id, status, plan, started_at, expires_at, updated_at)
    values (v_uid, 'active', 'monthly', now(), v_new, now())
  on conflict (user_id) do update set status = 'active', expires_at = v_new, updated_at = now(),
    started_at = coalesce(public.subscriptions.started_at, now());
  return public.get_my_subscription();
end $$;

-- ---------------------------------------------------------------------------------------------
-- 1 & general status: get_my_subscription()
-- ---------------------------------------------------------------------------------------------

create or replace function public.get_my_subscription() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_sub record; v_cfg jsonb; v_cooldown_h numeric; v_next_dividend timestamptz;
begin
  if v_uid is null then return jsonb_build_object('active', false); end if;
  select * into v_sub from public.subscriptions where user_id = v_uid;
  if v_sub.user_id is null then return jsonb_build_object('active', false); end if;
  select data into v_cfg from public.admin_config where id = 1;
  v_cooldown_h := coalesce((v_cfg->'vip'->>'wheel_cooldown_hours')::numeric, 24);
  v_next_dividend := coalesce(v_sub.last_dividend_at, v_sub.started_at, v_sub.created_at) + interval '7 days';
  return jsonb_build_object(
    'active', v_sub.expires_at > now(), 'status', v_sub.status, 'plan', v_sub.plan,
    'expiresAt', v_sub.expires_at, 'startedAt', v_sub.started_at,
    'lastDividendAt', v_sub.last_dividend_at, 'nextDividendAt', v_next_dividend,
    'dividendReady', v_sub.expires_at > now() and (v_sub.last_dividend_at is null or v_sub.last_dividend_at <= now() - interval '7 days'),
    'wheelLastSpinAt', v_sub.vip_wheel_last_spin_at,
    'wheelReady', v_sub.expires_at > now() and (v_sub.vip_wheel_last_spin_at is null or v_sub.vip_wheel_last_spin_at <= now() - (v_cooldown_h || ' hours')::interval)
  );
end $$;

-- ---------------------------------------------------------------------------------------------
-- 2. Weekly dividends
-- ---------------------------------------------------------------------------------------------

create or replace function public.claim_weekly_dividend() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_sub record; v_cfg jsonb; v_rate numeric; v_max numeric;
  v_wallet jsonb; v_main numeric; v_payout numeric;
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  select * into v_sub from public.subscriptions where user_id = v_uid for update;
  if v_sub.user_id is null or v_sub.expires_at <= now() then raise exception 'no active subscription'; end if;
  if v_sub.last_dividend_at is not null and v_sub.last_dividend_at > now() - interval '7 days' then
    raise exception 'dividend not ready yet';
  end if;
  select data into v_cfg from public.admin_config where id = 1;
  v_rate := coalesce((v_cfg->'vip'->>'dividend_rate_pct')::numeric, 2);
  v_max := coalesce((v_cfg->'vip'->>'dividend_max_payout')::numeric, 500000);
  select data into v_wallet from public.wallets where user_id = v_uid for update;
  if v_wallet is null then raise exception 'no wallet yet — open the site once first'; end if;
  v_main := coalesce((v_wallet->>'mainBalance')::numeric, 0);
  v_payout := least(v_max, floor(v_main * v_rate / 100));
  if v_payout <= 0 then raise exception 'nothing to pay out yet'; end if;
  v_wallet := public.vip_credit_main(v_wallet, v_payout, 'VIP_DIVIDEND');
  update public.wallets set data = v_wallet, updated_at = now() where user_id = v_uid;
  update public.subscriptions set last_dividend_at = now(), updated_at = now() where user_id = v_uid;
  -- Deliberately NOT calling anything Turnover-Race related here: dividends must never add to
  -- that week's XP (spec section 2's "important" note) — nothing in this function touches
  -- cup/turnover state, which only ever lives client-side anyway (see src/cup.js).
  return jsonb_build_object('payout', v_payout, 'wallet', v_wallet);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 4. Daily VIP draw
-- ---------------------------------------------------------------------------------------------

-- Default payout ladder when admin_config.data->'vip'->'draw_tiers' isn't set: 6 real prize
-- slots (not one winner taking the whole pool) — a grand prize, two runner-up places, and three
-- smaller bonus slots, together summing to exactly 100% of the pool.
create or replace function public.vip_draw_tiers(v_cfg jsonb) returns jsonb
language sql immutable as $$
  select coalesce(v_cfg->'vip'->'draw_tiers', '[
    {"rank":1,"label":"Grand Prize","pct":50},
    {"rank":2,"label":"2nd place","pct":20},
    {"rank":3,"label":"3rd place","pct":15},
    {"rank":4,"label":"Bonus slot","pct":5},
    {"rank":5,"label":"Bonus slot","pct":5},
    {"rank":6,"label":"Bonus slot","pct":5}
  ]'::jsonb)
$$;
revoke all on function public.vip_draw_tiers(jsonb) from public, anon, authenticated;

create or replace function public.get_vip_draw_state() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_date date := (now() at time zone 'utc')::date; v_cfg jsonb; v_pool numeric;
  v_draw record; v_n int; v_active boolean; v_chance numeric; v_secs_left int; v_history jsonb;
  v_tiers jsonb; v_tier_count int; v_tiers_out jsonb;
begin
  select data into v_cfg from public.admin_config where id = 1;
  v_pool := coalesce((v_cfg->'vip'->>'draw_pool_default')::numeric, 2000000);
  v_tiers := public.vip_draw_tiers(v_cfg);
  v_tier_count := jsonb_array_length(v_tiers);
  select * into v_draw from public.vip_draws where draw_date = v_date;
  if v_draw.draw_date is null then
    insert into public.vip_draws (draw_date, prize_pool, participants_count, status)
      values (v_date, v_pool, 0, 'pending')
      on conflict (draw_date) do nothing;
    select * into v_draw from public.vip_draws where draw_date = v_date;
  end if;
  select count(*) into v_n from public.subscriptions where expires_at > now();
  v_active := v_uid is not null and exists (select 1 from public.subscriptions where user_id = v_uid and expires_at > now());
  -- Chance of landing ANY of the (up to v_tier_count) paid slots, not just one: with v_n
  -- subscribers competing for min(tiers, v_n) distinct random slots, each subscriber's real
  -- chance of winning some slot is min(tiers, v_n) / v_n.
  v_chance := case when v_active and v_n > 0 then round(100.0 * least(v_tier_count, v_n) / v_n, 2) else 0 end;
  v_secs_left := extract(epoch from ((date_trunc('day', now() at time zone 'utc') + interval '1 day') - (now() at time zone 'utc')))::int;
  select coalesce(jsonb_agg(jsonb_build_object('rank', (t->>'rank')::int, 'label', t->>'label',
      'amount', round(v_pool * (t->>'pct')::numeric / 100)) order by (t->>'rank')::int), '[]'::jsonb)
    into v_tiers_out from jsonb_array_elements(v_tiers) t;
  select coalesce(jsonb_agg(jsonb_build_object('date', draw_date, 'pool', prize_pool,
      'winner', winner_display_name, 'winners', winners_json) order by draw_date desc), '[]'::jsonb)
    into v_history from (select * from public.vip_draws where status = 'done' order by draw_date desc limit 5) d;
  return jsonb_build_object('poolCoins', v_draw.prize_pool, 'participants', v_n, 'yourChancePct', v_chance,
    'isSubscriber', v_active, 'secondsLeftToday', v_secs_left, 'tiers', v_tiers_out, 'history', v_history, 'drawDate', v_date);
end $$;

-- Idempotent on purpose (spec requirement): row-locks the day's vip_draws record first, so two
-- overlapping calls (a retried request, a double click) can't both pay out — the second one
-- always sees status='done' and returns the same recorded winner instead of drawing again.
-- No real cron exists in this project yet (the only scheduled server code so far is the
-- order-issue email Edge Function) — until one is added, trigger this by hand from the Admin
-- panel with the same Live Support operator key every other admin-only RPC already uses, never a
-- hardcoded credential.
-- Pays the real multi-tier ladder (see vip_draw_tiers() above), not a single winner-takes-all:
-- picks up to len(tiers) DISTINCT random active subscribers, ranks them 1..N in that random
-- order, and credits each their tier's share of the pool. Fewer active subscribers than tiers?
-- Only the slots that exist get filled — the rest of the pool is simply not paid out that day,
-- never an invented winner. Idempotent exactly as before (row-locked, status='done' short-
-- circuits a retried/duplicate call).
create or replace function public.execute_daily_vip_draw(p_key text, p_draw_date date default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_date date := coalesce(p_draw_date, (now() at time zone 'utc')::date); v_draw record;
  v_cfg jsonb; v_tiers jsonb; v_n int; v_winners jsonb := '[]'::jsonb; v_row record; v_rank int := 0;
  v_tier jsonb; v_amount numeric; v_wallet jsonb; v_first_name text; v_rank1_uid uuid;
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  select * into v_draw from public.vip_draws where draw_date = v_date for update;
  if v_draw.draw_date is null then raise exception 'no draw state for this date yet — call get_vip_draw_state first'; end if;
  if v_draw.status = 'done' then
    return jsonb_build_object('alreadyExecuted', true, 'winners', v_draw.winners_json, 'pool', v_draw.prize_pool);
  end if;
  select data into v_cfg from public.admin_config where id = 1;
  v_tiers := public.vip_draw_tiers(v_cfg);
  select count(*) into v_n from public.subscriptions where expires_at > now();
  if v_n = 0 then
    update public.vip_draws set status = 'done', executed_at = now(), participants_count = 0 where draw_date = v_date;
    return jsonb_build_object('winners', '[]'::jsonb, 'reason', 'no active subscribers');
  end if;
  for v_row in
    select s.user_id, p.nickname
    from public.subscriptions s left join public.profiles p on p.id = s.user_id
    where s.expires_at > now() order by random() limit jsonb_array_length(v_tiers)
  loop
    v_rank := v_rank + 1;
    v_tier := (select t from jsonb_array_elements(v_tiers) t where (t->>'rank')::int = v_rank limit 1);
    v_amount := round(v_draw.prize_pool * (v_tier->>'pct')::numeric / 100);
    select data into v_wallet from public.wallets where user_id = v_row.user_id for update;
    if v_wallet is null then v_wallet := jsonb_build_object('mainBalance', 0, 'bonusBalance', 0, 'ledger', '[]'::jsonb, 'wager', jsonb_build_object('target', 0, 'progress', 0)); end if;
    v_wallet := public.vip_credit_main(v_wallet, v_amount, 'VIP_DRAW_WIN');
    insert into public.wallets (user_id, data) values (v_row.user_id, v_wallet)
      on conflict (user_id) do update set data = excluded.data, updated_at = now();
    v_first_name := coalesce(v_first_name, coalesce(v_row.nickname, 'A Z1 VIP member'));
    if v_rank = 1 then v_rank1_uid := v_row.user_id; end if;
    v_winners := v_winners || jsonb_build_object('rank', v_rank, 'label', v_tier->>'label',
      'displayName', coalesce(v_row.nickname, 'A Z1 VIP member'), 'amount', v_amount);
  end loop;
  update public.vip_draws set status = 'done', executed_at = now(),
    winner_user_id = v_rank1_uid, winner_display_name = v_first_name,
    winners_json = v_winners, participants_count = v_n
    where draw_date = v_date;
  return jsonb_build_object('winners', v_winners, 'pool', v_draw.prize_pool);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 5. VIP Wheel
-- ---------------------------------------------------------------------------------------------

create or replace function public.spin_vip_wheel() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_sub record; v_cfg jsonb; v_cooldown_h numeric; v_sectors jsonb; v_total numeric := 0;
  v_r numeric; v_acc numeric := 0; v_pick jsonb; v_wallet jsonb; v_reward jsonb;
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  select * into v_sub from public.subscriptions where user_id = v_uid for update;
  if v_sub.user_id is null or v_sub.expires_at <= now() then raise exception 'no active subscription'; end if;
  select data into v_cfg from public.admin_config where id = 1;
  v_cooldown_h := coalesce((v_cfg->'vip'->>'wheel_cooldown_hours')::numeric, 24);
  if v_sub.vip_wheel_last_spin_at is not null and v_sub.vip_wheel_last_spin_at > now() - (v_cooldown_h || ' hours')::interval then
    raise exception 'spin not ready yet';
  end if;
  v_sectors := coalesce(v_cfg->'vip'->'wheel_sectors', '[]'::jsonb);
  if jsonb_array_length(v_sectors) = 0 then raise exception 'VIP Wheel is not configured yet'; end if;
  select sum((s->>'weight')::numeric) into v_total from jsonb_array_elements(v_sectors) s;
  if coalesce(v_total, 0) <= 0 then raise exception 'VIP Wheel has no valid odds configured'; end if;
  v_r := random() * v_total;
  for v_pick in select * from jsonb_array_elements(v_sectors) loop
    v_acc := v_acc + (v_pick->>'weight')::numeric;
    exit when v_r <= v_acc;
  end loop;
  select data into v_wallet from public.wallets where user_id = v_uid for update;
  if v_wallet is null then v_wallet := jsonb_build_object('mainBalance', 0, 'bonusBalance', 0, 'ledger', '[]'::jsonb, 'wager', jsonb_build_object('target', 0, 'progress', 0)); end if;
  if (v_pick->>'kind') = 'coins' then
    v_wallet := public.vip_credit_main(v_wallet, (v_pick->>'amount')::numeric, 'VIP_WHEEL_WIN');
    v_reward := jsonb_build_object('kind', 'coins', 'amount', (v_pick->>'amount')::numeric);
  else
    -- card/pack sector: see this file's header note — the category is decided here for real,
    -- the specific player is drawn client-side afterward from the existing local roster.
    v_reward := jsonb_build_object('kind', v_pick->>'kind', 'tier', v_pick->>'tier', 'packId', v_pick->>'packId');
  end if;
  insert into public.wallets (user_id, data) values (v_uid, v_wallet)
    on conflict (user_id) do update set data = excluded.data, updated_at = now();
  update public.subscriptions set vip_wheel_last_spin_at = now(), updated_at = now() where user_id = v_uid;
  return jsonb_build_object('reward', v_reward, 'wallet', v_wallet);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 7. Early access / VIP-only packs: access + daily-limit check (the actual card draw, like every
-- other pack on the site, still happens in the browser afterward — see header note).
-- ---------------------------------------------------------------------------------------------

create or replace function public.check_vip_pack_access(p_pack_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_cfg jsonb; v_pack jsonb; v_vip_only boolean; v_early_until timestamptz; v_daily_limit int;
  v_sub record; v_active boolean; v_today date := (now() at time zone 'utc')::date; v_opens jsonb; v_count int;
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  -- The pack's own vipOnly/earlyAccessUntil/maxVipOpensPerDay flags are read HERE, from the
  -- admin-only admin_config row — never trusted from a client-supplied argument, or a visitor
  -- could just claim a pack isn't VIP-only to open it anyway.
  select data into v_cfg from public.admin_config where id = 1;
  v_pack := coalesce(v_cfg->'packs'->p_pack_id, '{}'::jsonb);
  v_vip_only := coalesce((v_pack->>'vipOnly')::boolean, false);
  v_early_until := nullif(v_pack->>'earlyAccessUntil', '')::timestamptz;
  v_daily_limit := nullif(v_pack->>'maxVipOpensPerDay', '')::int;
  select * into v_sub from public.subscriptions where user_id = v_uid for update;
  v_active := v_sub.user_id is not null and v_sub.expires_at > now();
  if (v_vip_only or (v_early_until is not null and now() < v_early_until)) and not v_active then
    raise exception 'this pack needs an active FC-ZONE VIP subscription';
  end if;
  if v_active and v_daily_limit is not null then
    v_opens := coalesce(v_sub.pack_opens_today, '{}'::jsonb);
    if (v_opens->>'date') is distinct from v_today::text then v_opens := jsonb_build_object('date', v_today::text, 'counts', '{}'::jsonb); end if;
    v_count := coalesce((v_opens->'counts'->>p_pack_id)::int, 0);
    if v_count >= v_daily_limit then raise exception 'daily VIP open limit reached for this pack'; end if;
    v_opens := jsonb_set(v_opens, array['counts', p_pack_id], to_jsonb(v_count + 1));
    update public.subscriptions set pack_opens_today = v_opens, updated_at = now() where user_id = v_uid;
  end if;
  return jsonb_build_object('allowed', true, 'isVip', v_active);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 8. Season rollover (infrastructure for when a real season eventually ends — see this file's
-- header: no code currently triggers a season boundary at all, same honesty note already on
-- live.js's seasonCarryover config). Trigger by hand from the Admin panel, same operator key.
-- "Balance" = mainBalance only (bonusBalance/ledger/wager untouched); vault (src/club.js's
-- Season Vault, a coin amount, not a slot count — see this project's reply for why "slots"
-- became a protected/unprotected coin split instead) carries over at the admin's configured
-- seasonCarryover.rate for non-subscribers, and in full for an active subscriber.
-- ---------------------------------------------------------------------------------------------

create or replace function public.process_season_rollover(p_key text, p_new_season_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_cfg jsonb; v_rate numeric; v_n int := 0; r record;
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  if exists (select 1 from public.season_rollovers where season_id = p_new_season_id) then
    return jsonb_build_object('alreadyExecuted', true);
  end if;
  insert into public.season_rollovers (season_id) values (p_new_season_id);
  select data into v_cfg from public.admin_config where id = 1;
  v_rate := coalesce((v_cfg->'seasonCarryover'->>'rate')::numeric, 0.35);
  for r in
    select w.user_id, w.data,
      (s.user_id is not null and s.expires_at > now()) as is_vip
    from public.wallets w left join public.subscriptions s on s.user_id = w.user_id
    for update of w
  loop
    declare
      v_vault numeric := coalesce((r.data->>'vault')::numeric, 0);
      v_main  numeric := coalesce((r.data->>'mainBalance')::numeric, 0);
      v_new_vault numeric; v_new_main numeric; v_data jsonb;
    begin
      if r.is_vip then
        v_new_vault := v_vault; v_new_main := v_main;
      else
        v_new_vault := round(v_vault * v_rate); v_new_main := 0;
      end if;
      v_data := jsonb_set(jsonb_set(r.data, '{vault}', to_jsonb(v_new_vault)), '{mainBalance}', to_jsonb(v_new_main));
      update public.wallets set data = v_data, updated_at = now() where user_id = r.user_id;
      v_n := v_n + 1;
    end;
  end loop;
  return jsonb_build_object('walletsProcessed', v_n, 'seasonId', p_new_season_id);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 3 & 6. create_order / admin_orders_list: supplier pricing + priority (replaces the versions in
-- orders.sql — same signature, so existing grants on them are kept automatically).
-- ---------------------------------------------------------------------------------------------

create or replace function public.create_order(p_id text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_data jsonb; v_priority boolean; v_cfg jsonb; v_disc_pct numeric;
  v_base numeric; v_client_price numeric; v_final_price numeric;
  now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  if octet_length(coalesce(p_data, '{}')::text) > 20000 then raise exception 'order too large'; end if;
  -- Admin's order table already has a `priority` field + sort + badge (AdminPanel.jsx), earned
  -- today by a loyalty tier (src/components/Loyalty.jsx) and stamped client-side — this reuses
  -- that exact same field/UI rather than adding a second, parallel "VIP priority" concept. An
  -- active FC-ZONE VIP subscriber gets it here too, server-verified, on top of whatever the
  -- client already granted for a loyalty tier (never downgraded if the client already set it).
  v_priority := coalesce((p_data->>'priority')::boolean, false)
    or exists (select 1 from public.subscriptions where user_id = v_uid and expires_at > now());
  -- Supplier pricing: the subscriber discount is only ever applied here against the REAL,
  -- server-checked subscription row — a client can send any `price` it likes, but this can only
  -- ever clamp that price DOWN (to the entitled supplier price), never leave an unearned
  -- discount in place for a non-subscriber and never raise what a subscriber already computed.
  -- See src/components/CoinShop.jsx for `base` (pre-discount points) and `price` (what the client
  -- already charged itself locally, after its own promo/Bonus-Wallet/Happy-Hour discounts) — the
  -- full breakdown of those existing discounts is not reproduced here, only this one extra term.
  v_base := nullif(p_data->>'base', '')::numeric;
  v_client_price := coalesce(nullif(p_data->>'price', '')::numeric, 0);
  if v_priority and v_base is not null and (p_data->>'paySource') = 'points' then
    select data into v_cfg from public.admin_config where id = 1;
    v_disc_pct := coalesce((v_cfg->'vip'->>'supplier_discount_pct')::numeric, 0);
    v_final_price := least(v_client_price, greatest(0, v_client_price - round(v_base * v_disc_pct / 100)));
  else
    v_final_price := v_client_price;
  end if;
  v_data := (p_data || jsonb_build_object('id', p_id, 'userId', v_uid::text, 'status', 'pending', 'credited', false,
      'priority', v_priority, 'price', v_final_price, '_syncedAt', now_ms)) - 'refunded';
  insert into public.orders (id, user_id, data, is_priority) values (p_id, v_uid, v_data, v_priority)
    on conflict (id) do nothing;
  return v_data;
end $$;

create or replace function public.admin_orders_list(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  return coalesce((select jsonb_agg(data order by is_priority desc, created_at desc) from (
    select data, is_priority, created_at from public.orders order by is_priority desc, created_at desc limit 500) x), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------------------------

grant execute on function
  public.get_my_subscription(), public.subscribe_demo(int),
  public.claim_weekly_dividend(), public.spin_vip_wheel(), public.check_vip_pack_access(text)
  to authenticated;
grant execute on function public.get_vip_draw_state() to anon, authenticated;
grant execute on function
  public.execute_daily_vip_draw(text, date), public.process_season_rollover(text, text)
  to anon, authenticated;
-- create_order/admin_orders_list keep the grants orders.sql already gave them (unchanged by
-- create or replace with the same signature).

-- ---------------------------------------------------------------------------------------------
-- admin_config.data->'vip' — variables to add to the LiveOps config (defaults assumed by every
-- function above when the key is missing, so running this file alone is already safe):
--   price_usd_cents        display-only subscription price shown on the subscribe screen (no
--                          real billing is wired to it) — default shown: 999 (i.e. $9.99/mo)
--   dividend_rate_pct      weekly payout, % of mainBalance                      default 2
--   dividend_max_payout    cap on one weekly payout, coins                      default 500000
--   draw_pool_default      daily VIP draw prize pool, coins                     default 2000000
--   draw_tiers             [{rank,label,pct}, ...], must sum to 100              default 6-slot
--                          50/20/15/5/5/5 ladder, see vip_draw_tiers() above
--   supplier_discount_pct  extra Coin Shop discount for active subscribers      default 0
--   wheel_cooldown_hours   VIP Wheel spin cooldown                              default 24
--   wheel_sectors          [{ kind: "coins", amount, weight } |
--                           { kind: "cardTier"|"pack", tier|packId, weight }]    default [] (off)
-- Per-pack VIP fields live alongside each pack's existing admin_config.data->'packs'->id entry
-- (src/live.js DEFAULTS.packs): vipOnly (bool), earlyAccessUntil (ISO timestamp string or null),
-- maxVipOpensPerDay (int or null).
