import { describe, test, expect } from 'vitest'
import { presentQuestion, grade } from '../src/present.js'
import { makeQ, seededRng } from './fixtures.js'

describe('presentQuestion', () => {
  test('order 是原始索引的排列', () => {
    const q = makeQ({ options: ['甲', '乙', '丙', '丁'], answer: [0] })
    const { qid, order } = presentQuestion(q, seededRng(1))
    expect(qid).toBe('coke-01')
    expect([...order].sort()).toEqual([0, 1, 2, 3])
  })

  test('5 個選項的題目也能打亂', () => {
    const q = makeQ({ options: ['甲', '乙', '丙', '丁', '戊'], answer: [0] })
    const orders = []
    for (let seed = 1; seed <= 20; seed++) {
      const { order } = presentQuestion(q, seededRng(seed))
      expect([...order].sort()).toEqual([0, 1, 2, 3, 4])
      orders.push(order.join(','))
    }
    expect(new Set(orders).size).toBeGreaterThan(1)
  })

  test('「以上皆是」等選項固定在最後，維持原相對順序', () => {
    const q = makeQ({
      options: ['甲', '乙', '以上皆是', '以上皆非'],
      answer: [2],
    })
    for (let seed = 1; seed <= 30; seed++) {
      const { order } = presentQuestion(q, seededRng(seed))
      expect(order.slice(2)).toEqual([2, 3])
      expect(order.slice(0, 2).sort()).toEqual([0, 1])
    }
  })
})

test('「以上皆可」「可以描述以上全區的行為」固定在最後，「100 MPa 以上」照常打亂', () => {
  for (const last of ['以上皆可', '可以描述以上全區的行為']) {
    const q = makeQ({ options: ['甲', '乙', '丙', last], answer: [0] })
    for (let seed = 1; seed <= 30; seed++) expect(presentQuestion(q, seededRng(seed * 7919)).order[3], last).toBe(3)
  }
  const q2 = makeQ({ options: ['甲', '乙', '丙', '100 MPa 以上'], answer: [0] })
  const lasts = new Set()
  for (let seed = 1; seed <= 30; seed++) lasts.add(presentQuestion(q2, seededRng(seed * 7919)).order[3])
  expect(lasts.size).toBeGreaterThan(1)
})

describe('grade', () => {
  test('單選：選對為 true、選錯為 false', () => {
    const q = makeQ({ options: ['甲', '乙', '丙', '丁'], answer: [2] })
    expect(grade(q, [2])).toBe(true)
    expect(grade(q, [1])).toBe(false)
  })
})

describe('grade multi', () => {
  test('複選：全對才 true，少選或多選都 false，順序無關', () => {
    const q = makeQ({
      options: ['甲', '乙', '丙', '丁'],
      answer: [0, 2],
      multi: true,
    })
    expect(grade(q, [0, 2])).toBe(true)
    expect(grade(q, [2, 0])).toBe(true)
    expect(grade(q, [0])).toBe(false)
    expect(grade(q, [0, 2, 3])).toBe(false)
    expect(grade(q, [])).toBe(false)
  })
})
