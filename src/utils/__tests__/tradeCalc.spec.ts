import { describe, it, expect } from 'vitest'
import { calculateTrade } from '../tradeCalc'

describe('calculateTrade', () => {
  it('long completo: riesgo, RR, PnL y R', () => {
    const r = calculateTrade({
      direction: 'long',
      entryPrice: 100,
      stopLoss: 95,
      takeProfit: 110,
      size: 10,
      exitPrice: 110,
    })
    expect(r.riskAmount).toBe(50)
    expect(r.plannedRR).toBe(2)
    expect(r.rewardAmount).toBe(100)
    expect(r.pnl).toBe(100)
    expect(r.rMultiple).toBe(2)
  })

  it('las comisiones restan al PnL y a la R', () => {
    const r = calculateTrade({
      direction: 'long',
      entryPrice: 100,
      stopLoss: 95,
      size: 10,
      exitPrice: 110,
      fees: 2,
    })
    expect(r.pnl).toBe(98)
    expect(r.rMultiple).toBe(1.96)
  })

  it('short ganador', () => {
    const r = calculateTrade({
      direction: 'short',
      entryPrice: 100,
      stopLoss: 105,
      size: 10,
      exitPrice: 90,
    })
    expect(r.riskAmount).toBe(50)
    expect(r.pnl).toBe(100)
    expect(r.rMultiple).toBe(2)
  })

  it('riesgo en % + SL + RR calcula tamaño y TP', () => {
    const r = calculateTrade({
      direction: 'long',
      entryPrice: 100,
      stopLoss: 98,
      accountBalance: 10000,
      riskPercent: 1,
      plannedRR: 3,
    })
    expect(r.riskAmount).toBe(100)
    expect(r.size).toBe(50)
    expect(r.takeProfit).toBe(106)
    expect(r.rewardAmount).toBe(300)
  })

  it('riesgo + tamaño calcula el SL (long y short)', () => {
    const long = calculateTrade({ direction: 'long', entryPrice: 100, riskAmount: 50, size: 10 })
    const short = calculateTrade({ direction: 'short', entryPrice: 100, riskAmount: 50, size: 10 })
    expect(long.stopLoss).toBe(95)
    expect(short.stopLoss).toBe(105)
  })

  it('usa el valor por punto (futuros)', () => {
    const r = calculateTrade({
      direction: 'long',
      entryPrice: 5000,
      stopLoss: 4990,
      size: 2,
      pointValue: 50,
      exitPrice: 5020,
    })
    expect(r.riskAmount).toBe(1000)
    expect(r.pnl).toBe(2000)
    expect(r.rMultiple).toBe(2)
  })

  it('SL del lado equivocado da error', () => {
    const r = calculateTrade({ direction: 'long', entryPrice: 100, stopLoss: 105, size: 10 })
    expect(r.errors).toHaveLength(1)
  })

  it('avisa si el riesgo ingresado no coincide con el real', () => {
    const r = calculateTrade({
      direction: 'long',
      entryPrice: 100,
      stopLoss: 95,
      size: 10,
      riskAmount: 100,
    })
    expect(r.warnings).toHaveLength(1)
    expect(r.riskAmount).toBe(50)
  })

  it('un trade abierto no tiene PnL', () => {
    const r = calculateTrade({ direction: 'long', entryPrice: 100, stopLoss: 95, size: 10 })
    expect(r.pnl).toBeNull()
    expect(r.rMultiple).toBeNull()
  })
})
