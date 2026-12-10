import { shuffle } from './rng.js'

export function pickRound({ bank, states, mode, units, size, rng }) {
  const pool = mode === 'wrong'
    ? bank.filter((q) => {
        const s = states.get(q.id)
        return s && s.everWrong && !s.mastered
      })
    : mode === 'unit'
      ? bank.filter((q) => units.includes(q.unit))
      : bank
  const n = size === 'all' ? pool.length : Math.min(size, pool.length)

  const unseen = shuffle(pool.filter((q) => !states.has(q.id)), rng)
  const learning = shuffle(pool.filter((q) => states.has(q.id) && !states.get(q.id).mastered), rng)

  const byPriority = (a, b) => {
    const sa = states.get(a.id)
    const sb = states.get(b.id)
    if (sa.everWrong !== sb.everWrong) return sa.everWrong ? -1 : 1
    return sa.lastAt < sb.lastAt ? -1 : sa.lastAt > sb.lastAt ? 1 : 0
  }
  // 先洗牌再穩定排序，同分即隨機
  const mastered = shuffle(pool.filter((q) => states.get(q.id)?.mastered), rng).sort(byPriority)

  const picked = learning.slice(0, Math.floor(n / 2))
  for (const q of [...unseen, ...learning.slice(picked.length), ...mastered]) {
    if (picked.length >= n) break
    picked.push(q)
  }
  return shuffle(picked.map((q) => q.id), rng)
}

// 繼續回合：plan 中尚未作答且仍在題庫內的題目，保持原順序
export function remainingQids(round, bankIds) {
  const answered = new Set(round.items.map((it) => it.qid))
  return round.plan.filter((qid) => !answered.has(qid) && bankIds.has(qid))
}
