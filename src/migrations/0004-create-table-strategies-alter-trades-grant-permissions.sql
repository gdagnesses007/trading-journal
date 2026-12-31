create table strategies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  description text,
  rules text,
  checklist jsonb not null default '[]'::jsonb,
  created_at timestamptz default now()
);

alter table strategies enable row level security;

create policy "Users manage own strategies"
  on strategies for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.strategies to authenticated;

alter table trades
  add column if not exists strategy_id uuid references strategies(id) on delete set null,
  add column if not exists checklist jsonb;

create index if not exists trades_strategy_id_idx on trades(strategy_id);