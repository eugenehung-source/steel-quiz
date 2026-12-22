const SB = (n) =>
  n === 1
    ? 'q = 4.88 φ<sub>CG</sub> [θ<sub>g</sub> − θ<sub>s</sub>]'
    : `q = 4.88 φ<sub>CG</sub> [((θ<sub>g</sub>+273)/100)<sup>${n}</sup> − ((θ<sub>s</sub>+273)/100)<sup>${n}</sup>]`

export default [
  {
    id: 'heat-01', unit: 'heat',
    stem: '輻射熱量可由史蒂芬-波茲曼定律計算之，其公式為？',
    options: [SB(3), SB(4), SB(2), SB(1)],
    answer: [1], multi: false,
    sources: [
      { year: 100, ref: '十三.1', marked: [1] },
      { year: 101, ref: '十三.1', marked: [1] },
      { year: 103, ref: '十四.1', marked: [1] },
      { year: 104, ref: '十四.1', marked: [1] },
    ],
    disputed: false, disputeNote: '',
    explanation: 'Stefan-Boltzmann 定律指出輻射熱通量與絕對溫度的四次方成正比，兩物體間的輻射換熱正比於 T<sub>g</sub><sup>4</sup> − T<sub>s</sub><sup>4</sup>。公式中 θ+273 是把攝氏溫度換成絕對溫度，除以 100 只是讓數值好算（係數 4.88 φ<sub>CG</sub> 已配合調整），所以要選四次方的那一式。三次方、二次方或直接用溫差（那是對流／傳導的線性形式）都不對。',
    explanationKind: '原理',
  },
  {
    id: 'heat-02', unit: 'heat',
    stem: '加熱爐內鋼胚冷痕(Skid Mark)的產生原因是何者熱傳行為被遮蔽所造成？',
    options: ['熱傳導', '熱對流', '熱輻射', '以上皆是'],
    answer: [2], multi: false,
    sources: [
      { year: 100, ref: '十三.2', marked: [2] },
      { year: 101, ref: '十三.2', marked: [2] },
    ],
    disputed: false, disputeNote: '',
    explanation: '步進式加熱爐在 1100–1300°C 的高溫下以熱輻射為主要傳熱方式。鋼胚放在水冷的滑軌（skid）上，與滑軌接觸處下方的輻射被遮蔽，加上熱被水冷管帶走，該處溫度較低而形成冷痕（skid mark）。所以冷痕主要是熱輻射被遮蔽造成的。',
    explanationKind: '原理',
  },
  {
    id: 'heat-03', unit: 'heat',
    stem: '下列何種燃燒器具備最高效率？',
    options: ['高速燃燒器', '蓄熱式燃燒器', '富氧燃燒器', 'De-NOx 燃燒器'],
    answer: [1], multi: false,
    sources: [
      { year: 100, ref: '十三.3', marked: [1] },
      { year: 101, ref: '十三.3', marked: [1] },
      { year: 103, ref: '十四.3', marked: [1] },
      { year: 104, ref: '十四.3', marked: [1] },
      { year: 109, ref: '第19題', marked: [1] },
    ],
    disputed: false, disputeNote: '',
    explanation: '蓄熱式燃燒器（regenerative burner）成對交替運作，以蓄熱體吸收煙氣廢熱，再用來把燃燒空氣預熱到接近爐溫，排煙溫度大幅降低，因此熱效率最高。高速燃燒器著重爐內攪拌與溫度均勻，De-NOx 燃燒器著重降低 NOx 排放，富氧燃燒器雖能減少煙氣量，但整體熱回收效果不如蓄熱式。（103、104 年題幹為「具較高的熱效率」，選項相同。）',
    explanationKind: '原理',
  },
  // 原卷 (A)(D) 皆為「熱輻射與熱傳導」(p20/p31/p42/p55)，D 以「僅熱輻射」取代以免重複
  {
    id: 'heat-04', unit: 'heat',
    stem: '封盒退火爐(全氫退火爐)高溫內爐是透過何種熱傳行為將熱量傳給鋼捲？',
    options: ['熱輻射與熱傳導', '熱輻射與熱對流', '熱對流與熱傳導', '僅熱輻射'],
    answer: [1], multi: false,
    sources: [
      { year: 100, ref: '十三.4', marked: [1] },
      { year: 101, ref: '十三.4', marked: [1] },
      { year: 103, ref: '十四.4', marked: [1] },
      { year: 104, ref: '十四.4', marked: [1] },
    ],
    disputed: false, disputeNote: '',
    explanation: '封盒退火時鋼捲罩在內罩（inner cover）裡，外罩燃燒器加熱內罩，高溫內罩以熱輻射把熱傳給鋼捲；同時內罩內的保護氣體（全氫）由底部風扇強制循環，以熱對流把熱帶到鋼捲表面。氫氣熱傳導率高、對流換熱好，這正是全氫退火爐加熱快的原因，所以是熱輻射與熱對流。',
    explanationKind: '原理',
  },
  {
    id: 'heat-05', unit: 'heat',
    stem: '下列哪一階段不屬於鋼材浸水冷卻過程中的四個階段？',
    options: ['膜沸騰區', '核沸騰區', '強迫對流', '自然對流'],
    answer: [2], multi: false,
    sources: [
      { year: 100, ref: '十三.5', marked: [2] },
      { year: 101, ref: '十三.5', marked: [2] },
      { year: 103, ref: '十四.5', marked: [2] },
      { year: 104, ref: '十四.5', marked: [2] },
    ],
    disputed: false, disputeNote: '',
    explanation: '高溫鋼材浸入靜止水中時，隨表面溫度下降依序經過：膜沸騰（蒸汽膜包覆、冷卻慢）、過渡沸騰、核沸騰（氣泡劇烈生成、冷卻最快）、自然對流（表面低於沸點後以液體自然對流散熱）四個階段。浸水冷卻是靜止水，沒有外力驅動的強迫對流，所以強迫對流不屬於這四個階段。',
    explanationKind: '原理',
  },
  {
    id: 'heat-06', unit: 'heat',
    stem: '下列何者為層流冷卻過程中影響熱傳係數的因素？',
    options: ['固體表面溫度', '水溫', '水流密度', '以上皆是'],
    answer: [3], multi: false,
    sources: [
      { year: 100, ref: '十三.6', marked: [3] },
      { year: 101, ref: '十三.6', marked: [3] },
    ],
    disputed: false, disputeNote: '',
    explanation: '熱軋鋼帶出精軋後以層流冷卻（laminar cooling）控制捲取溫度，水冷熱傳係數取決於沸騰狀態：鋼帶表面溫度決定處於膜沸騰或核沸騰；水溫越低、過冷度越大，冷卻能力越強；水流密度（單位面積水量）越大，越能破壞蒸汽膜。三者都會影響熱傳係數，所以選以上皆是。',
    explanationKind: '原理',
  },
  {
    id: 'heat-07', unit: 'heat',
    stem: '加熱爐內鋼胚冷痕(Skid Mark)是由何種機構所造成？',
    options: ['靜樑與動樑', '復熱器', '進料爐門', '出料爐門'],
    answer: [0], multi: false,
    sources: [
      { year: 103, ref: '十四.2', marked: [0] },
      { year: 104, ref: '十四.2', marked: [0] },
      { year: 109, ref: '第18題', marked: [0] },
    ],
    disputed: false, disputeNote: '',
    explanation: '步進式加熱爐以水冷的靜樑（fixed beam）與動樑（walking beam）支撐並搬送鋼胚，鋼胚與樑接觸處會遮蔽下方的熱輻射，且熱被水冷管帶走，形成溫度較低的冷痕（skid mark）。復熱器是回收煙氣廢熱預熱空氣的設備，進出料爐門只影響爐口散熱，都不是冷痕的成因。',
    explanationKind: '原理',
  },
  {
    id: 'heat-08', unit: 'heat',
    stem: '水平連續退火線管冷區冷卻管與鋼帶間的熱傳行為為何？',
    options: ['對流冷卻', '輻射冷卻', '熱傳導', '以上皆是'],
    answer: [1], multi: false,
    sources: [
      { year: 103, ref: '十四.6', marked: [1] },
      { year: 104, ref: '十四.6', marked: [1] },
    ],
    disputed: false, disputeNote: '',
    explanation: '連續退火線的管冷區（tube cooling）是在鋼帶兩側配置內部通冷卻介質的冷卻管，冷卻管與鋼帶並不接觸，中間隔著保護氣體，高溫鋼帶主要以熱輻射把熱傳給溫度較低的冷卻管，因此屬於輻射冷卻。若是噴吹保護氣體的氣冷區（gas jet cooling）才以對流為主。',
    explanationKind: '原理',
  },
  {
    id: 'heat-09', unit: 'heat',
    stem: '提升復熱器的熱效率，是為了降低哪一種熱損？',
    options: ['冷卻水帶走的熱損', '廢氣帶走的熱損', '爐殼表面散失的熱損', '以上皆非'],
    answer: [1], multi: false,
    sources: [
      { year: 109, ref: '第20題', marked: [1] },
    ],
    disputed: false, disputeNote: '',
    explanation: '復熱器（recuperator）裝在加熱爐煙道，用高溫廢氣預熱燃燒空氣。復熱器效率愈高，廢氣排出時的溫度愈低、帶走的熱愈少，這通常也是加熱爐最大的一項熱損。冷卻水熱損要靠爐樑保溫改善，爐殼散熱要靠耐火與隔熱材料改善。',
    explanationKind: '原理',
  },
]
