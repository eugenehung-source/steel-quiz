import { shuffle } from './rng.js'

const POSITION_DEPENDENT = /以上皆是|以上皆非|以上皆對|以上鋼料皆同/

export function presentQuestion(q, rng) {
  const indices = q.options.map((_, i) => i)
  const anchored = indices.filter((i) => POSITION_DEPENDENT.test(q.options[i]))
  const free = indices.filter((i) => !POSITION_DEPENDENT.test(q.options[i]))
  return { qid: q.id, order: [...shuffle(free, rng), ...anchored] }
}

export function grade(q, chosen) {
  const picked = new Set(chosen)
  return picked.size === q.answer.length && q.answer.every((i) => picked.has(i))
}
