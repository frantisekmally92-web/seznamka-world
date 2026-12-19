-- Seznamka World: základní databázové schéma pro Supabase.
-- Spusť v Supabase SQL Editoru v novém projektu.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 50),
  age int not null check (age between 18 and 110),
  city text check (char_length(city) <= 80),
  about text check (char_length(about) <= 700),
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references public.profiles(id) on delete cascade,
  to_user uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint no_self_like check (from_user <> to_user),
  constraint unique_like unique (from_user, to_user)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 1000),
  status text not null default 'open' check (status in ('open','reviewing','closed')),
  created_at timestamptz not null default now(),
  constraint no_self_report check (reporter_id <> reported_user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  constraint no_self_message check (sender_id <> recipient_id)
);

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin'))
);

create table if not exists public.premium_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'inactive' check (status in ('inactive','active','past_due','cancelled')),
  plan text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer
set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'); $$;

alter table public.profiles enable row level security;
alter table public.likes enable row level security;
alter table public.reports enable row level security;
alter table public.messages enable row level security;
alter table public.user_roles enable row level security;
alter table public.premium_subscriptions enable row level security;

drop policy if exists "Authenticated users can view profiles" on public.profiles;
create policy "Authenticated users can view profiles" on public.profiles for select to authenticated using (true);
drop policy if exists "Users create own profile" on public.profiles;
create policy "Users create own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id or public.is_admin()) with check (auth.uid() = id or public.is_admin());

drop policy if exists "Users create own likes" on public.likes;
create policy "Users create own likes" on public.likes for insert to authenticated with check (auth.uid() = from_user);
drop policy if exists "Users see likes they sent or received" on public.likes;
create policy "Users see likes they sent or received" on public.likes for select to authenticated using (auth.uid() = from_user or auth.uid() = to_user or public.is_admin());
drop policy if exists "Users remove own likes" on public.likes;
create policy "Users remove own likes" on public.likes for delete to authenticated using (auth.uid() = from_user or public.is_admin());

drop policy if exists "Users submit reports" on public.reports;
create policy "Users submit reports" on public.reports for insert to authenticated with check (auth.uid() = reporter_id);
drop policy if exists "Reporters and admins view reports" on public.reports;
create policy "Reporters and admins view reports" on public.reports for select to authenticated using (auth.uid() = reporter_id or public.is_admin());
drop policy if exists "Admins update reports" on public.reports;
create policy "Admins update reports" on public.reports for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Participants view messages" on public.messages;
create policy "Participants view messages" on public.messages for select to authenticated using (auth.uid() = sender_id or auth.uid() = recipient_id or public.is_admin());
drop policy if exists "Sender sends messages" on public.messages;
create policy "Sender sends messages" on public.messages for insert to authenticated with check (auth.uid() = sender_id);

drop policy if exists "Users view own role" on public.user_roles;
create policy "Users view own role" on public.user_roles for select to authenticated using (auth.uid() = user_id or public.is_admin());
drop policy if exists "Users view own subscription" on public.premium_subscriptions;
create policy "Users view own subscription" on public.premium_subscriptions for select to authenticated using (auth.uid() = user_id or public.is_admin());

-- Záměrně není vytvořena veřejná cesta k zápisu rolí ani prémiových plateb.
-- Prvního správce přidej ručně po registraci účtu (nahraď UUID):
-- insert into public.user_roles(user_id, role) values ('TVE-UUID-Z-AUTH-USERS', 'admin');
-- Toto proveď pouze z důvěryhodného Supabase SQL Editoru.
