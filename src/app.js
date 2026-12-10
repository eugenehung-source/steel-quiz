import { BANK } from '../data/bank.js'
import { UNITS } from '../data/units.js'
import { questionStates } from './mastery.js'
import { pickRound, remainingQids } from './select.js'
import { presentQuestion, grade } from './present.js'
import { progressSummary, dailySuggestion, localDateString } from './progress.js'
import { loadHistory, saveHistory, loadSettings, saveSettings } from './storage.js'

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

function mount(...nodes) {
  app.replaceChildren(...nodes)
  window.scrollTo(0, 0)
}

const unfinishedRound = () => history.find((r) => r.finishedAt === null)

// ---------- 首頁 ----------
function renderHome() {
  const states = questionStates(history, bankIds)
  const sum = progressSummary(BANK, states, UNITS)
  const sug = dailySuggestion({ bank: BANK, states, today: localDateString(new Date()), examDate: EXAM_DATE })
  const nodes = [el('h1', {}, '鋼鐵製程題庫')]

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
  saveHistory(history)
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
  history = history.filter((r) => r !== round)
  saveHistory(history)
  renderHome()
}

// ---------- 作答 ----------
function beginQuiz(round) {
  quiz = { round, queue: remainingQids(round, bankIds), total: round.plan.length, q: null, order: [], selected: new Set(), answered: false, lastCorrect: false }
  nextQuestion()
}

function nextQuestion() {
  const qid = quiz.queue.shift()
  if (qid === undefined) {
    finishRound(quiz.round)
    return
  }
  quiz.q = bankById.get(qid)
  quiz.order = presentQuestion(quiz.q, Math.random).order
  quiz.selected = new Set()
  quiz.answered = false
  renderQuiz()
}

function renderQuiz() {
  const { q, order, round } = quiz
  const idx = round.items.length + 1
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
    el('span', { class: 'tag' }, `【${q.explanationKind}】`),
    el('span', { html: q.explanation }),
    q.disputed && q.disputeNote ? el('div', { class: 'muted' }, q.disputeNote) : null)
}

function onOption(orig) {
  if (quiz.answered) return
  if (quiz.q.multi) {
    quiz.selected.has(orig) ? quiz.selected.delete(orig) : quiz.selected.add(orig)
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
  saveHistory(history)
  renderQuiz()
}

// ---------- 結算 ----------
function finishRound(round) {
  if (round.finishedAt === null) {
    round.finishedAt = new Date().toISOString()
    saveHistory(history)
  }
  renderResult(round)
}

function renderResult(round) {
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

renderHome()
