export interface Strategy {
  id: string
  user_id: string
  name: string
  description: string | null
  rules: string | null
  checklist: string[]
  created_at: string
}

export type StrategyInsert = Omit<Strategy, 'id' | 'user_id' | 'created_at'>
