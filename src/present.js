import { shuffle } from './rng.js'

const POSITION_DEPENDENT = /^\s*以上|以上全區/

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
