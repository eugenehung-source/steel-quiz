import { test, expect } from 'vitest'
import { UNITS } from '../data/units.js'
import { validateBank } from '../src/bank-check.js'
import { makeQ } from './fixtures.js'

const errs = (bank) => validateBank(bank, UNITS)

test('合法題庫沒有錯誤', () => expect(errs([makeQ({ id: 'coke-01' })])).toEqual([]))

test('UNITS 依課程順序共 17 個', () => {
  expect(UNITS.map((u) => u.slug)).toEqual([
    'intro', 'coke', 'sinter', 'bf', 'steel', 'cc', 'rolling', 'rollmet', 'micro',
    'carbon', 'stainless', 'alloy', 'forming', 'corrosion', 'heat', 'energy', 'auto',
  ])
  expect(UNITS[0]).toEqual({ slug: 'intro', name: '課程概論' })
})

test('id 重複', () =>
  expect(errs([makeQ({ id: 'coke-01' }), makeQ({ id: 'coke-01', stem: '另一題' })]).join()).toMatch('coke-01'))

test('id 格式須為 <unit>-<兩位數> 且前綴與 unit 相符', () => {
  expect(errs([makeQ({ id: 'coke-1' })]).join()).toMatch('coke-1')
  expect(errs([makeQ({ id: 'bf-01', unit: 'coke' })]).join()).toMatch('bf-01')
})

test('unit 不在 UNITS 內', () =>
  expect(errs([makeQ({ id: 'xx-01', unit: 'xx' })]).join()).toMatch('xx-01'))

test('答案索引超出選項範圍或為空', () => {
  expect(errs([makeQ({ id: 'coke-02', answer: [4] })]).join()).toMatch('coke-02')
  expect(errs([makeQ({ id: 'coke-03', answer: [] })]).join()).toMatch('coke-03')
})

test('單選題只能有一個答案', () =>
  expect(errs([makeQ({ id: 'coke-04', multi: false, answer: [0, 1] })]).join()).toMatch('coke-04'))

test('缺詳解或 explanationKind 不合法', () => {
  expect(errs([makeQ({ id: 'coke-05', explanation: '  ' })]).join()).toMatch('coke-05')
  expect(errs([makeQ({ id: 'coke-06', explanationKind: '亂寫' })]).join()).toMatch('coke-06')
  expect(errs([makeQ({ id: 'coke-07', explanationKind: '課程數據' })])).toEqual([])
})

test('disputed 為 true 時 disputeNote 不可空白', () => {
  expect(errs([makeQ({ id: 'coke-08', disputed: true, disputeNote: ' ' })]).join()).toMatch('coke-08')
  expect(errs([makeQ({ id: 'coke-09', disputed: true, disputeNote: '考古卷曾標 B' })])).toEqual([])
})

test('sources 不可為空', () =>
  expect(errs([makeQ({ id: 'coke-10', sources: [] })]).join()).toMatch('coke-10'))

test('題幹與選項集合相同的兩題視為重複', () => {
  const a = makeQ({ id: 'coke-11', options: ['甲', '乙', '丙', '丁'], answer: [0] })
  const b = makeQ({ id: 'coke-12', options: [' 丁', '丙', '乙', '甲 '], answer: [3] })
  expect(errs([a, b]).join()).toMatch('coke-12')
})
