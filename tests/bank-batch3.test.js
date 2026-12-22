import { test, expect } from 'vitest'
import { UNITS } from '../data/units.js'
import { validateBank } from '../src/bank-check.js'
import micro from '../data/q-micro.js'
import carbon from '../data/q-carbon.js'
import stainless from '../data/q-stainless.js'
import alloy from '../data/q-alloy.js'

const byUnit = { micro, carbon, stainless, alloy }
const all = Object.values(byUnit).flat()

test('batch 3 題庫通過 validateBank', () => {
  expect(validateBank(all, UNITS)).toEqual([])
})

test.each(Object.entries(byUnit))('單元 %s 至少一題且 unit 欄位正確', (slug, qs) => {
  expect(qs.length).toBeGreaterThan(0)
  for (const q of qs) expect(q.unit).toBe(slug)
})

test('answer 已排序、不重複，且 multi 與答案數一致', () => {
  for (const q of all) {
    const sorted = [...new Set(q.answer)].sort((a, b) => a - b)
    expect(q.answer, q.id).toEqual(sorted)
    expect(q.multi, q.id).toBe(q.answer.length > 1)
  }
})

test('id 依出現順序連號', () => {
  for (const [slug, qs] of Object.entries(byUnit)) {
    qs.forEach((q, i) => expect(q.id).toBe(`${slug}-${String(i + 1).padStart(2, '0')}`))
  }
})

test('sources 的 marked 索引在選項範圍內；disputed 題詳解含考古卷提醒', () => {
  for (const q of all) {
    for (const s of q.sources) {
      expect([99, 100, 101, 103, 104, 109, 111], q.id).toContain(s.year)
      for (const i of s.marked) expect(i < q.options.length, q.id).toBe(true)
    }
    if (q.disputed) expect(q.explanation, q.id).toMatch(/考古卷曾標.*考場上請留意/)
    if (!q.disputed) expect(q.sources.every((s) => s.marked.join() === q.answer.join()), q.id).toBe(true)
  }
})
