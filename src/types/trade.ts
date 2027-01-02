export type Direction = 'long' | 'short'
export type ExitReason = 'tp' | 'sl' | 'breakeven' | 'manual' | 'time' | 'other'

export interface TradeChecklistItem {
  text: string
  checked: boolean
}

export interface Trade {
  id: string
  user_id: string
  symbol: string
  direction: Direction
  entry_price: number
  exit_price: number | null
  stop_loss: number | null
  take_profit: number | null
  size: number
  fees: number
  pnl: number | null
  r_multiple: number | null
  opened_at: string
  closed_at: string | null
  setup: string | null
  emotion: string | null
  notes: string | null
  screenshot_url: string | null
  account_balance: number | null
  risk_amount: number | null
  risk_percent: number | null
  planned_rr: number | null
  point_value: number
  strategy_id: string | null
  checklist: TradeChecklistItem[] | null
  mae_price: number | null
  mfe_price: number | null
  exit_reason: ExitReason | null
  followed_plan: boolean | null
  mistakes: string[] | null
  setup_quality: number | null
  timeframe: string | null
  review: string | null
  created_at: string
}

// Lo que enviamos al insertar: id, user_id y created_at los pone la base de datos
export type TradeInsert = Omit<Trade, 'id' | 'user_id' | 'created_at'>
