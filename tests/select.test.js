import { describe, test, expect } from 'vitest'
import { pickRound, remainingQids } from '../src/select.js'
import { makeQ, seededRng } from './fixtures.js'

const st = (o) => ({ attempts: 3, correct: 1, streak: 0, mastered: false, everWrong: false, lastAt: '2026-01-01', ...o })
const mk = (n, unit = 'coke', prefix = unit) =>
  Array.from({ length: n }, (_, i) => makeQ({ id: `${prefix}-${String(i + 1).padStart(2, '0')}`, unit }))

describe('pickRound', () => {
  test('題數不超過池大小，"all" 出完整個池', () => {
    const bank = mk(5)
    const base = { bank, states: new Map(), mode: 'random', units: [], rng: seededRng(1) }
    expect(pickRound({ ...base, size: 10 })).toHaveLength(5)
    expect(pickRound({ ...base, size: 'all' }).sort()).toEqual(bank.map((q) => q.id).sort())
    expect(pickRound({ ...base, size: 10 }).length).toBeLessThanOrEqual(5)
  })

  test('沒有錯題時「只刷錯題」回傳空陣列', () => {
    const bank = mk(5)
    const states = new Map([['coke-01', { attempts: 1, correct: 1, streak: 1, mastered: false, everWrong: false, lastAt: '2026-01-01' }]])
    expect(pickRound({ bank, states, mode: 'wrong', units: [], size: 10, rng: seededRng(1) })).toEqual([])
  })

  test('指定單元只出該單元題目', () => {
    const bank = [...mk(4, 'coke'), ...mk(4, 'sinter'), ...mk(4, 'hotmetal')]
    const ids = pickRound({ bank, states: new Map(), mode: 'unit', units: ['coke', 'sinter'], size: 'all', rng: seededRng(2) })
    expect(ids).toHaveLength(8)
    expect(ids.every((id) => id.startsWith('coke-') || id.startsWith('sinter-'))).toBe(true)
  })

  test('只刷錯題只出 everWrong 且未熟練的題', () => {
    const bank = mk(6)
    const st = (o) => ({ attempts: 3, correct: 1, streak: 0, mastered: false, everWrong: false, lastAt: '2026-01-01', ...o })
    const states = new Map([
      ['coke-01', st({ everWrong: true })],
      ['coke-02', st({ everWrong: true, mastered: true, streak: 3 })],
      ['coke-03', st({})],
      ['coke-04', st({ everWrong: true })],
    ])
    const ids = pickRound({ bank, states, mode: 'wrong', units: [], size: 'all', rng: seededRng(3) })
    expect(ids.sort()).toEqual(['coke-01', 'coke-04'])
  })

  test('未熟練題最多佔一半', () => {
    const learning = mk(15, 'coke', 'l')
    const unseen = mk(30, 'coke', 'u')
    const states = new Map(learning.map((q) => [q.id, st({})]))
    const ids = pickRound({ bank: [...learning, ...unseen], states, mode: 'random', units: [], size: 20, rng: seededRng(4) })
    expect(ids).toHaveLength(20)
    expect(ids.filter((id) => id.startsWith('l-'))).toHaveLength(10)
    expect(ids.filter((id) => id.startsWith('u-'))).toHaveLength(10)
  })

  test('未熟練不足一半時由未做過補滿', () => {
    const learning = mk(3, 'coke', 'l')
    const unseen = mk(30, 'coke', 'u')
    const states = new Map(learning.map((q) => [q.id, st({})]))
    const ids = pickRound({ bank: [...learning, ...unseen], states, mode: 'random', units: [], size: 20, rng: seededRng(5) })
    expect(ids).toHaveLength(20)
    expect(ids.filter((id) => id.startsWith('l-'))).toHaveLength(3)
    expect(ids.filter((id) => id.startsWith('u-'))).toHaveLength(17)
  })

  test('未做過不足時由剩餘未熟練補滿', () => {
    const learning = mk(15, 'coke', 'l')
    const unseen = mk(2, 'coke', 'u')
    const states = new Map(learning.map((q) => [q.id, st({})]))
    const ids = pickRound({ bank: [...learning, ...unseen], states, mode: 'random', units: [], size: 10, rng: seededRng(6) })
    expect(ids.filter((id) => id.startsWith('u-'))).toHaveLength(2)
    expect(ids.filter((id) => id.startsWith('l-'))).toHaveLength(8)
  })

  test('未做過與未熟練都用完才出已熟練題，且曾答錯、最久沒做的優先', () => {
    const bank = mk(6, 'coke', 'm')
    const m = (o) => st({ mastered: true, streak: 3, ...o })
    const states = new Map([
      ['m-01', m({ everWrong: false, lastAt: '2026-01-01' })],
      ['m-02', m({ everWrong: true, lastAt: '2026-03-01' })],
      ['m-03', m({ everWrong: true, lastAt: '2026-02-01' })],
      ['m-04', m({ everWrong: false, lastAt: '2026-01-05' })],
      ['m-05', m({ everWrong: true, lastAt: '2026-04-01' })],
      ['m-06', m({ everWrong: false, lastAt: '2026-01-02' })],
    ])
    const ids = pickRound({ bank, states, mode: 'random', units: [], size: 4, rng: seededRng(7) })
    expect(ids.sort()).toEqual(['m-01', 'm-02', 'm-03', 'm-05'])
  })

  test('同一回合不重複出題', () => {
    const bank = [...mk(10, 'coke', 'a'), ...mk(10, 'coke', 'b'), ...mk(10, 'coke', 'c')]
    const states = new Map([
      ...bank.slice(0, 10).map((q) => [q.id, st({})]),
      ...bank.slice(10, 20).map((q) => [q.id, st({ mastered: true, streak: 3 })]),
    ])
    const ids = pickRound({ bank, states, mode: 'random', units: [], size: 'all', rng: seededRng(8) })
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toHaveLength(30)
  })
})


describe('remainingQids', () => {
  test('排除已作答與已不存在的題，保持原順序', () => {
    const round = {
      plan: ['a', 'b', 'c', 'd', 'e'],
      items: [{ qid: 'b', chosen: [0], correct: true, answeredAt: '2026-01-01' }],
    }
    expect(remainingQids(round, new Set(['a', 'b', 'c', 'e']))).toEqual(['a', 'c', 'e'])
  })
})
