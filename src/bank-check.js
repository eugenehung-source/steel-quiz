const KINDS = ['原理', '課程數據']

const blank = (s) => typeof s !== 'string' || s.trim() === ''

function dupKey(q) {
  const opts = (q.options ?? []).map((o) => String(o).trim()).sort()
  return `${String(q.stem ?? '').trim()}\u0000${opts.join('\u0001')}`
}

export function validateBank(bank, units) {
  const errors = []
  const slugs = new Set(units.map((u) => u.slug))
  const seenIds = new Set()
  const seenContent = new Map()

  for (const q of bank) {
    const err = (msg) => errors.push(`${q.id}: ${msg}`)

    if (seenIds.has(q.id)) err('id 重複')
    seenIds.add(q.id)

    const m = /^([a-z]+)-(\d{2})$/.exec(q.id ?? '')
    if (!m) err('id 格式須為 <unit>-<兩位數>')
    else if (m[1] !== q.unit) err(`id 前綴 ${m[1]} 與 unit ${q.unit} 不符`)

    if (!slugs.has(q.unit)) err(`unit ${q.unit} 不在 UNITS 內`)

    const n = Array.isArray(q.options) ? q.options.length : 0
    if (n < 4 || n > 5) err('選項須為 4 或 5 個')

    if (!Array.isArray(q.answer) || q.answer.length === 0) err('答案不可為空')
    else if (q.answer.some((i) => !Number.isInteger(i) || i < 0 || i >= n)) err('答案索引超出選項範圍')
    else if (!q.multi && q.answer.length !== 1) err('單選題只能有一個答案')

    if (blank(q.explanation)) err('缺詳解')
    if (!KINDS.includes(q.explanationKind)) err('explanationKind 不合法')

    if (q.disputed && blank(q.disputeNote)) err('disputed 時 disputeNote 不可空白')

    if (!Array.isArray(q.sources) || q.sources.length === 0) err('sources 不可為空')

    const key = dupKey(q)
    if (seenContent.has(key)) err(`題目與 ${seenContent.get(key)} 重複`)
    else seenContent.set(key, q.id)
  }
  return errors
}
