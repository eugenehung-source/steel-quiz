import { test, expect } from 'vitest'
import { questionStates, MASTERY_STREAK } from '../src/mastery.js'

const ids = new Set(['coke-01', 'coke-02'])
let n = 0
const item = (qid, correct, at) => ({ qid, chosen: [0], correct, answeredAt: at })
const round = (items) => ({
  id: `r-${++n}`, mode: 'random', units: [], plan: items.map((i) => i.qid),
  startedAt: items[0]?.answeredAt ?? null, finishedAt: null, items,
})
const t = (m) => `2026-12-10T10:${String(m).padStart(2, '0')}:00.000Z`

test('MASTERY_STREAK 為 3', () => expect(MASTERY_STREAK).toBe(3))

test('沒作答就沒有狀態', () => expect(questionStates([], ids).size).toBe(0))

test('連續答對 3 次才熟練', () => {
  const two = questionStates([round([item('coke-01', true, t(1)), item('coke-01', true, t(2))])], ids)
  expect(two.get('coke-01')).toMatchObject({ streak: 2, mastered: false })
  const three = questionStates([round([1, 2, 3].map((m) => item('coke-01', true, t(m))))], ids)
  expect(three.get('coke-01')).toMatchObject({ streak: 3, mastered: true, everWrong: false })
})

test('答錯讓 streak 歸零、everWrong 為 true，熟練後答錯回到未熟練', () => {
  const h = [round([item('coke-01', true, t(1)), item('coke-01', true, t(2)), item('coke-01', true, t(3)), item('coke-01', false, t(4))])]
  expect(questionStates(h, ids).get('coke-01')).toMatchObject({ streak: 0, mastered: false, everWrong: true })
})

test('跨回合依 answeredAt 先後計算，而非回合陣列順序', () => {
  const early = round([item('coke-01', false, t(1))])
  const late = round([item('coke-01', true, t(2)), item('coke-01', true, t(3))])
  const s = questionStates([late, early], ids).get('coke-01')
  expect(s).toMatchObject({ streak: 2, mastered: false, everWrong: true, lastAt: t(3) })
})

test('attempts / correct / lastAt 正確', () => {
  const h = [round([item('coke-01', true, t(1)), item('coke-02', false, t(2)), item('coke-01', false, t(3))])]
  const m = questionStates(h, ids)
  expect(m.get('coke-01')).toEqual({ attempts: 2, correct: 1, streak: 0, mastered: false, everWrong: true, lastAt: t(3) })
  expect(m.get('coke-02')).toEqual({ attempts: 1, correct: 0, streak: 0, mastered: false, everWrong: true, lastAt: t(2) })
})

test('忽略題庫中不存在的 qid', () => {
  const m = questionStates([round([item('gone-99', true, t(1)), item('coke-01', true, t(2))])], ids)
  expect(m.has('gone-99')).toBe(false)
  expect(m.size).toBe(1)
})
