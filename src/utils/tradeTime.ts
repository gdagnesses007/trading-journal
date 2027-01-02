export const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

// Sesiones aproximadas según la hora UTC de apertura
export function sessionOf(iso: string): string {
  const hour = new Date(iso).getUTCHours()
  if (hour < 8) return 'Asia'
  if (hour < 13) return 'Londres'
  if (hour < 21) return 'Nueva York'
  return 'Fuera de sesión'
}

// Día de la semana en tu hora local
export function weekdayOf(iso: string): string {
  return WEEKDAYS[new Date(iso).getDay()] ?? '—'
}

export function durationMinutes(openedAt: string, closedAt: string | null): number | null {
  if (!closedAt) return null
  const ms = new Date(closedAt).getTime() - new Date(openedAt).getTime()
  return ms >= 0 ? Math.round(ms / 60000) : null
}

export function formatDuration(minutes: number | null): string {
  if (minutes === null) return '—'
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours < 24) return mins ? `${hours}h ${mins}m` : `${hours}h`
  const days = Math.floor(hours / 24)
  const restHours = hours % 24
  return restHours ? `${days}d ${restHours}h` : `${days}d`
}
