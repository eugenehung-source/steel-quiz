export function makeQ(overrides = {}) {
  return {
    id: 'coke-01',
    unit: 'coke',
    stem: '焦炭的主要功能為何？',
    options: ['提供熱源', '提供還原劑', '支撐爐料', '以上皆是'],
    answer: [3],
    multi: false,
    sources: [{ year: 99, ref: '一.2', marked: [3] }],
    disputed: false,
    disputeNote: '',
    explanation: '焦炭同時提供熱源、還原劑並支撐爐料。',
    explanationKind: '原理',
    ...overrides,
  }
}

// 簡易 LCG 種子亂數，回傳 () => [0,1) 的函式
export function seededRng(seed) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}
