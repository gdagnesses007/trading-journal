// Acepta "1,5" y "1.5". Devuelve null si está vacío o no es un número.
export function parseNum(value: string): number | null {
  const cleaned = value.trim().replace(',', '.')
  if (cleaned === '') return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : null
}

// ISO de la base de datos -> valor para <input type="datetime-local"> (hora local)
export function toLocalInput(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

// Valor de <input type="datetime-local"> -> ISO para guardar
export function fromLocalInput(value: string): string | null {
  if (!value) return null
  return new Date(value).toISOString()
}

export function fmt(n: number | null | undefined, maxDecimals = 2): string {
  if (n === null || n === undefined) return '—'
  return n.toLocaleString(undefined, { maximumFractionDigits: maxDecimals })
}

export function fmtDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
}

export function fmtPF(n: number | null): string {
  if (n === null) return '—'
  return n === Infinity ? '∞' : fmt(n)
}

export function toneClass(n: number | null | undefined): string {
  if (n === null || n === undefined || n === 0) return 'text-white'
  return n > 0 ? 'text-emerald-400' : 'text-red-400'
}
