import { describe, test, expect } from 'vitest'
import { progressSummary, dailySuggestion, localDateString } from '../src/progress.js'
import { makeQ } from './fixtures.js'

const st = (o = {}) => ({
  attempts: 0, correct: 0, streak: 0, mastered: false, everWrong: false, lastAt: null, ...o,
})
const UNITS = [
  { slug: 'coke', name: '焦炭' },
  { slug: 'sinter', name: '燒結' },
  { slug: 'empty', name: '空單元' },
]

describe('progressSummary', () => {
  test('總熟練數與各單元熟練數', () => {
    const bank = [
      makeQ({ id: 'coke-01', unit: 'coke' }),
      makeQ({ id: 'coke-02', unit: 'coke' }),
      makeQ({ id: 'sinter-01', unit: 'sinter' }),
    ]
    const states = new Map([
      ['coke-01', st({ attempts: 3, correct: 3, streak: 3, mastered: true })],
      ['sinter-01', st({ attempts: 3, correct: 3, streak: 3, mastered: true })],
    ])
    const s = progressSummary(bank, states, UNITS)
    expect(s.total).toBe(3)
    expect(s.mastered).toBe(2)
    expect(s.units.map((u) => [u.slug, u.name, u.total, u.mastered])).toEqual([
      ['coke', '焦炭', 2, 1],
      ['sinter', '燒結', 1, 1],
    ])
  })

  test('正確率 = 答對次數 / 作答次數，沒作答為 null', () => {
    const bank = [
      makeQ({ id: 'coke-01', unit: 'coke' }),
      makeQ({ id: 'coke-02', unit: 'coke' }),
      makeQ({ id: 'sinter-01', unit: 'sinter' }),
    ]
    const states = new Map([
      ['coke-01', st({ attempts: 3, correct: 1 })],
      ['coke-02', st({ attempts: 1, correct: 1 })],
    ])
    const [coke, sinter] = progressSummary(bank, states, UNITS).units
    expect([coke.attempts, coke.correct, coke.accuracy]).toEqual([4, 2, 0.5])
    expect([sinter.attempts, sinter.correct, sinter.accuracy]).toEqual([0, 0, null])
  })

  test('錯題清單只含曾答錯且未熟練的題', () => {
    const bank = ['a', 'b', 'c', 'd'].map((id) => makeQ({ id, unit: 'coke' }))
    const states = new Map([
      ['d', st({ attempts: 2, correct: 1, everWrong: true })],
      ['b', st({ attempts: 4, correct: 3, streak: 3, mastered: true, everWrong: true })],
      ['c', st({ attempts: 1, correct: 1, streak: 1 })],
      ['a', st({ attempts: 1, everWrong: true })],
    ])
    expect(progressSummary(bank, states, UNITS).wrongList).toEqual(['a', 'd'])
  })

  test('忽略題庫外的 qid', () => {
    const bank = [makeQ({ id: 'coke-01', unit: 'coke' })]
    const states = new Map([
      ['coke-01', st({ attempts: 1, correct: 1 })],
      ['gone-99', st({ attempts: 5, correct: 5, streak: 5, mastered: true, everWrong: true })],
      ['gone-98', st({ attempts: 2, correct: 0, everWrong: true })],
    ])
    const s = progressSummary(bank, states, UNITS)
    expect(s.total).toBe(1)
    expect(s.mastered).toBe(0)
    expect(s.wrongList).toEqual([])
    expect(s.units).toHaveLength(1)
    expect([s.units[0].attempts, s.units[0].correct]).toEqual([1, 1])
  })
})

describe('dailySuggestion', () => {
  const bank150 = Array.from({ length: 150 }, (_, i) => makeQ({ id: `coke-${i}`, unit: 'coke' }))

  test('2026-12-10 時距 12-23 為 13 天；150 題全沒做 → remaining 450、suggested 35', () => {
    expect(
      dailySuggestion({ bank: bank150, states: new Map(), today: '2026-12-10', examDate: '2026-12-23' }),
    ).toEqual({ daysLeft: 13, remaining: 450, suggested: 35 })
  })

  test('考試當天與之後回傳 null', () => {
    const args = { bank: bank150, states: new Map(), examDate: '2026-12-23' }
    expect(dailySuggestion({ ...args, today: '2026-12-23' })).toBeNull()
    expect(dailySuggestion({ ...args, today: '2026-12-24' })).toBeNull()
  })
})

describe('localDateString', () => {
  test('localDateString 用本地日期', () => {
    expect(localDateString(new Date(2026, 11, 10, 1, 0))).toBe('2026-12-10')
  })
})
