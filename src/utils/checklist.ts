import type { TradeChecklistItem } from '@/types/trade'

export function checklistProgress(items: TradeChecklistItem[] | null | undefined) {
  const total = items?.length ?? 0
  const done = items?.filter((i) => i.checked).length ?? 0
  return { done, total }
}
