import type { ExitReason } from '@/types/trade'

export const EXIT_REASONS: { value: ExitReason; label: string }[] = [
  { value: 'tp', label: 'Take profit' },
  { value: 'sl', label: 'Stop loss' },
  { value: 'breakeven', label: 'Break-even' },
  { value: 'manual', label: 'Manual' },
  { value: 'time', label: 'Por tiempo' },
  { value: 'other', label: 'Otro' },
]

export const EXIT_LABELS = Object.fromEntries(
  EXIT_REASONS.map((r) => [r.value, r.label]),
) as Record<ExitReason, string>

export const MISTAKES = [
  'Entrada tarde',
  'Entrada anticipada',
  'Moví el SL',
  'Salí antes de tiempo',
  'Aguanté de más',
  'Sobreoperé',
  'Tamaño excesivo',
  'Sin stop loss',
  'Ignoré una regla',
  'Promedié a la baja',
]

export const TIMEFRAMES = ['1m', '5m', '15m', '30m', '1h', '4h', '1D', '1W']
