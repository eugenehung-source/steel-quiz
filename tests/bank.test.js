import { test, expect } from 'vitest'
import { BANK } from '../data/bank.js'
import { UNITS } from '../data/units.js'
import { validateBank } from '../src/bank-check.js'

test('整個題庫通過 validateBank', () => {
  expect(validateBank(BANK, UNITS)).toEqual([])
})

test.each(UNITS.map((u) => u.slug))('單元 %s 至少有一題', (slug) => {
  expect(BANK.filter((q) => q.unit === slug).length).toBeGreaterThan(0)
})

test('17 個單元都有題目', () => {
  expect(UNITS).toHaveLength(17)
  expect(new Set(BANK.map((q) => q.unit)).size).toBe(17)
})

test('題目 id 不重複', () => {
  const ids = BANK.map((q) => q.id)
  expect(new Set(ids).size).toBe(ids.length)
})

test('每個爭議題都有非空的 disputeNote', () => {
  const disputed = BANK.filter((q) => q.disputed)
  expect(disputed.length).toBeGreaterThan(0)
  for (const q of disputed) {
    expect(typeof q.disputeNote, q.id).toBe('string')
    expect(q.disputeNote.trim().length, q.id).toBeGreaterThan(0)
  }
})

test('disputeNote 以純文字顯示，不含 HTML 標籤', () => {
  for (const q of BANK.filter((x) => x.disputeNote)) expect(q.disputeNote, q.id).not.toMatch(/<[a-z/]/i)
})
