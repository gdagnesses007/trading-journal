alter table trades
  add column if not exists mae_price numeric,
  add column if not exists mfe_price numeric,
  add column if not exists exit_reason text
    check (exit_reason in ('tp','sl','breakeven','manual','time','other')),
  add column if not exists followed_plan boolean,
  add column if not exists mistakes text[],
  add column if not exists setup_quality smallint
    check (setup_quality between 1 and 5),
  add column if not exists timeframe text,
  add column if not exists review text;