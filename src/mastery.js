export const MASTERY_STREAK = 3

// 由作答紀錄推導每題狀態；只含做過且在 bankIds 內的題目
export function questionStates(history, bankIds) {
  const items = history
    .flatMap((r) => r.items)
    .filter((it) => bankIds.has(it.qid))
    .sort((a, b) => (a.answeredAt < b.answeredAt ? -1 : a.answeredAt > b.answeredAt ? 1 : 0))

  const states = new Map()
  for (const { qid, correct, answeredAt } of items) {
    const s = states.get(qid) ?? {
      attempts: 0, correct: 0, streak: 0, mastered: false, everWrong: false, lastAt: null,
    }
    s.attempts += 1
    if (correct) {
      s.correct += 1
      s.streak += 1
    } else {
      s.streak = 0
      s.everWrong = true
    }
    s.mastered = s.streak >= MASTERY_STREAK
    s.lastAt = answeredAt
    states.set(qid, s)
  }
  return states
}
