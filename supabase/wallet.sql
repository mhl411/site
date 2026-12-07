-- Z1 real, cross-device Wallet backend on Supabase (Postgres + RLS).
-- Run once in Supabase → SQL Editor, after profiles.sql (and orders.sql, support.sql) are applied.
--
-- Before this, a player's coin balance (src/backendLedgerService.js's wallet: mainBalance,
-- bonusBalance, ledger, wager) lived only in that one browser's localStorage
-- (pp_store_v3::<userId>) — signing into the same real account on a different browser or device
-- started that account's wallet over at zero, because there was nowhere else for it to live.
--
-- Scope of this table, stated plainly: it is a SNAPSHOT the signed-in browser pushes after every
-- wallet change, written and read with the player's own Supabase account (auth.uid()) — not a
-- server-authoritative ledger. Every wallet mutation (deposit, bet, win, withdraw, …) still runs
-- entirely in the browser, exactly as before (src/backendLedgerService.js is unchanged); this
-- table only carries the result along to the next browser/device that account signs into. Two
-- browsers playing the SAME account at the same time can still drift until one of them reloads —
-- same "last-synced snapshot, not a live balance" honesty already documented for the Admin panel's
-- existing Race/Activity-log sync (see pack-site-admin notes) — this is not a new kind of
-- limitation for this project, just the same one extended to the player's own wallet. And since
-- this whole project is an explicit no-real-money demo economy, a client that can write its own
-- wallet row is not a new risk either: today's localStorage wallet already has zero server
-- verification (anyone can edit it in devtools); this table is exactly as trustworthy, just shared.

create table if not exists public.wallets (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.wallets enable row level security;

drop policy if exists "select own wallet" on public.wallets;
create policy "select own wallet" on public.wallets for select using (auth.uid() = user_id);
drop policy if exists "insert own wallet" on public.wallets;
create policy "insert own wallet" on public.wallets for insert with check (auth.uid() = user_id);
drop policy if exists "update own wallet" on public.wallets;
create policy "update own wallet" on public.wallets for update using (auth.uid() = user_id);
