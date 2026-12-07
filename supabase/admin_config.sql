-- Z1 real, cross-device Admin live-config backend on Supabase (Postgres + operator key).
-- Run once in Supabase → SQL Editor, after support.sql (uses its support_is_op()).
--
-- The Admin panel's LiveOps config (src/live.js, localStorage "z1_liveops_v1" — RTP, pack prices,
-- drop rates, promos, maintenance mode, …) is what actually controls what every VISITOR sees and
-- plays, not just what the admin sees. Before this it lived only in the signed-in admin's own
-- browser, which meant an admin's change on one browser/device never reached a visitor on a
-- different machine at all — this is the one piece of the earlier phases that isn't just "nice to
-- have for the admin", it is the thing the whole Admin panel exists to control.
--
-- One row (id=1, a singleton — there is only ever one live config). Readable by ANYONE, including
-- an anonymous visitor who isn't signed in at all (src/live.js applies this to the live site for
-- every visitor, so it can't require auth.uid() the way a player's own wallet/orders do). Writable
-- only through admin_set_config(), gated by the SAME Live Support operator key as orders.sql/
-- support.sql — never a raw client UPDATE, so a visitor reading this table can't also rewrite it.

create table if not exists public.admin_config (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.admin_config (id) values (1) on conflict do nothing;

alter table public.admin_config enable row level security;

drop policy if exists "anyone can read admin config" on public.admin_config;
create policy "anyone can read admin config" on public.admin_config for select using (true);
-- No insert/update/delete policy: the row is seeded once above and only ever changed by the
-- function below, which runs as its owner (security definer), not as the calling role.

create or replace function public.admin_set_config(p_key text, p_data jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  if not support_is_op(p_key) then raise exception 'bad key'; end if;
  if octet_length(coalesce(p_data, '{}')::text) > 200000 then raise exception 'config too large'; end if;
  update public.admin_config set data = p_data, updated_at = now() where id = 1;
  return p_data;
end $$;

grant select on public.admin_config to anon, authenticated;
grant execute on function public.admin_set_config(text, jsonb) to anon, authenticated;
