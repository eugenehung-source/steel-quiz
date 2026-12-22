import { test, expect } from 'vitest'
import { BANK } from '../data/bank.js'

// 考卷原標答案（照卷面抄錄的選項文字）。題庫必須完整收錄，且 sources.marked 指向同一個選項
const PAPERS = {
  // 2020/1/8，老師批改過的答案表
  109: [
    '波來鐵', '熱膨脹儀(Dilatometer)', '球化退火', '扣件(螺絲、螺帽、螺栓…)',
    '使混凝土在承受載重前先承受足夠的壓應力，以抵禦載重時混凝土受拉', '鉻釩鋼(CrV)', '再結晶停止溫度(Tnr)', '620℃',
    '軋延階段包括再結晶與析出反應', '材料均勻塑性變形時的行為',
    '熱衝壓時的模內淬火作用使材料變態成麻田散鐵，因此強度升高', 'r 值', '氯離子', 'Icorr (腐蝕電流密度)',
    '去除加工後的橘皮效應', '硬化能', '以上皆是', '靜樑與動樑', '蓄熱式燃燒器', '廢氣帶走的熱損',
    '作為溶劑，除去鐵礦石中的雜質', '以上皆是', '硫', '1620～1720℃', '硫', '銅模', '改善鋼胚表面橫裂', '促進鋼液凝固',
    '焦爐氣', '以上皆是', '煉鐵', '雙晶變形', '以上皆是', '鎳基合金固溶熱處理後之冷卻速度只影響到材料的機械強度',
    '真空電弧重熔(Vacuum Arc Remelting)', '利用冷軋及退火處理產生特定的集合組織', '以上皆是', '以上皆是',
    '熔鑄 (melting &amp; casting)', '&gt;70%',
  ],
}

test.each(Object.keys(PAPERS).map(Number))('%i 年卷每題都收錄一次，原標答案與卷面一致', (year) => {
  const found = new Map()
  for (const q of BANK) {
    for (const s of q.sources.filter((x) => x.year === year)) {
      expect(found.has(s.ref), `${s.ref} 重複收錄（${q.id}）`).toBe(false)
      found.set(s.ref, s.marked.map((i) => q.options[i]).join('、'))
    }
  }
  PAPERS[year].forEach((text, i) => expect(found.get(`第${i + 1}題`), `第${i + 1}題`).toBe(text))
  expect(found.size).toBe(PAPERS[year].length)
})
