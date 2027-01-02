import type { Trade } from '@/types/trade'
import { checklistProgress } from '@/utils/checklist'
import { calculateExcursions } from '@/utils/excursions'

export type ClosedTrade = Trade & { pnl: number }

export interface EquityPoint {
  date: string
  pnl: number
  equity: number
}

export interface Summary {
  count: number
  wins: number
  losses: number
  breakeven: number
  winRate: number | null // en %
  netPnl: number
  grossProfit: number
  grossLoss: number
  profitFactor: number | null // Infinity si no hay pérdidas
  avgWin: number | null
  avgLoss: number | null // número negativo
  payoff: number | null // ganancia prom. / |pérdida prom.|
  expectancy: number | null
  avgR: number | null
  totalR: number
  best: number | null
  worst: number | null
  maxDrawdown: number
  maxWinStreak: number
  maxLossStreak: number
}

export interface GroupRow {
  label: string
  count: number
  winRate: number | null
  netPnl: number
  avgR: number | null
  profitFactor: number | null
}

export interface TradeFilters {
  days: number | null
  symbol: string | null
}

const refDate = (t: Trade) => t.closed_at ?? t.opened_at
const time = (t: Trade) => new Date(refDate(t)).getTime()
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
const mean = (values: number[]) => (values.length ? sum(values) / values.length : null)

function isClosed(t: Trade): t is ClosedTrade {
  return t.exit_price !== null && t.pnl !== null
}

// Trades cerrados, ordenados por fecha de cierre (no modifica el arreglo original)
export function closedTrades(trades: Trade[]): ClosedTrade[] {
  return trades.filter(isClosed).sort((a, b) => time(a) - time(b))
}

function profitFactorOf(pnls: number[]): number | null {
  const grossProfit = sum(pnls.filter((p) => p > 0))
  const grossLoss = Math.abs(sum(pnls.filter((p) => p < 0)))
  if (grossLoss === 0) return grossProfit > 0 ? Infinity : null
  return grossProfit / grossLoss
}

const rValues = (list: ClosedTrade[]) =>
  list.map((t) => t.r_multiple).filter((r): r is number => r !== null)

export function summarize(trades: Trade[]): Summary {
  const closed = closedTrades(trades)
  const pnls = closed.map((t) => t.pnl)
  const winners = pnls.filter((p) => p > 0)
  const losers = pnls.filter((p) => p < 0)
  const rs = rValues(closed)
  const count = closed.length

  let equity = 0
  let peak = 0
  let maxDrawdown = 0
  let winStreak = 0
  let lossStreak = 0
  let maxWinStreak = 0
  let maxLossStreak = 0

  for (const p of pnls) {
    equity += p
    peak = Math.max(peak, equity)
    maxDrawdown = Math.max(maxDrawdown, peak - equity)

    if (p > 0) {
      winStreak += 1
      lossStreak = 0
    } else if (p < 0) {
      lossStreak += 1
      winStreak = 0
    } else {
      winStreak = 0
      lossStreak = 0
    }
    maxWinStreak = Math.max(maxWinStreak, winStreak)
    maxLossStreak = Math.max(maxLossStreak, lossStreak)
  }

  const avgWin = mean(winners)
  const avgLoss = mean(losers)

  return {
    count,
    wins: winners.length,
    losses: losers.length,
    breakeven: count - winners.length - losers.length,
    winRate: count ? (winners.length / count) * 100 : null,
    netPnl: sum(pnls),
    grossProfit: sum(winners),
    grossLoss: Math.abs(sum(losers)),
    profitFactor: profitFactorOf(pnls),
    avgWin,
    avgLoss,
    payoff: avgWin !== null && avgLoss !== null ? avgWin / Math.abs(avgLoss) : null,
    expectancy: mean(pnls),
    avgR: mean(rs),
    totalR: sum(rs),
    best: count ? Math.max(...pnls) : null,
    worst: count ? Math.min(...pnls) : null,
    maxDrawdown,
    maxWinStreak,
    maxLossStreak,
  }
}

export function equityCurve(trades: Trade[]): EquityPoint[] {
  let equity = 0
  return closedTrades(trades).map((t) => {
    equity += t.pnl
    return { date: refDate(t), pnl: t.pnl, equity }
  })
}

function toRow(label: string, list: ClosedTrade[]): GroupRow {
  const pnls = list.map((t) => t.pnl)
  return {
    label,
    count: list.length,
    winRate: (pnls.filter((p) => p > 0).length / list.length) * 100,
    netPnl: sum(pnls),
    avgR: mean(rValues(list)),
    profitFactor: profitFactorOf(pnls),
  }
}

// Agrupa los trades cerrados con la clave que tú elijas (estrategia, emoción, símbolo...)
export function groupStats(trades: Trade[], keyFn: (t: Trade) => string): GroupRow[] {
  return groupStatsMulti(trades, (t) => [keyFn(t)])
}

// Igual, pero un trade puede pertenecer a varios grupos (por ejemplo, etiquetas de error)
export function groupStatsMulti(trades: Trade[], keysFn: (t: Trade) => string[]): GroupRow[] {
  const groups = new Map<string, ClosedTrade[]>()
  for (const t of closedTrades(trades)) {
    for (const key of new Set(keysFn(t))) {
      const list = groups.get(key)
      if (list) list.push(t)
      else groups.set(key, [t])
    }
  }
  return [...groups.entries()]
    .map(([label, list]) => toRow(label, list))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}

// Compara trades con todas las reglas cumplidas vs. con alguna omitida
export function complianceStats(trades: Trade[]) {
  const full: ClosedTrade[] = []
  const partial: ClosedTrade[] = []
  let withoutChecklist = 0

  for (const t of closedTrades(trades)) {
    const { done, total } = checklistProgress(t.checklist)
    if (total === 0) withoutChecklist += 1
    else if (done === total) full.push(t)
    else partial.push(t)
  }

  const rows = [
    full.length ? toRow('Todas las reglas', full) : null,
    partial.length ? toRow('Alguna regla omitida', partial) : null,
  ].filter((r): r is GroupRow => r !== null)

  return { rows, withoutChecklist }
}

export function filterTrades(
  trades: Trade[],
  filters: TradeFilters,
  now: Date = new Date(),
): Trade[] {
  const cutoff = filters.days === null ? null : now.getTime() - filters.days * 86_400_000
  return trades.filter((t) => {
    if (filters.symbol && t.symbol !== filters.symbol) return false
    if (cutoff !== null && time(t) < cutoff) return false
    return true
  })
}

export interface ExcursionSummary {
  count: number // trades cerrados con MAE o MFE registrado
  avgMaeWinnersR: number | null // cuánto aguantan en contra tus ganadores
  avgMfeLosersR: number | null // cuánto llegaron a ir a favor tus perdedores
  avgMfeR: number | null
  avgCapture: number | null // % del MFE cobrado, solo en ganadores
}

export function excursionStats(trades: Trade[]): ExcursionSummary {
  const maeWinners: number[] = []
  const mfeLosers: number[] = []
  const mfeAll: number[] = []
  const captures: number[] = []
  let count = 0

  for (const t of closedTrades(trades)) {
    if (t.mae_price === null && t.mfe_price === null) continue
    count += 1

    const e = calculateExcursions({
      direction: t.direction,
      entryPrice: t.entry_price,
      exitPrice: t.exit_price,
      stopLoss: t.stop_loss,
      size: t.size,
      pointValue: t.point_value,
      maePrice: t.mae_price,
      mfePrice: t.mfe_price,
    })

    if (t.pnl > 0 && e.maeR !== null) maeWinners.push(e.maeR)
    if (t.pnl < 0 && e.mfeR !== null) mfeLosers.push(e.mfeR)
    if (e.mfeR !== null) mfeAll.push(e.mfeR)
    if (t.pnl > 0 && e.capture !== null) captures.push(e.capture)
  }

  return {
    count,
    avgMaeWinnersR: mean(maeWinners),
    avgMfeLosersR: mean(mfeLosers),
    avgMfeR: mean(mfeAll),
    avgCapture: mean(captures),
  }
}
