create table trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  symbol text not null,
  direction text not null check (direction in ('long','short')),
  entry_price numeric not null,
  exit_price numeric,
  stop_loss numeric,
  take_profit numeric,
  size numeric not null,
  fees numeric default 0,
  pnl numeric,
  r_multiple numeric,
  opened_at timestamptz not null,
  closed_at timestamptz,
  setup text,
  emotion text,
  notes text,
  screenshot_url text,
  created_at timestamptz default now()
);

alter table trades enable row level security;

create policy "Users manage own trades"
  on trades for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);