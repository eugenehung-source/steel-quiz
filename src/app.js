import { BANK } from '../data/bank.js'
import { UNITS } from '../data/units.js'
import { questionStates } from './mastery.js'
import { pickRound, remainingQids } from './select.js'
import { presentQuestion, grade } from './present.js'
import { progressSummary, dailySuggestion, localDateString } from './progress.js'
import { loadHistory, saveHistory, loadSettings, saveSettings, getLastBackupAt, setLastBackupAt, isOnboarded, setOnboarded } from './storage.js'
import { exportBackup, parseBackup, mergeHistory, needsBackupReminder } from './backup.js'

const OPTION_GUARD_MS = 350
const EXAM_DATE = '2026-12-23'
const LETTERS = 'ABCDEFGHIJ'
const MODES = [['random', '隨機練習'], ['wrong', '只刷錯題'], ['unit', '指定單元']]
const SIZES = [[10, '10 題'], [20, '20 題'], ['all', '全部']]

const app = document.getElementById('app')
const bankById = new Map(BANK.map((q) => [q.id, q]))
const bankIds = new Set(bankById.keys())
const unitName = (slug) => UNITS.find((u) => u.slug === slug)?.name ?? slug

const loaded = loadHistory()
let history = loaded.history
let corruptedNotice = loaded.corrupted
let settings = loadSettings()
const homeState = { mode: 'random', units: new Set(), emptyWrong: false }
let quiz = null // { round, queue, total, q, order, selected:Set, answered, lastCorrect }

function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue
    if (k === 'disabled') e.disabled = true
    else if (k === 'class') e.className = v
    else if (k === 'html') e.innerHTML = v
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v)
    else e.setAttribute(k, v)
  }
  for (const kid of kids) if (kid != null) e.append(kid)
  return e
}

const NAV = [['home', '首頁'], ['progress', '進度'], ['browse', '瀏覽'], ['settings', '設定']]
const nav = document.getElementById('nav')
const navActions = { home: () => renderHome(), progress: () => renderProgress(), browse: () => renderBrowse(), settings: () => renderSettings() }
nav.replaceChildren(...NAV.map(([key, label]) =>
  el('button', { class: 'nav-btn', 'data-nav': key, onclick: () => { quiz = null; navActions[key]() } }, label)))

let saveFailed = false
let keepScroll = false

// 寫入前先把目前儲存的紀錄併進記憶體，避免另一個分頁的新回合被舊分頁覆蓋
function syncFromStorage() {
  const stored = loadHistory()
  if (stored.corrupted) return
  history = mergeHistory(history, stored.history)
  if (quiz) quiz.round = history.find((r) => r.id === quiz.round.id) ?? quiz.round
}

function persist(skipSync = false) {
  if (!skipSync) syncFromStorage()
  saveFailed = !saveHistory(history)
}

function mount(...nodes) {
  if (saveFailed) nodes.unshift(el('div', { class: 'notice', id: 'save-failed' }, '無法儲存紀錄，請先備份'))
  app.replaceChildren(...nodes)
  if (!keepScroll) window.scrollTo(0, 0)
  keepScroll = false
}

function setNav(active) {
  for (const b of nav.children) b.setAttribute('aria-current', b.dataset.nav === active ? 'page' : 'false')
}

const unfinishedRound = () => history.find((r) => r.finishedAt === null)

// ---------- 加入主畫面引導 / 備份提醒 ----------
function onboardingCard(onDismiss) {
  return el('div', { class: 'card onboarding', id: 'onboarding' },
    el('h2', {}, '建議加入主畫面使用'),
    el('ol', {},
      el('li', {}, '點 Safari 的分享鈕'),
      el('li', {}, '選「加入主畫面」'),
      el('li', {}, '之後從主畫面圖示開啟')),
    el('div', { class: 'muted' }, 'Safari 約 7 天沒開啟這個網站，就可能自動清除作答紀錄；加入主畫面後的 App 不受此限制，但它的紀錄和 Safari 是分開的，所以請一開始就從主畫面開啟使用。'),
    onDismiss ? el('button', { class: 'primary', id: 'onboarding-dismiss', onclick: onDismiss }, '我知道了') : null)
}

function backupReminderDue() {
  const answers = history.flatMap((r) => r.items.map((it) => it.answeredAt)).sort()
  if (answers.length === 0) return false
  return needsBackupReminder({
    lastBackupAt: getLastBackupAt(),
    firstAnswerAt: answers[0],
    lastAnswerAt: answers[answers.length - 1],
    now: new Date(),
  })
}

// ---------- 首頁 ----------
function renderHome() {
  setNav('home')
  const states = questionStates(history, bankIds)
  const sum = progressSummary(BANK, states, UNITS)
  const sug = dailySuggestion({ bank: BANK, states, today: localDateString(new Date()), examDate: EXAM_DATE })
  const nodes = [el('h1', {}, '鋼鐵製程題庫')]

  if (navigator.standalone !== true && !isOnboarded()) {
    nodes.push(onboardingCard(() => { setOnboarded(); renderHome() }))
  }

  if (backupReminderDue()) {
    nodes.push(el('button', { class: 'notice reminder', id: 'backup-reminder', onclick: () => renderSettings() },
      '已超過 3 天沒備份，點這裡備份'))
  }

  if (corruptedNotice) {
    nodes.push(el('div', { class: 'notice', id: 'corrupt-notice' }, '紀錄讀取失敗，已以空白紀錄啟動；原資料已保留'))
    corruptedNotice = false
  }

  nodes.push(el('div', { class: 'card' },
    el('div', { class: 'stats', id: 'mastery' }, `熟練 ${sum.mastered} / ${sum.total}`),
    el('div', { class: 'muted' }, `題庫收錄 ${sum.units.length} 個單元、${sum.total} 題`),
    sug ? el('div', { class: 'muted', id: 'pacing' }, `距期末考還有 ${sug.daysLeft} 天，今天建議做 ${sug.suggested} 題`) : null,
  ))

  const open = unfinishedRound()
  if (open) {
    const left = remainingQids(open, bankIds).length
    nodes.push(el('div', { class: 'card', id: 'resume-card' },
      el('h2', {}, `繼續上次的回合（剩 ${left} 題）`),
      el('div', { class: 'row' },
        el('button', { class: 'primary', id: 'resume', onclick: () => resumeRound(open) }, '繼續'),
        el('button', { id: 'abandon', onclick: () => abandonRound(open) }, '放棄'),
      ),
    ))
  }

  const modeRow = el('div', { class: 'row' }, ...MODES.map(([m, label]) =>
    el('button', { class: 'chip', 'data-mode': m, 'aria-pressed': String(homeState.mode === m), onclick: () => { homeState.mode = m; homeState.emptyWrong = false; renderHome() } }, label)))
  const modeCard = el('div', { class: 'card' }, el('h2', {}, '模式'), modeRow)
  if (homeState.mode === 'unit') {
    modeCard.append(el('div', { class: 'units' }, ...sum.units.map((u) =>
      el('button', { class: 'chip', 'data-unit': u.slug, 'aria-pressed': String(homeState.units.has(u.slug)), onclick: () => {
        homeState.units.has(u.slug) ? homeState.units.delete(u.slug) : homeState.units.add(u.slug)
        renderHome()
      } }, `${u.name}（${u.total}）`))))
  }
  nodes.push(modeCard)

  nodes.push(el('div', { class: 'card' }, el('h2', {}, '題數'),
    el('div', { class: 'row' }, ...SIZES.map(([s, label]) =>
      el('button', { class: 'chip', 'data-size': String(s), 'aria-pressed': String(settings.size === s), onclick: () => {
        settings = { size: s }
        saveSettings(settings)
        renderHome()
      } }, label)))))

  if (homeState.emptyWrong) nodes.push(el('div', { class: 'notice', id: 'no-wrong' }, '目前沒有錯題'))
  const noPool = BANK.length === 0 || (homeState.mode === 'unit' && homeState.units.size === 0)
  nodes.push(el('button', { class: 'primary', id: 'start', disabled: noPool, onclick: startRound }, '開始'))
  mount(...nodes)
}

function startRound() {
  const states = questionStates(history, bankIds)
  const units = homeState.mode === 'unit' ? [...homeState.units] : []
  const plan = pickRound({ bank: BANK, states, mode: homeState.mode, units, size: settings.size, rng: Math.random })
  if (plan.length === 0) {
    homeState.emptyWrong = homeState.mode === 'wrong'
    renderHome()
    return
  }
  homeState.emptyWrong = false
  const now = new Date().toISOString()
  const round = {
    id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mode: homeState.mode, units, plan, startedAt: now, finishedAt: null, items: [],
  }
  history = [...history, round]
  persist()
  beginQuiz(round)
}

function resumeRound(round) {
  if (remainingQids(round, bankIds).length === 0) {
    finishRound(round)
    return
  }
  beginQuiz(round)
}

function abandonRound(round) {
  // 放棄 = 結束這回合，已作答的題目一律保留；只有完全沒作答的回合才移除
  syncFromStorage()
  const cur = history.find((r) => r.id === round.id)
  if (cur) {
    if (cur.items.length === 0) history = history.filter((r) => r !== cur)
    else cur.finishedAt ??= new Date().toISOString()
  }
  persist(true)
  renderHome()
}

// ---------- 作答 ----------
function beginQuiz(round) {
  quiz = { round, queue: remainingQids(round, bankIds), total: round.plan.length, number: 0, q: null, order: [], selected: new Set(), answered: false, lastCorrect: false }
  nextQuestion()
}

function nextQuestion() {
  if (quiz.q && !quiz.answered) return
  const qid = quiz.queue.shift()
  if (qid === undefined) {
    finishRound(quiz.round)
    return
  }
  quiz.q = bankById.get(qid)
  quiz.number = quiz.round.items.length + 1
  quiz.order = presentQuestion(quiz.q, Math.random).order
  quiz.selected = new Set()
  quiz.answered = false
  quiz.shownAt = performance.now()
  renderQuiz()
}

function renderQuiz() {
  setNav('home')
  const { q, order, round } = quiz
  const idx = quiz.number
  const list = el('ul', { class: 'options' })
  order.forEach((orig, pos) => {
    const cls = ['opt']
    if (quiz.answered) {
      if (q.answer.includes(orig)) cls.push('correct')
      else if (quiz.selected.has(orig)) cls.push('wrong')
    }
    const btn = el('button', {
      class: cls.join(' '), 'data-orig': String(orig), 'aria-pressed': String(quiz.selected.has(orig)),
      onclick: () => onOption(orig),
    }, el('span', { class: 'letter' }, LETTERS[pos]), el('span', { html: q.options[orig] }))
    if (quiz.answered) btn.disabled = true
    list.append(el('li', {}, btn))
  })

  const nodes = [
    el('div', { class: 'quiz-head' },
      el('span', { id: 'progress' }, `第 ${idx} / ${quiz.total} 題`),
      el('span', {}, unitName(q.unit))),
    el('div', { class: 'stem' },
      q.disputed ? el('span', { class: 'badge' }, '爭議') : null,
      q.multi ? el('span', { class: 'badge' }, '複選') : null,
      el('span', { html: q.stem })),
    list,
  ]
  if (!quiz.answered && q.multi) {
    nodes.push(el('button', { class: 'primary', id: 'submit', disabled: quiz.selected.size === 0, onclick: submitAnswer }, '送出'))
  }
  if (quiz.answered) {
    nodes.push(el('div', { class: `verdict ${quiz.lastCorrect ? 'ok' : 'bad'}`, id: 'verdict' }, quiz.lastCorrect ? '答對了' : '答錯了'))
    nodes.push(explainBlock(q))
    nodes.push(el('button', { class: 'primary', id: 'next', onclick: nextQuestion }, quiz.queue.length === 0 ? '看結算' : '下一題'))
  }
  mount(...nodes)
}

function explainBlock(q) {
  return el('div', { class: 'explain' },
    q.disputed && q.disputeNote ? el('div', { class: 'muted' }, q.disputeNote) : null,
    el('span', { class: 'tag' }, `【${q.explanationKind}】`),
    el('span', { html: q.explanation }))
}

function onOption(orig) {
  if (quiz.answered) return
  if (performance.now() - quiz.shownAt < OPTION_GUARD_MS) return // 防止雙擊「下一題」誤答下一題
  if (quiz.q.multi) {
    quiz.selected.has(orig) ? quiz.selected.delete(orig) : quiz.selected.add(orig)
    keepScroll = true
    renderQuiz()
  } else {
    quiz.selected = new Set([orig])
    submitAnswer()
  }
}

function submitAnswer() {
  // 雙擊防護：同步鎖，且同一題在本回合只記一筆
  if (quiz.answered || quiz.selected.size === 0) return
  quiz.answered = true
  const { q, round } = quiz
  if (round.items.some((it) => it.qid === q.id)) return
  const chosen = [...quiz.selected].sort((a, b) => a - b)
  const correct = grade(q, chosen)
  quiz.lastCorrect = correct
  round.items.push({ qid: q.id, chosen, correct, answeredAt: new Date().toISOString() })
  if (quiz.queue.length === 0) round.finishedAt = new Date().toISOString()
  persist()
  renderQuiz()
}

// ---------- 結算 ----------
function finishRound(round) {
  if (round.finishedAt === null) {
    round.finishedAt = new Date().toISOString()
    persist()
  }
  renderResult(round)
}

function renderResult(round) {
  setNav('home')
  const right = round.items.filter((it) => it.correct).length
  const wrongItems = round.items.filter((it) => !it.correct)
  const nodes = [
    el('h1', {}, '本回合結算'),
    el('div', { class: 'card' }, el('div', { class: 'score', id: 'score' }, `答對 ${right} / ${round.items.length}`)),
  ]
  if (wrongItems.length) {
    const card = el('div', { class: 'card', id: 'wrong-list' }, el('h2', {}, '答錯的題目'))
    for (const it of wrongItems) {
      const q = bankById.get(it.qid)
      if (!q) continue
      const correctLabels = q.answer.map((i) => q.options[i]).join('、')
      card.append(el('details', { class: 'wrong-item' },
        el('summary', { html: q.stem }),
        el('div', {}, el('strong', {}, '正解：'), el('span', { html: correctLabels })),
        explainBlock(q)))
    }
    nodes.push(card)
  }
  nodes.push(el('button', { class: 'primary', id: 'home', onclick: () => { quiz = null; renderHome() } }, '回首頁'))
  mount(...nodes)
}

// ---------- 進度 ----------
const pad = (n) => String(n).padStart(2, '0')
function fmtDateTime(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return `${localDateString(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const modeLabel = (m) => MODES.find(([k]) => k === m)?.[1] ?? String(m)
const optionList = (q, idxs) => idxs.map((i) => q.options[i]).join('、')

function renderProgress() {
  setNav('progress')
  const states = questionStates(history, bankIds)
  const sum = progressSummary(BANK, states, UNITS)
  const nodes = [
    el('h1', {}, '學習進度'),
    el('div', { class: 'card' }, el('div', { class: 'stats', id: 'p-mastery' }, `熟練 ${sum.mastered} / ${sum.total}`)),
  ]

  const unitCard = el('div', { class: 'card', id: 'unit-list' }, el('h2', {}, '各單元'))
  for (const u of sum.units) {
    const acc = u.accuracy === null ? '—' : `${Math.round(u.accuracy * 100)}%`
    unitCard.append(el('div', { class: 'unit-row', 'data-unit': u.slug },
      el('span', { class: 'unit-name' }, u.name),
      el('span', { class: 'unit-mastered' }, `熟練 ${u.mastered} / ${u.total}`),
      el('span', { class: 'unit-acc' }, `正確率 ${acc}`)))
  }
  if (sum.units.length === 0) unitCard.append(el('div', { class: 'muted' }, '題庫目前沒有題目'))
  nodes.push(unitCard)

  const wrongCard = el('div', { class: 'card', id: 'wrong-list' }, el('h2', {}, `錯題清單（${sum.wrongList.length}）`))
  if (sum.wrongList.length === 0) wrongCard.append(el('div', { class: 'muted' }, '目前沒有錯題'))
  for (const id of sum.wrongList) {
    const q = bankById.get(id)
    wrongCard.append(el('details', { class: 'wrong-item' },
      el('summary', { html: q.stem }),
      el('div', {}, el('strong', {}, '正解：'), el('span', { html: optionList(q, q.answer) })),
      explainBlock(q)))
  }
  nodes.push(wrongCard)

  const disputed = BANK.filter((q) => q.disputed)
  const dispCard = el('div', { class: 'card', id: 'disputed-list' }, el('h2', {}, `爭議題目（${disputed.length}）`))
  if (disputed.length === 0) dispCard.append(el('div', { class: 'muted' }, '沒有爭議題目'))
  for (const q of disputed) {
    const marked = [...new Set(q.sources.flatMap((s) => s.marked))].sort((a, b) => a - b)
    dispCard.append(el('details', { class: 'wrong-item' },
      el('summary', { html: q.stem }),
      el('div', {}, el('strong', {}, '原標答案：'), el('span', { html: optionList(q, marked) })),
      el('div', {}, el('strong', {}, '採用答案：'), el('span', { html: optionList(q, q.answer) })),
      el('div', {}, el('strong', {}, '理由：'), el('span', {}, q.disputeNote))))
  }
  nodes.push(dispCard)

  const logCard = el('div', { class: 'card', id: 'round-log' }, el('h2', {}, '歷次紀錄'))
  const rounds = [...history].sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  if (rounds.length === 0) logCard.append(el('div', { class: 'muted' }, '還沒有紀錄'))
  for (const r of rounds) {
    const right = r.items.filter((it) => it.correct).length
    logCard.append(el('div', { class: 'log-row' },
      el('span', {}, fmtDateTime(r.startedAt)),
      el('span', {}, modeLabel(r.mode)),
      el('span', {}, `答對 ${right} / ${r.items.length}`)))
  }
  nodes.push(logCard)
  mount(...nodes)
}

// ---------- 背誦瀏覽（唯讀，不寫紀錄）----------
function renderBrowse() {
  setNav('browse')
  const counts = new Map()
  for (const q of BANK) counts.set(q.unit, (counts.get(q.unit) ?? 0) + 1)
  const nodes = [el('h1', {}, '背誦瀏覽')]
  const card = el('div', { class: 'card' }, el('h2', {}, '選擇單元'))
  const units = UNITS.filter((u) => counts.has(u.slug))
  if (units.length === 0) card.append(el('div', { class: 'muted' }, '題庫目前沒有題目'))
  card.append(el('div', { class: 'units' }, ...units.map((u) =>
    el('button', { class: 'chip', 'data-unit': u.slug, onclick: () => renderBrowseUnit(u.slug) }, `${u.name}（${counts.get(u.slug)}）`))))
  nodes.push(card)
  mount(...nodes)
}

function renderBrowseUnit(slug) {
  setNav('browse')
  const nodes = [
    el('button', { id: 'browse-back', onclick: renderBrowse }, '‹ 回單元列表'),
    el('h1', {}, unitName(slug)),
  ]
  BANK.filter((q) => q.unit === slug).forEach((q, i) => {
    const list = el('ul', { class: 'options' })
    q.options.forEach((opt, idx) => {
      list.append(el('li', {}, el('div', { class: `opt${q.answer.includes(idx) ? ' correct' : ''}` },
        el('span', { class: 'letter' }, LETTERS[idx]), el('span', { html: opt }))))
    })
    nodes.push(el('div', { class: 'card browse-q', 'data-qid': q.id },
      el('div', { class: 'stem' },
        el('span', { class: 'muted' }, `${i + 1}. `),
        q.disputed ? el('span', { class: 'badge' }, '爭議') : null,
        q.multi ? el('span', { class: 'badge' }, '複選') : null,
        el('span', { html: q.stem })),
      list,
      explainBlock(q)))
  })
  mount(...nodes)
}

// ---------- 設定 ----------
function renderSettings(msg) {
  setNav('settings')
  const last = getLastBackupAt()
  const code = el('textarea', { id: 'backup-code', rows: '4', readonly: 'readonly', hidden: 'hidden', 'aria-label': '備份碼' })
  const backupMsg = el('div', { class: 'muted', id: 'backup-msg' })
  const lastLabel = el('div', { class: 'muted', id: 'last-backup' }, last ? `上次備份：${fmtDateTime(last)}` : '尚未備份過')
  const markBackedUp = (now) => {
    setLastBackupAt(now.toISOString())
    lastLabel.textContent = `上次備份：${fmtDateTime(now.toISOString())}`
  }

  const makeBackup = () => {
    const now = new Date()
    return { now, text: exportBackup(history, now) }
  }
  const copy = async () => {
    const { now, text } = makeBackup()
    code.value = text
    try {
      await navigator.clipboard.writeText(text)
      markBackedUp(now)
      backupMsg.textContent = '已複製備份碼'
      code.hidden = true
    } catch {
      code.hidden = false
      code.select()
      backupMsg.textContent = '無法寫入剪貼簿，請手動全選複製下方備份碼，或改用下載備份檔'
    }
  }
  const download = () => {
    const { now, text } = makeBackup()
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const a = el('a', { href: url, download: `steel-quiz-backup-${localDateString(now)}.json` })
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    backupMsg.textContent = '已觸發下載。已存到「檔案」了嗎？'
    backupMsg.append(el('button', { id: 'download-saved', onclick: () => {
      markBackedUp(now)
      backupMsg.textContent = '已記錄備份'
    } }, '已存好'))
  }

  const input = el('textarea', { id: 'restore-input', rows: '5', placeholder: '貼上備份碼', 'aria-label': '還原備份碼' })
  const restoreMsg = el('div', { id: 'restore-msg', class: msg?.bad ? 'notice' : 'muted' }, msg?.text ?? '')
  const fileInput = el('input', { type: 'file', id: 'restore-file', accept: '.json,application/json', onchange: async () => {
    const f = fileInput.files[0]
    if (f) input.value = await f.text()
  } })
  const restore = () => {
    let incoming
    try {
      incoming = parseBackup(input.value)
    } catch (e) {
      restoreMsg.className = 'notice'
      restoreMsg.textContent = e.message
      return
    }
    history = mergeHistory(history, incoming)
    persist()
    renderSettings({ text: `已合併 ${incoming.length} 個回合` })
  }

  mount(
    el('h1', {}, '設定'),
    el('div', { class: 'card' },
      el('h2', {}, '加入主畫面'),
      el('button', { id: 'show-onboarding', onclick: () => {
        const card = onboardingCard(null)
        card.id = 'onboarding-help'
        document.getElementById('onboarding-help')?.remove()
        document.getElementById('show-onboarding').after(card)
      } }, '查看加入主畫面說明')),
    el('div', { class: 'card' },
      el('h2', {}, '備份進度'),
      lastLabel,
      el('div', { class: 'row' },
        el('button', { id: 'copy-backup', onclick: copy }, '複製備份碼'),
        el('button', { id: 'download-backup', onclick: download }, '下載備份檔')),
      backupMsg, code),
    el('div', { class: 'card' },
      el('h2', {}, '還原'),
      input,
      el('div', { class: 'row' }, fileInput, el('button', { class: 'primary', id: 'restore', onclick: restore }, '還原')),
      restoreMsg),
  )
}

try { navigator.storage?.persist?.()?.catch(() => {}) } catch {}
renderHome()
