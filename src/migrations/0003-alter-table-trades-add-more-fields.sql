alter table trades
  add column if not exists account_balance numeric,
  add column if not exists risk_amount numeric,
  add column if not exists risk_percent numeric,
  add column if not exists planned_rr numeric,
  add column if not exists point_value numeric not null default 1;