import type { Direction } from '@/types/trade'

export interface ExcursionInput {
  direction: Direction
  entryPrice: number
  exitPrice?: number | null
  stopLoss?: number | null
  size?: number | null
  pointValue?: number | null
  maePrice?: number | null // peor precio tocado mientras el trade estuvo abierto
  mfePrice?: number | null // mejor precio tocado
}

export interface Excursions {
  maeDistance: number | null
  mfeDistance: number | null
  maeR: number | null
  mfeR: number | null
  maeAmount: number | null
  mfeAmount: number | null
  capture: number | null // % del recorrido favorable que se cobró
  warnings: string[]
}

const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)
const round = (n: number | null, decimals: number): number | null =>
  n === null ? null : Number(n.toFixed(decimals))

export function calculateExcursions(input: ExcursionInput): Excursions {
  const warnings: string[] = []
  const dir = input.direction === 'long' ? 1 : -1
  const entry = input.entryPrice
  const { maePrice, mfePrice, exitPrice } = input

  const pointValue = isNum(input.pointValue) && input.pointValue > 0 ? input.pointValue : 1
  const size = isNum(input.size) && input.size > 0 ? input.size : null
  const slDistance =
    isNum(input.stopLoss) && (entry - input.stopLoss) * dir > 0
      ? Math.abs(entry - input.stopLoss)
      : null

  let maeDistance: number | null = null
  let mfeDistance: number | null = null

  if (isNum(maePrice)) {
    const d = dir * (entry - maePrice)
    if (d < 0) {
      warnings.push(
        'El MAE (peor precio) debe quedar en contra de la entrada: debajo en un long, encima en un short.',
      )
    }
    maeDistance = Math.max(0, d)
  }

  if (isNum(mfePrice)) {
    const d = dir * (mfePrice - entry)
    if (d < 0) {
      warnings.push(
        'El MFE (mejor precio) debe quedar a favor de la entrada: encima en un long, debajo en un short.',
      )
    }
    mfeDistance = Math.max(0, d)
  }

  if (isNum(exitPrice)) {
    if (isNum(maePrice) && dir * (exitPrice - maePrice) < 0) {
      warnings.push('La salida quedó peor que el MAE. Revisa los precios.')
    }
    if (isNum(mfePrice) && dir * (mfePrice - exitPrice) < 0) {
      warnings.push('La salida quedó mejor que el MFE. Revisa los precios.')
    }
  }

  const toR = (d: number | null) => (d !== null && slDistance !== null ? d / slDistance : null)
  const toAmount = (d: number | null) =>
    d !== null && size !== null ? d * size * pointValue : null

  let capture: number | null = null
  if (mfeDistance !== null && mfeDistance > 0 && isNum(exitPrice)) {
    capture = ((dir * (exitPrice - entry)) / mfeDistance) * 100
  }

  return {
    maeDistance: round(maeDistance, 8),
    mfeDistance: round(mfeDistance, 8),
    maeR: round(toR(maeDistance), 2),
    mfeR: round(toR(mfeDistance), 2),
    maeAmount: round(toAmount(maeDistance), 4),
    mfeAmount: round(toAmount(mfeDistance), 4),
    capture: round(capture, 1),
    warnings,
  }
}
