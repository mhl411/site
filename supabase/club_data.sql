-- Z1 real, cross-device Club data backend on Supabase (Postgres + RLS).
-- Run once in Supabase → SQL Editor, after profiles.sql (independent of orders.sql/wallet.sql).
--
-- Before this, a player's Club (owned cards, SBC storage/progress, squad, order/exchange history,
-- Turnover Race season record, pack-open/milestone counters — everything in App.jsx's per-account
-- state `s` besides the wallet, which already has its own table, see wallet.sql) lived only in that
-- one browser's localStorage (pp_store_v3::<userId>). Signing into the same real account on a
-- different browser/device started the Club over empty, same complaint as the wallet.
--
-- Same scope and security model as wallet.sql, stated plainly again here since this is the table
-- most likely to be read next: a SNAPSHOT the signed-in browser pushes after every change, written
-- and read with the player's own Supabase account (auth.uid()) — not a server-authoritative store.
-- Every change still happens entirely client-side; this table only carries the result to the next
-- browser/device. A client can write its own row (RLS restricts WHICH row, not what value) — the
-- same trust level as today's localStorage, which already has zero server-side verification. This
-- project is an explicit no-real-money demo economy throughout, so that is not a new risk.

create table if not exists public.club_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.club_data enable row level security;

drop policy if exists "select own club data" on public.club_data;
create policy "select own club data" on public.club_data for select using (auth.uid() = user_id);
drop policy if exists "insert own club data" on public.club_data;
create policy "insert own club data" on public.club_data for insert with check (auth.uid() = user_id);
drop policy if exists "update own club data" on public.club_data;
create policy "update own club data" on public.club_data for update using (auth.uid() = user_id);

-- Same fix as wallet.sql: Postgres checks the table's own GRANTs before RLS, and this table never
-- had one — requests were failing with "permission denied for table club_data" before RLS even ran.
grant select, insert, update on public.club_data to authenticated;
