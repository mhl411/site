-- Z1 "Bracket Predictions" — VIP-only, start-to-final tournament bracket prediction game.
-- Run once in Supabase → SQL Editor, after profiles.sql, orders.sql, wallet.sql, admin_config.sql,
-- support.sql and vip.sql are already applied (uses support_is_op() from support.sql, wallets
-- from wallet.sql, vip_credit_main()/vip_push_ledger() from vip.sql, and checks subscriptions
-- exactly like every other VIP-gated RPC in vip.sql).
--
-- Demo-economy scope, same as everywhere else in this project: the payout (1,000,000 / 500,000 /
-- 100,000 / 0 demo coins) is credited straight to wallets.mainBalance, never to a real account.
-- What is genuinely server-authoritative (the whole point of this file): a browser cannot submit
-- or change how many mistakes its own prediction has, what tier that maps to, or how many coins
-- get credited — submit_bracket_prediction() only ever stores the player's raw picks, and
-- settle_bracket_tournament() is the only place mistakes are counted (against actual_results_json)
-- and coins are paid out, run by an operator from the Admin panel with the same key every other
-- admin-only RPC in this project already uses. Deliberately does NOT touch cup/turnover state —
-- a bracket payout must never add to that week's Turnover Race XP (src/cup.js is untouched here),
-- same rule vip.sql's claim_weekly_dividend() already follows for dividends.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------

create table if not exists public.bracket_tournaments (
  id                   uuid primary key default gen_random_uuid(),
  title                text not null,
  competition_label    text not null,
  -- Ordered stages from the opening round to the final, each a node the player predicts:
  -- [{ id, label, round: "r16"|"qf"|"sf"|"final", teamA, teamB }] for the round-of-16's fixed
  -- opening matchups, or [{ id, label, round, slotA, slotB }] (slotA/slotB reference an earlier
  -- stage's winner) for every later round — a plain single-elimination bracket, 16 teams straight
  -- through to the champion, no group stage. The client walks this graph to render the bracket
  -- and to carry an early pick through to later rounds; the server only ever compares the
  -- player's full picks_json against actual_results_json node-by-node, it never re-derives the
  -- graph itself.
  bracket_stages_json  jsonb not null,
  -- Filled in once real results are known, same node-id shape as picks_json: { [stageId]: pick }.
  actual_results_json  jsonb,
  lock_at              timestamptz not null,
  status               text not null default 'open' check (status in ('open', 'locked', 'settled')),
  created_at           timestamptz not null default now()
);

create table if not exists public.bracket_predictions (
  id              uuid primary key default gen_random_uuid(),
  tournament_id   uuid not null references public.bracket_tournaments (id) on delete cascade,
  user_id         uuid not null references auth.users (id) on delete cascade,
  picks_json      jsonb not null,
  mistakes_count  int,
  reward_amount   numeric not null default 0,
  is_settled      boolean not null default false,
  settled_at      timestamptz,
  updated_at      timestamptz not null default now(),
  unique (tournament_id, user_id)
);

create index if not exists bracket_predictions_tournament on public.bracket_predictions (tournament_id);

-- ---------------------------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------------------------

alter table public.bracket_tournaments  enable row level security;
alter table public.bracket_predictions  enable row level security;

-- Tournament shape (groups/stages/deadline) is public — everyone sees the bracket to preview it,
-- same as the pack catalogue. actual_results_json is included too (it's only populated after
-- settlement, i.e. once it no longer matters), there is no secret to hide after the fact.
drop policy if exists bracket_tournaments_read on public.bracket_tournaments;
create policy bracket_tournaments_read on public.bracket_tournaments for select using (true);
-- No insert/update/delete policy: tournaments are created and settled only by the SECURITY
-- DEFINER functions below (or directly by an operator in the SQL editor), never by a client.

-- A player reads only their OWN prediction row.
drop policy if exists bracket_predictions_read_own on public.bracket_predictions;
create policy bracket_predictions_read_own on public.bracket_predictions for select
  using (user_id = auth.uid());
-- No insert/update policy at all: a row is only ever written by submit_bracket_prediction() /
-- settle_bracket_tournament() (SECURITY DEFINER), same pattern as subscriptions in vip.sql.

-- ---------------------------------------------------------------------------------------------
-- 1. Tournament + the caller's own prediction state
-- ---------------------------------------------------------------------------------------------

-- Returns the given tournament (or the latest 'open'/'locked' one if p_tournament_id is null),
-- the caller's own prediction if any, whether their VIP subscription is currently active, and a
-- short history of this player's already-settled brackets. Anonymous-safe (anon may preview the
-- bracket; vip_active/my_prediction are simply false/null for a signed-out caller).
create or replace function public.get_bracket_tournament_state(p_tournament_id uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_t record; v_pred record; v_active boolean := false; v_history jsonb;
begin
  if p_tournament_id is not null then
    select * into v_t from public.bracket_tournaments where id = p_tournament_id;
  else
    select * into v_t from public.bracket_tournaments where status in ('open', 'locked')
      order by created_at desc limit 1;
  end if;
  if v_t.id is null then return jsonb_build_object('tournament', null); end if;

  if v_uid is not null then
    select (expires_at > now()) into v_active from public.subscriptions where user_id = v_uid;
    v_active := coalesce(v_active, false);
    select * into v_pred from public.bracket_predictions where tournament_id = v_t.id and user_id = v_uid;
    select coalesce(jsonb_agg(jsonb_build_object(
        'tournamentId', bp.tournament_id, 'title', bt.title, 'mistakesCount', bp.mistakes_count,
        'rewardAmount', bp.reward_amount, 'settledAt', bp.settled_at) order by bp.settled_at desc), '[]'::jsonb)
      into v_history
      from public.bracket_predictions bp join public.bracket_tournaments bt on bt.id = bp.tournament_id
      where bp.user_id = v_uid and bp.is_settled limit 20;
  end if;

  return jsonb_build_object(
    'tournament', jsonb_build_object(
      'id', v_t.id, 'title', v_t.title, 'competitionLabel', v_t.competition_label,
      'stages', v_t.bracket_stages_json,
      'actualResults', v_t.actual_results_json, 'lockAt', v_t.lock_at, 'status', v_t.status),
    'vipActive', v_active,
    'myPrediction', case when v_pred.id is null then null else jsonb_build_object(
      'picks', v_pred.picks_json, 'mistakesCount', v_pred.mistakes_count,
      'rewardAmount', v_pred.reward_amount, 'isSettled', v_pred.is_settled, 'settledAt', v_pred.settled_at) end,
    'rewardLadder', jsonb_build_object('0', 1000000, '1', 500000, '2to3', 100000, '4plus', 0),
    'history', coalesce(v_history, '[]'::jsonb)
  );
end $$;

-- ---------------------------------------------------------------------------------------------
-- 2. Submitting a prediction
-- ---------------------------------------------------------------------------------------------

-- Stores the player's own full start-to-final picks_json. Requires: signed in, an active
-- subscription (expires_at > now() — a browser cannot fake this, it's read from the server's own
-- row for auth.uid()), the tournament still 'open', and now() < lock_at. Validates every stage
-- id declared in bracket_stages_json has a pick before accepting it (an incomplete bracket is
-- rejected rather than silently scored as all-wrong later). No mistake count, tier or reward is
-- ever accepted from the client — those only ever come from settle_bracket_tournament() below.
create or replace function public.submit_bracket_prediction(p_tournament_id uuid, p_picks jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_t record; v_active boolean; v_missing text;
begin
  if v_uid is null then raise exception 'sign in first'; end if;
  select (expires_at > now()) into v_active from public.subscriptions where user_id = v_uid;
  if not coalesce(v_active, false) then raise exception 'FC-ZONE VIP subscription required'; end if;
  select * into v_t from public.bracket_tournaments where id = p_tournament_id for update;
  if v_t.id is null then raise exception 'tournament not found'; end if;
  if v_t.status <> 'open' then raise exception 'predictions are closed for this tournament'; end if;
  if now() >= v_t.lock_at then raise exception 'the deadline for this bracket has passed'; end if;
  select s.value into v_missing from jsonb_array_elements_text(
      (select jsonb_agg(e->>'id') from jsonb_array_elements(v_t.bracket_stages_json) e)) s(value)
    where p_picks->s.value is null limit 1;
  if v_missing is not null then raise exception 'fill in every stage before submitting (missing: %)', v_missing; end if;
  insert into public.bracket_predictions (tournament_id, user_id, picks_json, updated_at)
    values (p_tournament_id, v_uid, p_picks, now())
    on conflict (tournament_id, user_id) do update set picks_json = excluded.picks_json, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 3. Settling a tournament (operator-triggered, once actual_results_json is filled in)
-- ---------------------------------------------------------------------------------------------

-- Compares every participant's picks_json against actual_results_json node-by-node, counts
-- mismatches, pays out per the fixed ladder (0→1,000,000 / 1→500,000 / 2-3→100,000 / 4+→0) and
-- marks both the prediction and the tournament settled. Idempotent: already-settled predictions
-- are skipped, so a retried call (or a second admin click) never pays twice. Deliberately does
-- NOT call anything Turnover-Race related — a bracket payout must never add to that week's XP,
-- same rule claim_weekly_dividend() follows for dividends (see vip.sql).
create or replace function public.settle_bracket_tournament(p_key text, p_tournament_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_t record; v_pred record; v_mistakes int; v_reward numeric; v_wallet jsonb; v_settled int := 0;
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  select * into v_t from public.bracket_tournaments where id = p_tournament_id for update;
  if v_t.id is null then raise exception 'tournament not found'; end if;
  if v_t.actual_results_json is null then raise exception 'actual_results_json is not filled in yet'; end if;

  for v_pred in select * from public.bracket_predictions where tournament_id = p_tournament_id and not is_settled for update loop
    select count(*) into v_mistakes
      from jsonb_array_elements(v_t.bracket_stages_json) e
      where (v_pred.picks_json->>(e->>'id')) is distinct from (v_t.actual_results_json->>(e->>'id'));
    v_reward := case when v_mistakes = 0 then 1000000 when v_mistakes = 1 then 500000
                     when v_mistakes between 2 and 3 then 100000 else 0 end;
    if v_reward > 0 then
      select data into v_wallet from public.wallets where user_id = v_pred.user_id for update;
      if v_wallet is null then v_wallet := '{}'::jsonb; end if;
      v_wallet := public.vip_credit_main(v_wallet, v_reward, 'BRACKET_PREDICTION_WIN');
      insert into public.wallets (user_id, data) values (v_pred.user_id, v_wallet)
        on conflict (user_id) do update set data = v_wallet, updated_at = now();
    end if;
    update public.bracket_predictions set mistakes_count = v_mistakes, reward_amount = v_reward,
      is_settled = true, settled_at = now(), updated_at = now() where id = v_pred.id;
    v_settled := v_settled + 1;
  end loop;

  update public.bracket_tournaments set status = 'settled' where id = p_tournament_id;
  return jsonb_build_object('ok', true, 'settledCount', v_settled);
end $$;

-- Convenience for an operator: lock a tournament (stop new/changed predictions) once its first
-- stage has kicked off, without waiting for lock_at. Idempotent.
create or replace function public.lock_bracket_tournament(p_key text, p_tournament_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  update public.bracket_tournaments set status = 'locked' where id = p_tournament_id and status = 'open';
  return jsonb_build_object('ok', true);
end $$;

-- Convenience for an operator: create a tournament straight from the Admin panel's JSON editor,
-- or set/replace actual_results_json before calling settle_bracket_tournament.
create or replace function public.admin_upsert_bracket_tournament(p_key text, p_tournament jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  if p_tournament->>'id' is not null then
    update public.bracket_tournaments set
      title = coalesce(p_tournament->>'title', title),
      competition_label = coalesce(p_tournament->>'competitionLabel', competition_label),
      bracket_stages_json = coalesce(p_tournament->'stages', bracket_stages_json),
      actual_results_json = coalesce(p_tournament->'actualResults', actual_results_json),
      lock_at = coalesce((p_tournament->>'lockAt')::timestamptz, lock_at),
      status = coalesce(p_tournament->>'status', status)
    where id = (p_tournament->>'id')::uuid
    returning id into v_id;
  else
    insert into public.bracket_tournaments (title, competition_label, bracket_stages_json, lock_at)
      values (p_tournament->>'title', p_tournament->>'competitionLabel',
        p_tournament->'stages', (p_tournament->>'lockAt')::timestamptz)
      returning id into v_id;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

-- Convenience for an operator: the Admin panel's tournament list needs every tournament, not
-- just the single latest open/locked one get_bracket_tournament_state returns — this is the one
-- genuinely missing read path. Cheap per-row prediction count via a correlated subquery (this
-- table is small — a handful of tournaments, ever).
create or replace function public.admin_list_bracket_tournaments(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_out jsonb;
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', bt.id, 'title', bt.title, 'competitionLabel', bt.competition_label,
      'status', bt.status, 'lockAt', bt.lock_at, 'createdAt', bt.created_at,
      'predictionCount', (select count(*) from public.bracket_predictions bp where bp.tournament_id = bt.id)
    ) order by bt.created_at desc), '[]'::jsonb)
    into v_out
    from public.bracket_tournaments bt;
  return v_out;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------------------------

grant execute on function public.get_bracket_tournament_state(uuid) to anon, authenticated;
grant execute on function public.submit_bracket_prediction(uuid, jsonb) to authenticated;
grant execute on function
  public.settle_bracket_tournament(text, uuid), public.lock_bracket_tournament(text, uuid),
  public.admin_upsert_bracket_tournament(text, jsonb), public.admin_list_bracket_tournaments(text)
  to anon, authenticated;
