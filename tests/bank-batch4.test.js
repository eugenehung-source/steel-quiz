import { describe, it, expect } from 'vitest'
import { UNITS } from '../data/units.js'
import { validateBank } from '../src/bank-check.js'
import forming from '../data/q-forming.js'
import corrosion from '../data/q-corrosion.js'
import heat from '../data/q-heat.js'
import energy from '../data/q-energy.js'
import auto from '../data/q-auto.js'

const byUnit = { forming, corrosion, heat, energy, auto }
const all = Object.values(byUnit).flat()

describe('question bank batch 4', () => {
  it('passes validateBank', () => {
    expect(validateBank(all, UNITS)).toEqual([])
  })

  it.each(Object.entries(byUnit))('unit %s has at least one question, all in that unit', (slug, qs) => {
    expect(qs.length).toBeGreaterThan(0)
    for (const q of qs) expect(q.unit).toBe(slug)
  })

  it('every answer is sorted ascending, unique, and multi matches answer length', () => {
    for (const q of all) {
      const sorted = [...new Set(q.answer)].sort((a, b) => a - b)
      expect(q.answer, q.id).toEqual(sorted)
      expect(q.multi, q.id).toBe(q.answer.length > 1)
    }
  })
})
