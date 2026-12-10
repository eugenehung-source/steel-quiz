export default [
  {
    id: 'intro-01', unit: 'intro',
    stem: '近十年來鋼鐵生產與消費量佔世界第一位是哪一個國家？',
    options: ['英國', '美國', '日本', '中國大陸'],
    answer: [3], multi: false,
    sources: [
      { year: 103, ref: '一.1', marked: [3] },
      { year: 104, ref: '一.1', marked: [3] },
    ],
    disputed: false, disputeNote: '',
    explanation: '中國大陸自 1996 年起粗鋼產量即居世界第一，近年產量與消費量都約占全球一半以上。英國、美國、日本雖然曾是鋼鐵大國，但產量早已被中國大陸大幅超越。',
    explanationKind: '原理',
  },
  {
    id: 'intro-02', unit: 'intro',
    stem: '人均用鋼分六大歷程，即萌芽期、高速成長期、低成長期、成熟期、衰退期及安定期。西元 2000 年之前已處在安定期的有哪些國家？(可複選)',
    options: ['英國', '美國', '日本', '中國大陸'],
    answer: [0, 1, 2], multi: true,
    sources: [
      { year: 103, ref: '一.2', marked: [0, 1, 2] },
      { year: 104, ref: '一.2', marked: [0, 1, 2] },
    ],
    disputed: false, disputeNote: '',
    explanation: '課程把人均用鋼量的演變分為萌芽、高速成長、低成長、成熟、衰退、安定六個歷程。依課程內容，英國、美國、日本這些先進工業國家在西元 2000 年之前人均用鋼量已趨穩定，屬於安定期。中國大陸當時仍在高速成長期，所以不選。',
    explanationKind: '課程數據',
  },
  {
    id: 'intro-03', unit: 'intro',
    stem: '近幾年來全世界工程材料年用量最大者為何？',
    options: ['鋼鐵', '水泥', '鋁材', '塑膠'],
    answer: [1], multi: false,
    sources: [
      { year: 103, ref: '一.3', marked: [1] },
      { year: 104, ref: '一.3', marked: [1] },
    ],
    disputed: false, disputeNote: '',
    explanation: '以年用量（重量）計，全世界水泥年產量約 40 億公噸，高於粗鋼的約 19 億公噸，是用量最大的工程材料。鋼鐵是用量最大的「金屬」材料，因此容易被誤選；鋁材與塑膠的年用量則遠低於兩者。',
    explanationKind: '原理',
  },
  {
    id: 'intro-04', unit: 'intro',
    stem: '鋼鐵為應用領域最深廣的材料，其原因為何？',
    options: [
      '性質具寬廣的可調性(強度由 100MPa 至 4000MPa)',
      '除強韌外，尚具有多方面優異的性質(如加工性與導磁性)',
      '價格低廉，高貴不貴',
      '以上皆是',
    ],
    answer: [3], multi: false,
    sources: [
      { year: 103, ref: '一.4', marked: [3] },
      { year: 104, ref: '一.4', marked: [3] },
    ],
    disputed: true, disputeNote: '103、104 年原題標「可複選」但紅字只標以上皆是；本題庫改為單選，答案不變。',
    explanation: '鋼鐵應用最深廣是多項因素共同造成：藉由成分與製程控制，強度可在課程所說的 100 MPa 至 4000 MPa 範圍內調整；除強韌外還兼具良好的加工性、導磁性等性質；而且原料豐富、大量生產使價格低廉。三個敘述都正確，所以答案是以上皆是。考古卷曾標可複選，考場上請留意。',
    explanationKind: '原理',
  },
]
