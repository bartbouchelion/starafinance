-- Stara Finance — database schema for Supabase (Postgres)
-- HOW TO RUN: Supabase Dashboard → SQL Editor → New query → paste this → Run.
-- Safe to re-run (uses "if not exists" / "drop policy if exists").

-- ===========================================================================
-- Tables
-- ===========================================================================

-- 1. profiles — one row per user (auto-created on sign up; see trigger below)
create table if not exists public.profiles (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null unique references auth.users (id) on delete cascade,
  monthly_income      numeric,
  subscription_status text not null default 'trialing'
                        check (subscription_status in ('trialing', 'active', 'inactive')),
  subscription_plan   text check (subscription_plan in ('monthly', 'yearly')),
  stripe_customer_id  text,
  trial_ends_at       timestamptz,
  created_at          timestamptz not null default now()
);

-- 2. budgets
create table if not exists public.budgets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  housing       numeric default 0,
  food          numeric default 0,
  transport     numeric default 0,
  entertainment numeric default 0,
  other         numeric default 0,
  created_at    timestamptz not null default now()
);

-- 3. goals
create table if not exists public.goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  name          text not null,
  target_amount numeric not null default 0,
  saved_amount  numeric not null default 0,
  deadline      date,
  status        text not null default 'active'
                  check (status in ('active', 'completed', 'archived')),
  created_at    timestamptz not null default now()
);

-- 4. chat_messages
create table if not exists public.chat_messages (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       text not null check (role in ('user', 'assistant')),
  content    text not null,
  created_at timestamptz not null default now()
);

-- 5. transactions (for the spending analyzer)
create table if not exists public.transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  description text not null,
  amount      numeric not null default 0,
  category    text,
  logged_at   timestamptz not null default now()
);

-- CSV/PDF upload future-proofing: tag where a transaction came from + keep the
-- raw description. `source` lets Teller/Plaid imports later merge into the same
-- table with no migration. Idempotent; safe to re-run on an existing project.
alter table public.transactions add column if not exists type   text;
alter table public.transactions add column if not exists raw    text;
alter table public.transactions add column if not exists source text not null default 'manual';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'transactions_type_chk') then
    alter table public.transactions
      add constraint transactions_type_chk check (type is null or type in ('debit', 'credit'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'transactions_source_chk') then
    alter table public.transactions
      add constraint transactions_source_chk check (source in ('manual', 'csv', 'pdf', 'teller'));
  end if;
end $$;

-- 6. debts
create table if not exists public.debts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  name             text not null,
  balance          numeric not null default 0,
  starting_balance numeric,
  interest_rate    numeric not null default 0,
  min_payment      numeric not null default 0,
  created_at       timestamptz not null default now()
);

-- 7. weekly_digests
create table if not exists public.weekly_digests (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  summary    text not null,
  week_start date not null,
  sent_at    timestamptz
);

-- Indexes (RLS filters on user_id on every query)
create index if not exists idx_budgets_user      on public.budgets (user_id);
create index if not exists idx_goals_user         on public.goals (user_id);
create index if not exists idx_chat_user          on public.chat_messages (user_id, created_at);
create index if not exists idx_transactions_user  on public.transactions (user_id, logged_at);
create index if not exists idx_debts_user         on public.debts (user_id);
create index if not exists idx_digests_user       on public.weekly_digests (user_id);

-- ===========================================================================
-- Row Level Security — a user can only read/write their own rows
-- ===========================================================================

alter table public.profiles       enable row level security;
alter table public.budgets        enable row level security;
alter table public.goals          enable row level security;
alter table public.chat_messages  enable row level security;
alter table public.transactions   enable row level security;
alter table public.debts          enable row level security;
alter table public.weekly_digests enable row level security;

-- profiles: read + update own (inserts happen via the signup trigger, which is
-- SECURITY DEFINER and bypasses RLS — users can't create arbitrary profiles).
drop policy if exists "own profile - select" on public.profiles;
create policy "own profile - select" on public.profiles
  for select using (auth.uid() = user_id);
drop policy if exists "own profile - update" on public.profiles;
create policy "own profile - update" on public.profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Data tables: full CRUD on own rows.
drop policy if exists "own budgets" on public.budgets;
create policy "own budgets" on public.budgets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own goals" on public.goals;
create policy "own goals" on public.goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own chat" on public.chat_messages;
create policy "own chat" on public.chat_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own transactions" on public.transactions;
create policy "own transactions" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own debts" on public.debts;
create policy "own debts" on public.debts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- weekly_digests: users read their own; the server writes them with the
-- service-role key (which bypasses RLS), so no insert policy is needed.
drop policy if exists "own digests - select" on public.weekly_digests;
create policy "own digests - select" on public.weekly_digests
  for select using (auth.uid() = user_id);

-- ===========================================================================
-- Auto-create a profile (with an 8-day trial) when a new user signs up
-- ===========================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, subscription_status, trial_ends_at)
  values (new.id, 'trialing', now() + interval '8 days');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===========================================================================
-- Debt payoff progress — track each debt's opening balance so the app can show
-- a payoff progress bar. Idempotent; safe to re-run on an existing project.
-- ===========================================================================

alter table public.debts add column if not exists starting_balance numeric;
update public.debts set starting_balance = balance where starting_balance is null;

-- Default starting_balance to the opening balance when a debt is created.
create or replace function public.set_debt_starting_balance()
returns trigger
language plpgsql
as $$
begin
  if new.starting_balance is null then
    new.starting_balance := new.balance;
  end if;
  return new;
end;
$$;

drop trigger if exists set_debt_starting_balance on public.debts;
create trigger set_debt_starting_balance
  before insert on public.debts
  for each row execute function public.set_debt_starting_balance();
