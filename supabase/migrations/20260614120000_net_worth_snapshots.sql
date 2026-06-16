-- Net Worth Tracker — point-in-time snapshots of a user's finances.
-- HOW TO RUN: Supabase Dashboard → SQL Editor → New query → paste → Run.
-- Idempotent; safe to re-run.

create table if not exists public.net_worth_snapshots (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  snapshot_date date not null,
  cash          numeric not null default 0,
  investments   numeric not null default 0,
  debt          numeric not null default 0,
  total         numeric generated always as (cash + investments - debt) stored,
  created_at    timestamptz not null default now(),
  -- one snapshot per day per user → lets the app upsert "today" instead of duplicating
  unique (user_id, snapshot_date)
);

create index if not exists idx_nws_user_date
  on public.net_worth_snapshots (user_id, snapshot_date);

-- Row Level Security: users can only read/write their own snapshots.
alter table public.net_worth_snapshots enable row level security;

drop policy if exists "own net worth snapshots" on public.net_worth_snapshots;
create policy "own net worth snapshots" on public.net_worth_snapshots
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
