import type { Direction } from '@/types/trade'

export interface TradeInput {
  direction: Direction
  entryPrice: number
  exitPrice?: number | null
  stopLoss?: number | null
  takeProfit?: number | null
  size?: number | null
  fees?: number | null
  pointValue?: number | null
  accountBalance?: number | null
  riskAmount?: number | null
  riskPercent?: number | null
  plannedRR?: number | null
}

export interface TradeCalc {
  size: number | null
  stopLoss: number | null
  takeProfit: number | null
  riskAmount: number | null
  riskPercent: number | null
  rewardAmount: number | null
  plannedRR: number | null
  pnl: number | null
  rMultiple: number | null
  errors: string[] // impiden guardar
  warnings: string[] // solo avisan
}

const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)
const isPos = (n: unknown): n is number => isNum(n) && n > 0
const round = (n: number | null, decimals: number): number | null =>
  n === null ? null : Number(n.toFixed(decimals))

export function calculateTrade(input: TradeInput): TradeCalc {
  const errors: string[] = []
  const warnings: string[] = []

  const dir = input.direction === 'long' ? 1 : -1
  const entry = input.entryPrice
  const pointValue = isPos(input.pointValue) ? input.pointValue : 1
  const fees = isNum(input.fees) ? input.fees : 0
  const balance = isPos(input.accountBalance) ? input.accountBalance : null

  let size: number | null = isPos(input.size) ? input.size : null
  let stopLoss: number | null = isNum(input.stopLoss) ? input.stopLoss : null
  let takeProfit: number | null = isNum(input.takeProfit) ? input.takeProfit : null
  let slDistance: number | null = null

  // 1) Riesgo en dinero, si el usuario lo dio ($ directo o % del capital)
  let riskAmount: number | null = null
  if (isPos(input.riskAmount)) {
    riskAmount = input.riskAmount
  } else if (isPos(input.riskPercent) && balance !== null) {
    riskAmount = (balance * input.riskPercent) / 100
  }

  // 2) Distancia al stop loss
  if (stopLoss !== null) {
    slDistance = Math.abs(entry - stopLoss)
    if ((entry - stopLoss) * dir <= 0) {
      errors.push(
        'El stop loss debe quedar por debajo de la entrada en un long y por encima en un short.',
      )
      slDistance = null
    }
  } else if (riskAmount !== null && size !== null) {
    slDistance = riskAmount / (size * pointValue)
    stopLoss = entry - dir * slDistance
  }

  // 3) Tamaño de la posición
  if (size === null && riskAmount !== null && slDistance !== null) {
    size = riskAmount / (slDistance * pointValue)
  }

  // 4) Riesgo real = tamaño × distancia al SL (manda sobre lo ingresado)
  if (size !== null && slDistance !== null) {
    const actualRisk = size * slDistance * pointValue
    if (riskAmount !== null && Math.abs(actualRisk - riskAmount) / riskAmount > 0.01) {
      warnings.push(
        'El riesgo ingresado no coincide con tamaño × distancia al SL. Se usa el riesgo real.',
      )
    }
    riskAmount = actualRisk
  }

  // 5) Take profit y RR planeado
  let plannedRR: number | null = null
  if (takeProfit !== null) {
    if ((takeProfit - entry) * dir <= 0) {
      errors.push(
        'El take profit debe quedar por encima de la entrada en un long y por debajo en un short.',
      )
    } else if (slDistance !== null) {
      plannedRR = Math.abs(takeProfit - entry) / slDistance
    }
  } else if (isPos(input.plannedRR) && slDistance !== null) {
    takeProfit = entry + dir * input.plannedRR * slDistance
    plannedRR = input.plannedRR
  }

  const rewardAmount = riskAmount !== null && plannedRR !== null ? riskAmount * plannedRR : null

  // 6) Resultado (solo si el trade ya cerró)
  let pnl: number | null = null
  let rMultiple: number | null = null
  if (isNum(input.exitPrice) && size !== null) {
    pnl = dir * (input.exitPrice - entry) * size * pointValue - fees
    if (riskAmount !== null) rMultiple = pnl / riskAmount
  }

  // 7) Riesgo en %
  let riskPercent: number | null = null
  if (riskAmount !== null && balance !== null) {
    riskPercent = (riskAmount / balance) * 100
  } else if (isPos(input.riskPercent)) {
    riskPercent = input.riskPercent
  }

  return {
    size: round(size, 8),
    stopLoss: round(stopLoss, 8),
    takeProfit: round(takeProfit, 8),
    riskAmount: round(riskAmount, 4),
    riskPercent: round(riskPercent, 2),
    rewardAmount: round(rewardAmount, 4),
    plannedRR: round(plannedRR, 2),
    pnl: round(pnl, 4),
    rMultiple: round(rMultiple, 2),
    errors,
    warnings,
  }
}
