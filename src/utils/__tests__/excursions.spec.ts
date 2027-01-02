import { describe, it, expect } from 'vitest'
import { calculateExcursions } from '../excursions'

describe('calculateExcursions', () => {
  it('long: distancia, R, dinero y captura', () => {
    const r = calculateExcursions({
      direction: 'long',
      entryPrice: 100,
      stopLoss: 95,
      size: 10,
      maePrice: 97,
      mfePrice: 110,
      exitPrice: 106,
    })
    expect(r.maeDistance).toBe(3)
    expect(r.mfeDistance).toBe(10)
    expect(r.maeR).toBe(0.6)
    expect(r.mfeR).toBe(2)
    expect(r.maeAmount).toBe(30)
    expect(r.mfeAmount).toBe(100)
    expect(r.capture).toBe(60)
    expect(r.warnings).toHaveLength(0)
  })

  it('short: invierte la dirección', () => {
    const r = calculateExcursions({
      direction: 'short',
      entryPrice: 100,
      stopLoss: 105,
      size: 10,
      maePrice: 103,
      mfePrice: 90,
      exitPrice: 94,
    })
    expect(r.maeDistance).toBe(3)
    expect(r.mfeDistance).toBe(10)
    expect(r.capture).toBe(60)
  })

  it('avisa si el MAE queda del lado equivocado', () => {
    const r = calculateExcursions({ direction: 'long', entryPrice: 100, maePrice: 101 })
    expect(r.warnings).toHaveLength(1)
    expect(r.maeDistance).toBe(0)
  })

  it('sin SL, tamaño o salida no inventa R, dinero ni captura', () => {
    const r = calculateExcursions({
      direction: 'long',
      entryPrice: 100,
      maePrice: 97,
      mfePrice: 110,
    })
    expect(r.maeDistance).toBe(3)
    expect(r.maeR).toBeNull()
    expect(r.maeAmount).toBeNull()
    expect(r.capture).toBeNull()
  })

  it('avisa si la salida es peor que el MAE o mejor que el MFE', () => {
    const worse = calculateExcursions({
      direction: 'long',
      entryPrice: 100,
      maePrice: 98,
      mfePrice: 103,
      exitPrice: 97,
    })
    const better = calculateExcursions({
      direction: 'long',
      entryPrice: 100,
      maePrice: 98,
      mfePrice: 103,
      exitPrice: 104,
    })
    expect(worse.warnings).toHaveLength(1)
    expect(better.warnings).toHaveLength(1)
  })

  it('la captura es negativa si el trade termina en pérdida', () => {
    const r = calculateExcursions({
      direction: 'long',
      entryPrice: 100,
      mfePrice: 104,
      exitPrice: 98,
    })
    expect(r.capture).toBe(-50)
  })
})
