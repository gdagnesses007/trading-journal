import { describe, it, expect } from 'vitest'
import type { Trade } from '@/types/trade'
import {
  complianceStats,
  equityCurve,
  excursionStats,
  filterTrades,
  groupStats,
  groupStatsMulti,
  summarize,
} from '../stats'

let seq = 0
function trade(pnl: number | null, extra: Partial<Trade> = {}): Trade {
  seq += 1
  const closed = pnl !== null
  return {
    id: String(seq),
    user_id: 'u1',
    symbol: 'AAA',
    direction: 'long',
    entry_price: 100,
    exit_price: closed ? 101 : null,
    stop_loss: null,
    take_profit: null,
    size: 1,
    fees: 0,
    pnl,
    r_multiple: null,
    opened_at: '2026-01-01T00:00:00Z',
    closed_at: closed ? '2026-01-02T10:00:00Z' : null,
    setup: null,
    emotion: null,
    notes: null,
    screenshot_url: null,
    account_balance: null,
    risk_amount: null,
    risk_percent: null,
    planned_rr: null,
    point_value: 1,
    strategy_id: null,
    checklist: null,
    created_at: '2026-01-01T00:00:00Z',
    mae_price: null,
    mfe_price: null,
    exit_reason: null,
    followed_plan: null,
    mistakes: null,
    setup_quality: null,
    timeframe: null,
    review: null,
    ...extra,
  }
}

const day = (n: number) => `2026-01-${String(n).padStart(2, '0')}T10:00:00Z`

// PnL: +100, -50, -30, +200, -20 (en ese orden)
const sample = () => [
  trade(100, { closed_at: day(1), r_multiple: 2 }),
  trade(-50, { closed_at: day(2), r_multiple: -1 }),
  trade(-30, { closed_at: day(3), r_multiple: -0.6 }),
  trade(200, { closed_at: day(4), r_multiple: 4 }),
  trade(-20, { closed_at: day(5), r_multiple: -0.4 }),
]

describe('summarize', () => {
  it('calcula las métricas principales', () => {
    const s = summarize(sample())
    expect(s.count).toBe(5)
    expect(s.wins).toBe(2)
    expect(s.losses).toBe(3)
    expect(s.winRate).toBe(40)
    expect(s.netPnl).toBe(200)
    expect(s.profitFactor).toBe(3)
    expect(s.avgWin).toBe(150)
    expect(s.avgLoss).toBeCloseTo(-33.33, 2)
    expect(s.payoff).toBeCloseTo(4.5, 5)
    expect(s.expectancy).toBe(40)
    expect(s.avgR).toBeCloseTo(0.8, 5)
    expect(s.totalR).toBeCloseTo(4, 5)
    expect(s.best).toBe(200)
    expect(s.worst).toBe(-50)
    expect(s.maxDrawdown).toBe(80)
    expect(s.maxWinStreak).toBe(1)
    expect(s.maxLossStreak).toBe(2)
  })

  it('ordena por fecha de cierre aunque lleguen desordenados', () => {
    const s = summarize([...sample()].reverse())
    expect(s.maxDrawdown).toBe(80)
    expect(s.maxLossStreak).toBe(2)
  })

  it('ignora los trades abiertos', () => {
    expect(summarize([...sample(), trade(null)]).count).toBe(5)
  })

  it('devuelve vacío sin trades', () => {
    const s = summarize([])
    expect(s.count).toBe(0)
    expect(s.winRate).toBeNull()
    expect(s.profitFactor).toBeNull()
    expect(s.netPnl).toBe(0)
    expect(s.maxDrawdown).toBe(0)
  })

  it('profit factor infinito si no hay pérdidas', () => {
    const s = summarize([trade(10), trade(20)])
    expect(s.profitFactor).toBe(Infinity)
    expect(s.avgLoss).toBeNull()
    expect(s.payoff).toBeNull()
  })
})

describe('equityCurve', () => {
  it('acumula el PnL en orden cronológico', () => {
    expect(equityCurve(sample()).map((p) => p.equity)).toEqual([100, 50, 20, 220, 200])
  })
})

describe('groupStats', () => {
  it('agrupa y ordena por cantidad de trades', () => {
    const rows = groupStats(
      [
        trade(100, { setup: 'A', r_multiple: 2 }),
        trade(-50, { setup: 'A', r_multiple: -1 }),
        trade(30, { setup: 'B', r_multiple: 1 }),
        trade(-10),
      ],
      (t) => t.setup ?? 'Sin estrategia',
    )
    expect(rows.map((r) => r.label)).toEqual(['A', 'B', 'Sin estrategia'])
    expect(rows[0]).toMatchObject({ count: 2, winRate: 50, netPnl: 50, avgR: 0.5 })
    expect(rows[1]).toMatchObject({ count: 1, winRate: 100, netPnl: 30 })
    expect(rows[2]?.avgR).toBeNull()
  })
})

describe('complianceStats', () => {
  it('separa trades con todas las reglas de los que omitieron alguna', () => {
    const all = [
      { text: 'a', checked: true },
      { text: 'b', checked: true },
    ]
    const some = [
      { text: 'a', checked: true },
      { text: 'b', checked: false },
    ]
    const res = complianceStats([
      trade(100, { checklist: all }),
      trade(-50, { checklist: some }),
      trade(10),
    ])
    expect(res.withoutChecklist).toBe(1)
    expect(res.rows.map((r) => r.label)).toEqual(['Todas las reglas', 'Alguna regla omitida'])
    expect(res.rows[0]?.netPnl).toBe(100)
    expect(res.rows[1]?.netPnl).toBe(-50)
  })
})

describe('filterTrades', () => {
  it('filtra por periodo y por símbolo', () => {
    const now = new Date('2026-03-31T12:00:00Z')
    const a = trade(10, { symbol: 'AAA', closed_at: '2026-03-28T12:00:00Z' })
    const b = trade(10, { symbol: 'BBB', closed_at: '2026-03-01T12:00:00Z' })

    expect(filterTrades([a, b], { days: 7, symbol: null }, now)).toEqual([a])
    expect(filterTrades([a, b], { days: null, symbol: null }, now)).toHaveLength(2)
    expect(filterTrades([a, b], { days: null, symbol: 'BBB' }, now)).toEqual([b])
  })
})

describe('groupStatsMulti', () => {
  it('un trade cuenta en cada una de sus etiquetas', () => {
    const rows = groupStatsMulti(
      [trade(100, { mistakes: ['A', 'B'] }), trade(-50, { mistakes: ['A'] }), trade(10)],
      (t) => t.mistakes ?? [],
    )
    expect(rows.map((r) => r.label)).toEqual(['A', 'B'])
    expect(rows[0]).toMatchObject({ count: 2, netPnl: 50 })
    expect(rows[1]).toMatchObject({ count: 1, netPnl: 100 })
  })
})

describe('excursionStats', () => {
  it('resume MAE de ganadores, MFE de perdedores y captura', () => {
    const base = { stop_loss: 95, size: 10 }
    const s = excursionStats([
      trade(60, { ...base, exit_price: 106, mae_price: 97, mfe_price: 110 }),
      trade(-50, { ...base, exit_price: 95, mae_price: 95, mfe_price: 102 }),
      trade(10), // sin MAE/MFE: no cuenta
    ])
    expect(s.count).toBe(2)
    expect(s.avgMaeWinnersR).toBeCloseTo(0.6, 5)
    expect(s.avgMfeLosersR).toBeCloseTo(0.4, 5)
    expect(s.avgMfeR).toBeCloseTo(1.2, 5)
    expect(s.avgCapture).toBe(60)
  })
})
