import { test, expect } from 'vitest'
import { UNITS } from '../data/units.js'
import { validateBank } from '../src/bank-check.js'
import steel from '../data/q-steel.js'
import cc from '../data/q-cc.js'
import rolling from '../data/q-rolling.js'
import rollmet from '../data/q-rollmet.js'

const byUnit = { steel, cc, rolling, rollmet }
const all = [...steel, ...cc, ...rolling, ...rollmet]

test('batch 2 題庫通過 validateBank', () => {
  expect(validateBank(all, UNITS)).toEqual([])
})

test('每個單元至少一題，且題目 unit 與檔案相符', () => {
  for (const [slug, qs] of Object.entries(byUnit)) {
    expect(qs.length).toBeGreaterThanOrEqual(1)
    for (const q of qs) expect(q.unit).toBe(slug)
  }
})

test('answer 遞增排序、不重複，且 multi 與答案數一致', () => {
  for (const q of all) {
    const sorted = [...new Set(q.answer)].sort((a, b) => a - b)
    expect(q.answer, q.id).toEqual(sorted)
    expect(q.multi, q.id).toBe(q.answer.length > 1)
  }
})
