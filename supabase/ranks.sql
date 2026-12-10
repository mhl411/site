-- Z1 Rank/Status ladder: Bronze -> Silver -> Gold -> Platinum -> Emerald -> Diamond, by
-- cumulative turnover, each level paying 1% of its own threshold as a one-time reward, with FC-
-- ZONE VIP subscribers counting turnover at 2x. Run once in Supabase -> SQL Editor, AFTER
-- profiles.sql, wallet.sql, admin_config.sql, support.sql and vip.sql (reuses vip.sql's
-- vip_push_ledger()/vip_credit_main() helpers and the subscriptions table for the 2x check).
--
-- Trust model, stated plainly (same "what's genuinely server-authoritative vs. what inherits the
-- rest of this demo economy's trust level" honesty this project already documents for Coin Shop
-- pricing and VIP card rewards):
--   - GENUINELY tamper-proof, 100%: which ranks are considered "reached" (computed here from this
--     table's own server-side turnover total, never from a client-sent rank), the reward AMOUNT
--     per rank (read from rank_tiers, never from the client), and that each rank's reward is ever
--     paid out AT MOST ONCE per user (unique(user_id, rank_key) + a row-locked wallet credit).
--   - DEFENSE-IN-DEPTH, not a cryptographic guarantee: the turnover NUMBER itself is registered by
--     register_turnover(), called by the client once per real activity (same shop/packs/draft/
--     arcade categories already used by the Turnover Race, see src/cup.js). This project's whole
--     non-VIP economy (order crediting, arcade stakes, pack opens, SBC) already runs this way —
--     the client's own browser decides when a real activity happened and reports its amount,
--     there is no independent replay of every minigame's math on the server. What this file adds
--     on top, so a single rogue client call can't instantly max every rank: a hard per-call
--     ceiling and a minimum interval between calls (both below), and the 2x VIP multiplier is
--     ALWAYS computed here from the caller's own `subscriptions` row, never trusted from the
--     client, so a non-subscriber calling the RPC directly can never claim the 2x rate for
--     themselves. "bonus"/"vip_dividend"/"vip_draw"/"vip_wheel"/"bracket_reward" are rejected
--     source tags, by construction, so those payouts can never feed back into turnover.

create table if not exists public.rank_tiers (
  rank_key           text primary key,
  label              text not null,
  sort_order         int not null,
  turnover_threshold numeric not null,
  reward_amount      numeric not null
);
insert into public.rank_tiers (rank_key, label, sort_order, turnover_threshold, reward_amount) values
  ('bronze',   'Bronze',   1, 1000000,   10000),
  ('silver',   'Silver',   2, 5000000,   50000),
  ('gold',     'Gold',     3, 15000000,  150000),
  ('platinum', 'Platinum', 4, 50000000,  500000),
  ('emerald',  'Emerald',  5, 150000000, 1500000),
  ('diamond',  'Diamond',  6, 500000000, 5000000)
on conflict (rank_key) do update set label = excluded.label, sort_order = excluded.sort_order,
  turnover_threshold = excluded.turnover_threshold, reward_amount = excluded.reward_amount;

-- One row per user: their real, server-side cumulative turnover (coins), VIP-multiplied at the
-- moment each call was registered (so a rank, once reached, never un-reaches itself if a
-- subscription later lapses). No RLS insert/update policy at all — only register_turnover()
-- (security definer) ever writes a row; a player may only ever SELECT their own.
create table if not exists public.user_turnover (
  user_id              uuid primary key references auth.users (id) on delete cascade,
  total                numeric not null default 0,
  last_registered_at   timestamptz,
  updated_at           timestamptz not null default now()
);
alter table public.user_turnover enable row level security;
drop policy if exists "select own turnover" on public.user_turnover;
create policy "select own turnover" on public.user_turnover for select using (auth.uid() = user_id);
grant select on public.user_turnover to authenticated;

create table if not exists public.user_rank_claims (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  rank_key       text not null references public.rank_tiers (rank_key),
  reward_amount  numeric not null,
  claimed_at     timestamptz not null default now(),
  unique (user_id, rank_key)
);
alter table public.user_rank_claims enable row level security;
drop policy if exists "select own rank claims" on public.user_rank_claims;
create policy "select own rank claims" on public.user_rank_claims for select using (auth.uid() = user_id);
grant select on public.user_rank_claims to authenticated;

-- ---------------------------------------------------------------------------------------------
-- register_turnover: the only way user_turnover is ever incremented. See the trust-model note at
-- the top of this file for exactly what is and isn't verified here.
-- ---------------------------------------------------------------------------------------------
create or replace function public.register_turnover(p_source text, p_amount numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_cfg jsonb; v_max numeric; v_min_interval_s numeric;
  v_row record; v_is_vip boolean; v_credited numeric; v_now timestamptz := now();
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  if p_source not in ('shop', 'packs', 'draft', 'arcade') then
    raise exception 'source not eligible for turnover';
  end if;
  if p_amount is null or p_amount <= 0 then raise exception 'invalid amount'; end if;
  select data into v_cfg from public.admin_config where id = 1;
  v_max := coalesce((v_cfg->'ranks'->>'max_turnover_per_call')::numeric, 2000000);
  v_min_interval_s := coalesce((v_cfg->'ranks'->>'min_call_interval_s')::numeric, 1);
  select * into v_row from public.user_turnover where user_id = v_uid for update;
  if v_row.user_id is not null and v_row.last_registered_at is not null
     and v_row.last_registered_at > v_now - (v_min_interval_s || ' seconds')::interval then
    raise exception 'too many calls — slow down';
  end if;
  v_is_vip := exists (select 1 from public.subscriptions where user_id = v_uid and expires_at > v_now);
  v_credited := least(p_amount, v_max) * (case when v_is_vip then 2 else 1 end);
  insert into public.user_turnover (user_id, total, last_registered_at, updated_at)
    values (v_uid, v_credited, v_now, v_now)
    on conflict (user_id) do update set total = public.user_turnover.total + v_credited,
      last_registered_at = v_now, updated_at = v_now;
  return jsonb_build_object('credited', v_credited, 'isVip', v_is_vip);
end $$;

-- ---------------------------------------------------------------------------------------------
-- get_rank_progress_state: current turnover + every tier's real status/reward, computed
-- server-side off user_turnover.total and rank_tiers — never off anything the client sends.
-- ---------------------------------------------------------------------------------------------
create or replace function public.get_rank_progress_state() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_total numeric := 0; v_is_vip boolean := false;
  v_claimed text[]; v_tiers jsonb; v_current text; v_next jsonb; v_remaining numeric;
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  select total into v_total from public.user_turnover where user_id = v_uid;
  v_total := coalesce(v_total, 0);
  v_is_vip := exists (select 1 from public.subscriptions where user_id = v_uid and expires_at > now());
  select coalesce(array_agg(rank_key), '{}') into v_claimed from public.user_rank_claims where user_id = v_uid;
  select coalesce(jsonb_agg(jsonb_build_object(
      'key', t.rank_key, 'label', t.label, 'threshold', t.turnover_threshold, 'reward', t.reward_amount,
      'reached', v_total >= t.turnover_threshold,
      'claimed', t.rank_key = any(v_claimed),
      'claimable', v_total >= t.turnover_threshold and not (t.rank_key = any(v_claimed))
    ) order by t.sort_order), '[]'::jsonb)
    into v_tiers from public.rank_tiers t;
  select t.label into v_current from public.rank_tiers t
    where v_total >= t.turnover_threshold order by t.sort_order desc limit 1;
  select jsonb_build_object('key', t.rank_key, 'label', t.label, 'threshold', t.turnover_threshold, 'reward', t.reward_amount)
    into v_next from public.rank_tiers t where v_total < t.turnover_threshold order by t.sort_order asc limit 1;
  v_remaining := case when v_next is null then 0 else (v_next->>'threshold')::numeric - v_total end;
  return jsonb_build_object('turnover', v_total, 'isVip', v_is_vip, 'currentRank', coalesce(v_current, 'Unranked'),
    'nextRank', v_next, 'remainingToNext', v_remaining, 'tiers', v_tiers);
end $$;

-- ---------------------------------------------------------------------------------------------
-- claim_rank_rewards: pays every reached-but-unclaimed tier's reward, exactly once each, ever.
-- Row-locks the wallet first (same vip_credit_main()/vip_push_ledger() helpers as vip.sql's
-- dividend/draw/wheel payouts), then inserts into user_rank_claims — the unique(user_id,rank_key)
-- constraint is the actual, final guarantee against a double payout even under a race.
-- ---------------------------------------------------------------------------------------------
create or replace function public.claim_rank_rewards() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_total numeric := 0; v_wallet jsonb; v_claimed text[];
  v_tier record; v_sum numeric := 0; v_new jsonb := '[]'::jsonb;
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  select total into v_total from public.user_turnover where user_id = v_uid;
  v_total := coalesce(v_total, 0);
  select coalesce(array_agg(rank_key), '{}') into v_claimed from public.user_rank_claims where user_id = v_uid;
  select data into v_wallet from public.wallets where user_id = v_uid for update;
  for v_tier in select * from public.rank_tiers where turnover_threshold <= v_total
    and not (rank_key = any(v_claimed)) order by sort_order asc
  loop
    insert into public.user_rank_claims (user_id, rank_key, reward_amount) values (v_uid, v_tier.rank_key, v_tier.reward_amount)
      on conflict (user_id, rank_key) do nothing;
    if found then
      v_sum := v_sum + v_tier.reward_amount;
      v_new := v_new || jsonb_build_object('key', v_tier.rank_key, 'label', v_tier.label, 'reward', v_tier.reward_amount);
    end if;
  end loop;
  if v_sum = 0 then return jsonb_build_object('claimed', '[]'::jsonb, 'totalPaid', 0); end if;
  if v_wallet is null then v_wallet := jsonb_build_object('mainBalance', 0, 'bonusBalance', 0, 'ledger', '[]'::jsonb, 'wager', jsonb_build_object('target', 0, 'progress', 0)); end if;
  v_wallet := public.vip_credit_main(v_wallet, v_sum, 'RANK_REWARD');
  insert into public.wallets (user_id, data) values (v_uid, v_wallet)
    on conflict (user_id) do update set data = excluded.data, updated_at = now();
  return jsonb_build_object('claimed', v_new, 'totalPaid', v_sum);
end $$;

grant execute on function public.register_turnover(text, numeric) to authenticated;
grant execute on function public.get_rank_progress_state(), public.claim_rank_rewards() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- admin_config.data->'ranks' — variables this file reads (safe defaults if the key is missing):
--   max_turnover_per_call   per-call ceiling on register_turnover(), coins       default 2000000
--   min_call_interval_s     minimum seconds between one user's register_turnover() calls  default 1
-- ---------------------------------------------------------------------------------------------
