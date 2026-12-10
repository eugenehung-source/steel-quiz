import { test, expect } from 'vitest'
import { UNITS } from '../data/units.js'
import { validateBank } from '../src/bank-check.js'
import intro from '../data/q-intro.js'
import coke from '../data/q-coke.js'
import sinter from '../data/q-sinter.js'
import bf from '../data/q-bf.js'

const byUnit = { intro, coke, sinter, bf }
const all = Object.values(byUnit).flat()

test('batch 1 題庫通過 validateBank', () => {
  expect(validateBank(all, UNITS)).toEqual([])
})

test.each(Object.keys(byUnit))('單元 %s 至少一題且 unit 欄位一致', (slug) => {
  expect(byUnit[slug].length).toBeGreaterThan(0)
  for (const q of byUnit[slug]) expect(q.unit).toBe(slug)
})

test('answer 遞增無重複，multi 與答案數一致', () => {
  for (const q of all) {
    const sorted = [...new Set(q.answer)].sort((a, b) => a - b)
    expect(q.answer, q.id).toEqual(sorted)
    expect(q.multi, q.id).toBe(q.answer.length > 1)
  }
})
