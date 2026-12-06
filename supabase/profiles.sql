-- Z1 real accounts on Supabase (Supabase Auth + a small public.profiles table).
-- Run once in Supabase → SQL Editor, after the project has Auth enabled (it is, by default).
--
-- What this gives you: email+password sign-up/sign-in is handled by Supabase Auth itself (real
-- password hashing, real session tokens, real confirmation emails). This table only stores the
-- public profile fields the site needs (nickname, gaming tags, referral, …), one row per
-- auth.users row, so a registration is a real row here — not just something in the browser.
--
-- Security model: Row Level Security is on. A signed-in user can only read/write their own row
-- (auth.uid() = id). nickname_taken() is the one function the public anon key may call, and it
-- only ever returns true/false — it never exposes the table's rows.

create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  nickname     text not null unique,
  avatar       int not null default floor(random() * 8)::int,
  gaming       jsonb not null default '{"primary":null,"psn":"","xbox":"","ea":""}'::jsonb,
  telegram_bot jsonb not null default '{"linked":false,"at":null}'::jsonb,
  referral     jsonb not null default jsonb_build_object('code', upper(substr(md5(random()::text), 1, 8)), 'invited', 0, 'earned', 0, 'pending', 0),
  referred_by  uuid references public.profiles (id),
  daily_at     bigint not null default 0,
  onboarded    boolean not null default false,
  two_fa       boolean not null default false,
  role         text not null default 'user',
  banned       boolean not null default false,
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "select own profile" on public.profiles;
create policy "select own profile" on public.profiles for select using (auth.uid() = id);

drop policy if exists "insert own profile" on public.profiles;
create policy "insert own profile" on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update using (auth.uid() = id);

-- Public, anon-callable: is this nickname already registered? Exposes no other data.
create or replace function public.nickname_taken(p_nick text)
returns boolean language sql security definer set search_path = public as
$$ select exists (select 1 from public.profiles where lower(nickname) = lower(p_nick)) $$;

grant execute on function public.nickname_taken(text) to anon, authenticated;
