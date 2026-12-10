import { MASTERY_STREAK } from './mastery.js'

export function progressSummary(bank, states, units) {
  const stateOf = (id) => states.get(id)
  const rows = units
    .map(({ slug, name }) => {
      const qs = bank.filter((q) => q.unit === slug)
      const attempts = qs.reduce((n, q) => n + (stateOf(q.id)?.attempts ?? 0), 0)
      const correct = qs.reduce((n, q) => n + (stateOf(q.id)?.correct ?? 0), 0)
      return {
        slug,
        name,
        total: qs.length,
        mastered: qs.filter((q) => stateOf(q.id)?.mastered).length,
        attempts,
        correct,
        accuracy: attempts > 0 ? correct / attempts : null,
      }
    })
    .filter((u) => u.total > 0)
  return {
    total: bank.length,
    mastered: bank.filter((q) => stateOf(q.id)?.mastered).length,
    units: rows,
    wrongList: bank
      .filter((q) => stateOf(q.id)?.everWrong && !stateOf(q.id).mastered)
      .map((q) => q.id),
  }
}

const utcDay = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

export function dailySuggestion({ bank, states, today, examDate }) {
  const daysLeft = Math.round((utcDay(examDate) - utcDay(today)) / 86400000)
  if (daysLeft <= 0) return null
  const remaining = bank.reduce((n, q) => n + Math.max(0, MASTERY_STREAK - (states.get(q.id)?.streak ?? 0)), 0)
  return { daysLeft, remaining, suggested: Math.ceil(remaining / daysLeft) }
}

export function localDateString(d) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
