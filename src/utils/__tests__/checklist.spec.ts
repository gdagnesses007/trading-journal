import { describe, it, expect } from 'vitest'
import { checklistProgress } from '../checklist'

describe('checklistProgress', () => {
  it('cuenta las reglas marcadas', () => {
    const items = [
      { text: 'A', checked: true },
      { text: 'B', checked: false },
      { text: 'C', checked: true },
    ]
    expect(checklistProgress(items)).toEqual({ done: 2, total: 3 })
  })

  it('maneja null y listas vacías', () => {
    expect(checklistProgress(null)).toEqual({ done: 0, total: 0 })
    expect(checklistProgress([])).toEqual({ done: 0, total: 0 })
  })
})
