# 鋼鐵考古刷題庫 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 一個放在 GitHub Pages 的 iPad 刷題網站：把鋼鐵考古題去重成題庫，分層隨機出題、記錄每次作答、附詳解。

**Architecture:** 純靜態 ES modules，無建置步驟。純邏輯放在 `src/` 的六個模組（各自有 Vitest 測試，即已確認的 seam）；題庫是 `data/` 下每單元一個 JS 模組；畫面由 `src/app.js` 操作 DOM，資料存 localStorage。熟練度與統計一律由作答紀錄（rounds）即時推算。

**Tech Stack:** HTML / CSS / JavaScript (ES2022 modules)、Vitest（僅開發）、GitHub Pages。

**Spec:** `docs/superpowers/specs/2026-12-10-steel-quiz-design.md`

## Global Constraints

- 執行時零相依、無建置；`index.html` 直接以 `<script type="module" src="src/app.js">` 載入。
- 專案根目錄 `C:\Users\eugene\steel-quiz`；repo `eugenehung-source/steel-quiz`（public），Pages 從 `main` 根目錄發佈。**建立 GitHub repo、push、開 Pages 前必須先徵得使用者同意。**
- git 身分只設 repo-local：`git config user.name eugene`、`git config user.email eugene.h931009@gmail.com`（無全域身分）。
- Node 在 `C:\Program Files\nodejs`、gh 在 `C:\Program Files\GitHub CLI\gh.exe`；Bash 工具的 PATH 沒有它們，用 PowerShell 跑 `npx vitest run`。
- 熟練＝最近連續 **3** 次答對（`MASTERY_STREAK = 3`）。
- 期末考日 `EXAM_DATE = '2026-12-23'`；備份提醒門檻 3 天。
- localStorage key 前綴 `steelquiz:v1:`。
- 位置相依選項（固定在最後）：符合 `/以上皆是|以上皆非|以上皆對|以上鋼料皆同/`。
- 詳解提到選項時用內容不用字母；`explanationKind` 只能是 `'原理'` 或 `'課程數據'`。
- 爭議題：只認採用答案；詳解須含「考古卷曾標…」提醒。
- 題目 `id` 格式 `<unitSlug>-<兩位數>`（例 `coke-01`），一經上線永不改號。
- 上線後若修正某題答案：該題設 `disputed: true`，`disputeNote` 註記修正日期與原因，`id` 不變。
- 介面文字繁體中文；以 iPad 直式為主、橫式可用；可點擊區塊最小 48px 高。
- 題庫字串（stem / options / explanation）是我們撰寫的可信 HTML（公式用 `<sub>` `<sup>`），以 innerHTML 呈現；備份匯入的內容只當資料處理，絕不當 HTML 插入。

## Review Focus

1. **localStorage 或備份內容損毀**（JSON 壞掉、結構不對）→ 不當機，以空紀錄啟動並顯示提示；還原時顯示「格式不正確」且不動既有紀錄。→ Task 6 `parseBackup` 測試。
2. **紀錄裡有題庫已不存在的題目 id**（日後題目被合併或修正）→ 熟練度、統計、選題全部忽略未知 id，不出錯。→ Task 2、Task 5 測試。
3. **題目池為空或少於題數**（例：「只刷錯題」但沒有錯題）→ `pickRound` 回傳 `[]`，畫面顯示「目前沒有錯題」而不是開始空回合。→ Task 3 測試。
4. **日期用 UTC 算**：台灣 UTC+8，清晨 8 點前用 `toISOString()` 會得到前一天，倒數天數和建議題數會錯。→ Task 5 `localDateString` 測試。
5. **快速連點同一題**（平板雙擊）→ 只記錄一次作答。→ Task 8 瀏覽器驗證步驟。

---

## File Structure

| 檔案 | 責任 |
|---|---|
| `package.json` | `type: module`、Vitest devDependency、`test` script |
| `data/units.js` | `UNITS`：課程順序的單元清單 |
| `data/q-<slug>.js` | 每單元一個題庫模組，`export default [Question…]` |
| `data/bank.js` | 匯總所有單元題庫為 `BANK` |
| `src/bank-check.js` | `validateBank` |
| `src/mastery.js` | `questionStates`、`MASTERY_STREAK` |
| `src/rng.js` | `shuffle` |
| `src/select.js` | `pickRound`、`remainingQids` |
| `src/present.js` | `presentQuestion`、`grade` |
| `src/progress.js` | `progressSummary`、`dailySuggestion`、`localDateString` |
| `src/backup.js` | `exportBackup`、`parseBackup`、`mergeHistory`、`needsBackupReminder` |
| `src/storage.js` | localStorage 讀寫（瀏覽器驗證） |
| `src/app.js` | 畫面與流程（瀏覽器驗證） |
| `index.html`、`style.css`、`manifest.webmanifest`、`icon-180.png` | 外殼、樣式、加入主畫面 |
| `tests/*.test.js`、`tests/fixtures.js` | 測試與小型假題庫 |
| `docs/disputed.md` | 爭議題目清單（給人讀） |
| `.github/workflows/test.yml` | push 時跑 Vitest |

## Shared Types（所有任務共用）

```js
// Unit
{ slug: 'coke', name: '煉焦' }

// Question
{
  id: 'coke-01', unit: 'coke',
  stem: '…', options: ['…', '…', '…', '…'],   // 4 或 5 個
  answer: [2],            // 原始選項索引，已排序；multi 時可多個
  multi: false,
  sources: [{ year: 99, ref: '一.2', marked: [2] }],   // 各年原標答案
  disputed: false, disputeNote: '',                    // disputed 時必填
  explanation: '…', explanationKind: '原理',
}

// Round（作答紀錄單位；History = Round[]）
{
  id: 'r-<timestamp>-<rand>', mode: 'random' | 'wrong' | 'unit',
  units: ['coke'],        // mode 為 'unit' 時才有內容
  plan: ['coke-03', …],   // 本回合題目順序
  startedAt: ISO, finishedAt: ISO | null,
  items: [{ qid, chosen: [原始索引…], correct: bool, answeredAt: ISO }],
}

// QState（questionStates 的值）
{ attempts, correct, streak, mastered, everWrong, lastAt /* ISO | null */ }
```

---

### Task 1: 專案骨架、單元清單與題庫檢查

**Files:**
- Create: `package.json`、`.gitignore`（`node_modules/`）、`data/units.js`、`src/bank-check.js`、`tests/fixtures.js`、`tests/bank-check.test.js`、`.github/workflows/test.yml`

**Interfaces:**
- Produces: `UNITS: Unit[]`（課程順序：`intro` 課程概論、`coke` 煉焦、`sinter` 鐵礦與燒結、`bf` 高爐、`steel` 煉鋼、`cc` 連鑄、`rolling` 軋延製程、`rollmet` 軋延冶金、`micro` 組織控制、`carbon` 碳鋼產品、`stainless` 不銹鋼、`alloy` 特殊合金與工模具鋼、`forming` 衝壓與二三次加工、`corrosion` 防蝕、`heat` 加熱與冷卻、`energy` 能源與環保、`auto` 自動化）
- Produces: `validateBank(bank: Question[], units: Unit[]) => string[]`（空陣列＝通過；每筆錯誤字串開頭是題目 id）
- Produces: `tests/fixtures.js` 的 `makeQ(overrides) => Question`（給後續測試用的合法題目）

- [ ] **Step 1: 初始化**：`git init -b main`、設 repo-local 身分、`npm init -y` 後把 `package.json` 設成 `"type": "module"`、`"scripts": { "test": "vitest run" }`，`npm i -D vitest`。

- [ ] **Step 2: 寫失敗的測試** `tests/bank-check.test.js`

```js
test('合法題庫沒有錯誤', () => expect(validateBank([makeQ({ id: 'coke-01' })], UNITS)).toEqual([]))
test('id 重複', () => expect(validateBank([makeQ({ id: 'coke-01' }), makeQ({ id: 'coke-01', stem: '另一題' })], UNITS).join()).toMatch('coke-01'))
test('id 格式須為 <unit>-<兩位數> 且前綴與 unit 相符', …)          // 'coke-1'、'bf-01' 配 unit coke 都要報錯
test('unit 不在 UNITS 內', …)
test('答案索引超出選項範圍或為空', …)                                 // answer: [4] 配 4 個選項、answer: [] 都報錯
test('單選題只能有一個答案', …)                                       // multi:false, answer:[0,1] 報錯
test('缺詳解或 explanationKind 不合法', …)
test('disputed 為 true 時 disputeNote 不可空白', …)
test('sources 不可為空', …)
test('題幹與選項集合相同的兩題視為重複', …)                         // 選項順序不同仍算重複
```

- [ ] **Step 3: 執行確認失敗**：`npx vitest run tests/bank-check.test.js` → FAIL（模組不存在）。

- [ ] **Step 4: 實作** `data/units.js` 與 `src/bank-check.js` 的 `validateBank`。重複比對：題幹與選項先去頭尾空白，選項排序後串接當鍵。

- [ ] **Step 5: 執行確認通過**：`npx vitest run tests/bank-check.test.js` → PASS。

- [ ] **Step 6: 加 CI**：`.github/workflows/test.yml`（ubuntu、Node 22、`npm ci`、`npm test`）。

- [ ] **Step 7: Commit**：`git add -A; git commit -m "feat: scaffold, units, bank validation"`

---

### Task 2: 熟練度計算

**Files:**
- Create: `src/mastery.js`、`tests/mastery.test.js`

**Interfaces:**
- Consumes: Round、Question 型別
- Produces: `MASTERY_STREAK = 3`；`questionStates(history: Round[], bankIds: Set<string>) => Map<string, QState>`（只含做過且在 bankIds 內的題目）

- [ ] **Step 1: 寫失敗的測試**

```js
test('沒作答就沒有狀態', () => expect(questionStates([], ids).size).toBe(0))
test('連續答對 3 次才熟練', …)            // 對對 → streak 2, mastered false；對對對 → streak 3, mastered true
test('答錯讓 streak 歸零、everWrong 為 true，熟練後答錯回到未熟練', …)   // 對對對錯 → streak 0, mastered false, everWrong true
test('跨回合依 answeredAt 先後計算，而非回合陣列順序', …)
test('attempts / correct / lastAt 正確', …)
test('忽略題庫中不存在的 qid', …)          // Review Focus 2
```

- [ ] **Step 2: 執行確認失敗**：`npx vitest run tests/mastery.test.js` → FAIL。
- [ ] **Step 3: 實作** `questionStates`：攤平所有 rounds 的 items，依 `answeredAt` 排序後逐筆累計。
- [ ] **Step 4: 執行確認通過** → PASS。
- [ ] **Step 5: Commit**：`feat: derive mastery states from history`

---

### Task 3: 選題

**Files:**
- Create: `src/rng.js`、`src/select.js`、`tests/select.test.js`

**Interfaces:**
- Consumes: `questionStates` 的 `Map<string, QState>`
- Produces: `shuffle<T>(arr: T[], rng: () => number) => T[]`（回傳新陣列，Fisher–Yates）
- Produces: `pickRound({ bank, states, mode, units, size, rng }) => string[]`；`size` 為 `10 | 20 | 'all'`
- Produces: `remainingQids(round: Round, bankIds: Set<string>) => string[]`（plan 中尚未作答且仍在題庫內的題目，保持原順序；用於繼續回合）

演算法（測試無法完全決定，照此實作）：
```
pool  = mode 'random' → 全部；'unit' → unit ∈ units；'wrong' → everWrong && !mastered
n     = size === 'all' ? pool.length : min(size, pool.length)
unseen   = pool 中沒有狀態者（shuffle）
learning = pool 中有狀態且未熟練者（shuffle）
mastered = pool 中已熟練者，排序：everWrong 在前 → lastAt 由舊到新 → 同分隨機
picked   = learning 取 floor(n/2) 題 → 由 unseen 補 → 再由 learning 剩餘補 → 再由 mastered 補，直到 n
return shuffle(picked)
```

- [ ] **Step 1: 寫失敗的測試**（用固定 seed 的 rng，例如簡單 LCG 寫在 fixtures）

```js
test('題數不超過池大小，"all" 出完整個池', …)
test('沒有錯題時「只刷錯題」回傳空陣列', …)            // Review Focus 3
test('指定單元只出該單元題目', …)
test('只刷錯題只出 everWrong 且未熟練的題', …)
test('未熟練題最多佔一半', …)       // 20 題、learning 15、unseen 30 → 結果中 learning 恰 10
test('未熟練不足一半時由未做過補滿', …)
test('未做過與未熟練都用完才出已熟練題，且曾答錯、最久沒做的優先', …)
test('同一回合不重複出題', …)
test('remainingQids 排除已作答與已不存在的題', …)
```

- [ ] **Step 2: 執行確認失敗** → FAIL。
- [ ] **Step 3: 實作** `shuffle`、`pickRound`、`remainingQids`。
- [ ] **Step 4: 執行確認通過** → PASS。
- [ ] **Step 5: Commit**：`feat: tiered round selection`

---

### Task 4: 選項打亂與評分

**Files:**
- Create: `src/present.js`、`tests/present.test.js`

**Interfaces:**
- Consumes: `shuffle`（Task 3）
- Produces: `presentQuestion(q: Question, rng) => { qid: string, order: number[] }`（`order[i]` = 畫面第 i 個選項對應的原始索引）
- Produces: `grade(q: Question, chosen: number[]) => boolean`（chosen 為原始索引）

- [ ] **Step 1: 寫失敗的測試**

```js
test('order 是原始索引的排列', …)
test('「以上皆是」等選項固定在最後，維持原相對順序', …)   // options 末兩項為「以上皆是」時，order 末項恆為 3
test('5 個選項的題目也能打亂', …)
test('單選：選對為 true、選錯為 false', …)
test('複選：全對才 true，少選或多選都 false，順序無關', …)
```

- [ ] **Step 2: 執行確認失敗** → FAIL。
- [ ] **Step 3: 實作**：非位置相依選項打亂，位置相依者依原順序接在後面；`grade` 以集合相等判斷。
- [ ] **Step 4: 執行確認通過** → PASS。
- [ ] **Step 5: Commit**：`feat: option shuffling and grading`

---

### Task 5: 進度統計與考前節奏

**Files:**
- Create: `src/progress.js`、`tests/progress.test.js`

**Interfaces:**
- Consumes: `questionStates`、`MASTERY_STREAK`、`UNITS`
- Produces: `progressSummary(bank: Question[], states, units: Unit[]) => { total, mastered, units: [{ slug, name, total, mastered, attempts, correct, accuracy /* 0–1 或 null */ }], wrongList: string[] }`（`units` 只列題庫中有題目的單元，依 UNITS 順序；`wrongList` = everWrong 且未熟練，依題庫順序）
- Produces: `dailySuggestion({ bank, states, today, examDate }) => { daysLeft, remaining, suggested } | null`（today、examDate 為 `'YYYY-MM-DD'`；today ≥ examDate 時回傳 null；`daysLeft` = 兩日相差天數；`remaining` = Σ max(0, 3 − streak)，未做過 streak 為 0；`suggested` = ceil(remaining / daysLeft)）
- Produces: `localDateString(d: Date) => 'YYYY-MM-DD'`（用本地時間欄位）

- [ ] **Step 1: 寫失敗的測試**

```js
test('總熟練數與各單元熟練數', …)
test('正確率 = 答對次數 / 作答次數，沒作答為 null', …)
test('錯題清單只含曾答錯且未熟練的題', …)
test('忽略題庫外的 qid', …)                                       // Review Focus 2
test('2026-12-10 時距 12-23 為 13 天；150 題全沒做 → remaining 450、suggested 35', …)
test('考試當天與之後回傳 null', …)
test('localDateString 用本地日期', () => expect(localDateString(new Date(2026, 11, 10, 1, 0))).toBe('2026-12-10'))   // Review Focus 4
```

- [ ] **Step 2: 執行確認失敗** → FAIL。
- [ ] **Step 3: 實作** 三個函式；天數相減用 `Date.UTC(y, m-1, d)` 計算以避開時區。
- [ ] **Step 4: 執行確認通過** → PASS。
- [ ] **Step 5: Commit**：`feat: progress summary and daily pacing`

---

### Task 6: 備份

**Files:**
- Create: `src/backup.js`、`tests/backup.test.js`

**Interfaces:**
- Produces: `exportBackup(history: Round[], now: Date) => string`（JSON：`{ app: 'steel-quiz', version: 1, exportedAt, history }`）
- Produces: `parseBackup(text: string) => Round[]`（格式不對時 throw `Error('格式不正確')`；也用於讀 localStorage）
- Produces: `mergeHistory(current: Round[], incoming: Round[]) => Round[]`（以 round id 去重，同 id 保留 items 較多者；依 startedAt 排序）
- Produces: `needsBackupReminder({ lastBackupAt, firstAnswerAt, lastAnswerAt, now }) => boolean`（皆為 ISO 或 null；基準 = lastBackupAt ?? firstAnswerAt；條件：有作答、lastAnswerAt 晚於 lastBackupAt（若有）、now − 基準 > 3 天）

- [ ] **Step 1: 寫失敗的測試**

```js
test('匯出再解析得到相同紀錄', …)
test('壞 JSON、缺 history、app 不符、round 缺 id 或 items 不是陣列都 throw 「格式不正確」', …)   // Review Focus 1
test('合併不重複同一回合，同 id 保留作答較多的版本', …)
test('合併保留兩邊各自獨有的回合，並依 startedAt 排序', …)
test('從未作答不提醒', …)
test('上次備份 3 天內不提醒；超過 3 天且之後有新作答才提醒', …)
test('超過 3 天但備份後沒有新作答不提醒', …)
test('從未備份時，第一次作答超過 3 天就提醒', …)
```

- [ ] **Step 2: 執行確認失敗** → FAIL。
- [ ] **Step 3: 實作** 四個函式。
- [ ] **Step 4: 執行確認通過** → PASS。
- [ ] **Step 5: Commit**：`feat: backup export, parse, merge, reminder`

---

### Task 7: 題庫第一批（課程概論、煉焦、鐵礦與燒結、高爐）

**Files:**
- Create: `data/q-intro.js`、`data/q-coke.js`、`data/q-sinter.js`、`data/q-bf.js`、`data/bank.js`、`tests/bank.test.js`、`docs/disputed.md`

**Interfaces:**
- Consumes: `validateBank`、`UNITS`
- Produces: `BANK: Question[]`（`data/bank.js` 匯總各 `data/q-*.js`，依 UNITS 順序）

- [ ] **Step 1: 寫失敗的測試** `tests/bank.test.js`

```js
test('題庫通過檢查', () => expect(validateBank(BANK, UNITS)).toEqual([]))
test('題庫至少收錄一題', () => expect(BANK.length).toBeGreaterThan(0))
```

- [ ] **Step 2: 執行確認失敗** → FAIL（`data/bank.js` 不存在）。

- [ ] **Step 3: 建題**：用 Read 工具逐頁看 `C:\Users\eugene\Downloads\鋼鐵考古.pdf` 的**頁面影像**辨識紅字答案（文字擷取看不到顏色）。這四個單元出現在第 1–3、11–13、22–24、32–35、44–48 頁。依 spec §4.2 去重、§5 處理爭議；每題寫詳解（spec §4.6）；`sources` 記錄每一年出處與原標答案。id 從 `-01` 起依首次出現順序編號。

- [ ] **Step 4: 執行確認通過**：`npx vitest run` → 全部 PASS。

- [ ] **Step 5: 寫 `docs/disputed.md`**：列出本批所有 `disputed` 題目（題幹、各年原標、採用答案、理由）。

- [ ] **Step 6: Commit**：`feat(bank): intro, coke, sinter, bf`

---

### Task 8: 作答主流程（首頁、作答、結算）

**Files:**
- Create: `index.html`、`style.css`、`src/storage.js`、`src/app.js`

**Interfaces:**
- Consumes: `BANK`、`UNITS`、`questionStates`、`pickRound`、`remainingQids`、`presentQuestion`、`grade`、`progressSummary`、`dailySuggestion`、`localDateString`、`parseBackup`
- Produces: `src/storage.js`：`loadHistory() => { history: Round[], corrupted: boolean }`、`saveHistory(history)`、`loadSettings() => { size: 10|20|'all' }`、`saveSettings(s)`、`getLastBackupAt() => ISO|null`、`setLastBackupAt(iso)`（keys：`steelquiz:v1:history`、`steelquiz:v1:settings`、`steelquiz:v1:lastBackupAt`；讀取用 `parseBackup` 包裝，失敗時回傳空紀錄且 `corrupted: true`，原始字串另存到 `steelquiz:v1:corrupt-<timestamp>` 不覆蓋）

畫面（單頁，`app.js` 切換 view）：
- **首頁**：總熟練「X / Y」、題庫收錄「N 個單元、Y 題」、節奏提示「距期末考還有 N 天，今天建議做 M 題」（`dailySuggestion` 為 null 時不顯示）、模式（隨機練習／只刷錯題／指定單元，單元可多選）、題數（10／20／全部，記住上次選擇）、開始鈕。有未完成回合時顯示「繼續上次的回合（剩 K 題）／放棄」。
- **作答頁**：進度「第 i / n 題」、單元名、題幹、爭議標記、選項（顯示 A、B、C…）。單選點了即送出；複選勾選後按「送出」。送出後鎖住選項、標示對錯與正解、顯示詳解（含 `explanationKind` 標籤與 disputeNote），按「下一題」。
- **結算頁**：本回合「答對 a / n」、答錯題目列表（點開看詳解）、回首頁。
- 「只刷錯題」池為空時，首頁顯示「目前沒有錯題」，不開始回合。
- `corrupted` 為 true 時首頁顯示一次提示「紀錄讀取失敗，已以空白紀錄啟動；原資料已保留」。

- [ ] **Step 1: 實作** `storage.js`、`index.html`、`style.css`、`app.js` 的上述三個畫面。每答一題就把 item 寫進當前 round 並 `saveHistory`；回合最後一題作答後寫入 `finishedAt`。

- [ ] **Step 2: 在瀏覽器驗證**：在專案根目錄起靜態伺服器（`npx http-server -p 5173 -c-1`；用 `.claude/launch.json` 給 preview_start），在 768×1024 視窗操作：
  - 完成一回合 10 題，結算分數與答錯清單正確。
  - 重新整理後首頁熟練數、紀錄仍在。
  - 回合中途重新整理 → 出現「繼續」，繼續後只出剩下的題目。
  - **快速連點同一選項兩次只記錄一筆作答**（看 localStorage 的 items 長度）。← Review Focus 5
  - 複選題少選判錯、全選對判對。
  - 「以上皆是」恆在最後。
  - 「只刷錯題」在沒有錯題時顯示提示。
  - 手動把 `steelquiz:v1:history` 改成壞 JSON 後重新整理 → 顯示提示且不當機。
  - 1024×768 橫式版面可用。

- [ ] **Step 3: Commit**：`feat(ui): home, quiz, round result`

---

### Task 9: 進度頁、背誦瀏覽、設定（備份／還原）

**Files:**
- Modify: `src/app.js`、`style.css`、`index.html`

**Interfaces:**
- Consumes: `progressSummary`、`exportBackup`、`parseBackup`、`mergeHistory`、storage 函式

畫面：
- **進度頁**：總熟練、各單元（熟練數／題數、正確率百分比，沒作答顯示「—」）、錯題清單（點開看題目、正解、詳解）、爭議題目清單（題幹、原標答案、採用答案、理由）、歷次紀錄（日期時間、模式、答對 a / n，新的在上）。
- **背誦瀏覽**：選單元 → 依題庫順序列出題目，原始選項順序，正解高亮，顯示爭議標記與詳解。不寫入任何紀錄。
- **設定頁**：「備份進度」→ 同時提供「複製備份碼」（寫入剪貼簿）與「下載備份檔」（`steel-quiz-backup-YYYY-MM-DD.json`），成功後 `setLastBackupAt(now)`。「還原」→ 貼上文字或選檔，`parseBackup` 失敗顯示「格式不正確」且不動既有紀錄；成功則 `mergeHistory` 後儲存並顯示「已合併 k 個回合」。
- 底部固定導覽：首頁／進度／瀏覽／設定。

- [ ] **Step 1: 實作** 上述畫面。
- [ ] **Step 2: 在瀏覽器驗證**：
  - 進度頁數字與 localStorage 紀錄一致；錯題點開有詳解。
  - 瀏覽模式看完回首頁，熟練數不變。
  - 複製備份碼 → 清除 localStorage → 還原 → 紀錄完整回來；再還原一次同一份 → 回合數不重複。
  - 貼入亂碼 → 顯示「格式不正確」、紀錄不變。
- [ ] **Step 3: Commit**：`feat(ui): progress, browse, backup & restore`

---

### Task 10: iPad 加入主畫面與資料保存

**Files:**
- Create: `manifest.webmanifest`、`icon-180.png`
- Modify: `index.html`、`src/app.js`、`style.css`

**Interfaces:**
- Consumes: `needsBackupReminder`、storage 函式

- [ ] **Step 1: 實作**
  - `index.html`：`<link rel="manifest">`、`<meta name="apple-mobile-web-app-capable" content="yes">`、`apple-mobile-web-app-title`「鋼鐵刷題」、`<link rel="apple-touch-icon" href="icon-180.png">`、`theme-color`、viewport `viewport-fit=cover`。
  - `manifest.webmanifest`：`name`「鋼鐵考古刷題」、`display: standalone`、`start_url: "./"`、icon。
  - `icon-180.png`：180×180 簡單圖示（純色底＋「鋼」字），用 PowerShell 的 `System.Drawing` 產生，不加相依。
  - 首次開啟引導：`navigator.standalone !== true` 且未看過（`steelquiz:v1:onboarded`）時，顯示步驟「點 Safari 分享鈕 → 加入主畫面 → 從主畫面圖示開啟」，並說明「Safari 與主畫面的紀錄是分開的，建議一開始就從主畫面使用」；可按「我知道了」略過。設定頁可再次打開這份說明。
  - 啟動時若 `navigator.storage?.persist` 存在就呼叫一次。
  - 首頁備份提醒條：`needsBackupReminder` 為 true 時顯示「已超過 3 天沒備份，點這裡備份」，點了跳設定頁。
- [ ] **Step 2: 在瀏覽器驗證**：引導在一般分頁出現、按「我知道了」後不再出現；把 `lastBackupAt` 改成 4 天前並作答一題 → 提醒條出現，備份後消失；manifest 能被瀏覽器解析（DevTools Application 或 `fetch('manifest.webmanifest').then(r=>r.json())`）。
- [ ] **Step 3: Commit**：`feat: add-to-home-screen onboarding, persistence, backup reminder`

---

### Task 11: 第一次上線（GitHub Pages）

- [ ] **Step 1: 徵得使用者同意**：說明將建立 **public** repo `eugenehung-source/steel-quiz` 並開啟 Pages，等使用者明確同意。
- [ ] **Step 2: 發佈**：`gh repo create eugenehung-source/steel-quiz --public --source . --push`；`gh api -X POST repos/eugenehung-source/steel-quiz/pages -f "source[branch]=main" -f "source[path]=/"`。
- [ ] **Step 3: 驗證**：等 Pages 建置完成，開 `https://eugenehung-source.github.io/steel-quiz/` 完成一回合；確認 Actions 測試綠燈。把網址交給使用者，附上 iPad 首次使用說明（從 Safari 開啟 → 加入主畫面 → 從圖示開啟）。

---

### Task 12: 題庫第二批（煉鋼、連鑄、軋延製程、軋延冶金）

**Files:**
- Create: `data/q-steel.js`、`data/q-cc.js`、`data/q-rolling.js`、`data/q-rollmet.js`
- Modify: `data/bank.js`、`docs/disputed.md`

- [ ] **Step 1: 寫失敗的測試**：在 `tests/bank.test.js` 加 `test('第二批單元都有題目', () => ['steel','cc','rolling','rollmet'].forEach(u => expect(BANK.some(q => q.unit === u)).toBe(true)))`。
- [ ] **Step 2: 執行確認失敗** → FAIL。
- [ ] **Step 3: 建題**：同 Task 7 Step 3 的方法。spec §5 中「99 年四.3 脫氫」「99 年四.4 冶煉渣」「AGC」「104 年五.5 RH（複選）」屬於本批。
- [ ] **Step 4: 執行確認通過**：`npx vitest run` → 全部 PASS。
- [ ] **Step 5: 更新 `docs/disputed.md`**。
- [ ] **Step 6: Commit 並 push**（上線已經同意過，此後 push 題庫更新不必再問）：`feat(bank): steel, cc, rolling, rollmet`；push 後在網站確認首頁單元數增加。

---

### Task 13: 題庫第三批（組織控制、碳鋼產品、不銹鋼、特殊合金與工模具鋼）

同 Task 12 的六個步驟，單元 `micro`、`carbon`、`stainless`、`alloy`。spec §5 的「104 年十一.2 模具鋼」屬於本批。commit：`feat(bank): micro, carbon, stainless, alloy`。

---

### Task 14: 題庫第四批（衝壓、防蝕、加熱與冷卻、能源與環保、自動化）

同 Task 12 的六個步驟，單元 `forming`、`corrosion`、`heat`、`energy`、`auto`。spec §5 的「104 年十三.6 敏化」「104 年十三.5 伽凡尼」屬於本批。Stefan-Boltzmann 公式題的選項以 `<sub>` `<sup>` 撰寫。本批完成後在 `tests/bank.test.js` 加 `test('17 個單元都有題目', …)`。commit：`feat(bank): forming, corrosion, heat, energy, auto`；目標 2026-12-16 前上線。
