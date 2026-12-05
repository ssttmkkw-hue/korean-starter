// A4 打印练习纸：20 课，每课 1 页。给"字母还没认全"的阶段用——
// 所有提示都带罗马音和中文，不要求会认字。题型：跟写（描红）、看提示写、圈一圈、填空、连线。
// 每个 section：{ type, title, hint?, ...数据 }；渲染见 WorksheetSheet.jsx。
import { romanize } from '../utils/romanize.js'

// ---------- 工具 ----------
const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ']
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']

function decompose(ch) {
  const c = ch.codePointAt(0) - 0xac00
  return { cho: CHO[Math.floor(c / 588)], jung: JUNG[Math.floor((c % 588) / 28)], jong: JONG[c % 28] }
}
const compose = (cho, jung, jong = '') =>
  String.fromCodePoint(0xac00 + CHO.indexOf(cho) * 588 + JUNG.indexOf(jung) * 28 + JONG.indexOf(jong))

function shuffle(arr, seed) {
  let s = seed * 9301 + 49297
  const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
// 保证打乱后和原顺序不同（连线题不能是"一一对应"）
function shuffleDiff(arr, seed) {
  let out = shuffle(arr, seed)
  if (arr.length > 1 && out.every((x, i) => x === arr[i])) out = [...arr.slice(1), arr[0]]
  return out
}

const uniq = (arr, key) => {
  const seen = new Set()
  return arr.filter((x) => (seen.has(x[key]) ? false : (seen.add(x[key]), true)))
}

// 连线题：left 为题目侧，right 为乱序选项，ans[i] = left[i] 对应的 right 下标
function matchSection(pairs, seed, title) {
  const left = pairs.map((p) => p.left)
  const rights = pairs.map((p) => p.right)
  const rightShuffled = shuffleDiff(rights, seed)
  const ans = pairs.map((p) => rightShuffled.indexOf(p.right))
  return { type: 'match', title, left, right: rightShuffled, ans }
}

// ---------- 字母课 ----------
function letterLesson({ no, title, goal, letters, review = [], seed }) {
  const pool = uniq([...letters, ...review], 0).slice(0, 6)
  const L = letters.map(([ch, ro]) => ({ ch, ro }))
  const P = pool.map(([ch, ro]) => ({ ch, ro }))
  const allCh = P.map((x) => x.ch)

  const circleQs = shuffle(P, seed + 1)
    .slice(0, 3)
    .map((x, i) => {
      const others = shuffle(
        allCh.filter((c) => c !== x.ch),
        seed + i + 7,
      ).slice(0, 2)
      const options = shuffle([x.ch, ...others], seed + i + 13)
      return { q: `哪个读 “${x.ro}”？`, options, ans: options.indexOf(x.ch) }
    })

  // 顺序填空：把本课字母按顺序排开，挖掉其中 2 个
  const seqItems = [
    [1, L.length - 1],
    [0, 2],
  ].map(([a, b]) => {
    const parts = []
    L.forEach((x, i) => {
      if (i === a || i === b) parts.push({ blank: x.ch })
      else parts.push(x.ch)
      if (i < L.length - 1) parts.push('  ')
    })
    return { parts }
  })

  return {
    no,
    tag: '字母篇',
    title,
    goal,
    sections: [
      {
        type: 'trace',
        title: '跟写：先描灰色的字，再自己写',
        cols: 2,
        gray: 3,
        blank: 3,
        items: L.map((x) => ({ text: x.ch, label: x.ro })),
      },
      {
        type: 'write',
        title: '听音写字：看罗马音，写出字母',
        cols: 3,
        items: shuffle(P, seed + 3).map((x) => ({ prompt: x.ro, ans: x.ch })),
      },
      { type: 'circle', title: '圈一圈：圈出正确的字母', cols: 3, items: circleQs },
      { type: 'fill', title: '填空：按顺序补上缺的字母', cols: 1, items: seqItems },
      matchSection(
        shuffle(P, seed + 5)
          .slice(0, 5)
          .map((x) => ({ left: x.ch, right: x.ro })),
        seed + 9,
        '连一连：字母 ↔ 读音（在横线上写右边的 A–E）',
      ),
    ],
  }
}

// ---------- 拼读（音节）课 ----------
function syllableLesson({ no, title, goal, syllables, seed }) {
  const S = syllables.map((ch) => ({ ch, ro: romanize(ch), ...decompose(ch) }))
  const fillItems = shuffle(S, seed + 2)
    .slice(0, 6)
    .map((x) => {
      if (x.jong) {
        const base = compose(x.cho, x.jung)
        return { parts: [base, ' + ', x.jong, ' = ', { blank: x.ch }] }
      }
      return { parts: [x.cho, ' + ', x.jung, ' = ', { blank: x.ch }] }
    })
  const circleQs = shuffle(S, seed + 4)
    .slice(0, 3)
    .map((x, i) => {
      const others = shuffle(
        S.filter((y) => y.ch !== x.ch),
        seed + i + 6,
      )
        .slice(0, 2)
        .map((y) => y.ch)
      const options = shuffle([x.ch, ...others], seed + i + 11)
      return { q: `哪个读 “${x.ro}”？`, options, ans: options.indexOf(x.ch) }
    })

  return {
    no,
    tag: '拼读篇',
    title,
    goal,
    sections: [
      {
        type: 'trace',
        title: '跟写：先描灰色的字，再自己写',
        cols: 2,
        gray: 3,
        blank: 3,
        items: S.slice(0, 8).map((x) => ({ text: x.ch, label: x.ro })),
      },
      {
        type: 'write',
        title: '听音写字：看罗马音，写出音节',
        cols: 3,
        items: shuffle(S, seed + 3)
          .slice(0, 6)
          .map((x) => ({ prompt: x.ro, ans: x.ch })),
      },
      { type: 'circle', title: '圈一圈：圈出正确的音节', cols: 3, items: circleQs },
      { type: 'fill', title: '拼一拼：辅音 + 元音 = 音节（有收音时：音节 + 收音）', cols: 3, items: fillItems },
      matchSection(
        shuffle(S, seed + 5)
          .slice(0, 5)
          .map((x) => ({ left: x.ch, right: x.ro })),
        seed + 9,
        '连一连：音节 ↔ 读音（在横线上写右边的 A–E）',
      ),
    ],
  }
}

// ---------- 单词课 ----------
const blankOne = (ko, i) => {
  const chars = [...ko]
  const idx = i % 2 === 0 ? chars.length - 1 : 0
  return {
    parts: [chars.slice(0, idx).join(''), { blank: chars[idx] }, chars.slice(idx + 1).join('')].filter((p) => p !== ''),
  }
}

function wordLesson({ no, title, goal, words, seed, fill }) {
  const W = words.map(([ko, zh]) => ({ ko, zh, ro: romanize(ko) }))
  const fillCandidates = W.filter((w) => [...w.ko].length >= 2)
  const fillItems =
    fill ||
    shuffle(fillCandidates, seed + 2)
      .slice(0, 6)
      .map((w, i) => ({ ...blankOne(w.ko, i), hint: `${w.zh}（${w.ro}）` }))

  return {
    no,
    tag: '单词篇',
    title,
    goal,
    sections: [
      {
        type: 'trace',
        title: '跟写：先描灰色的词，再自己写',
        cols: 1,
        gray: 2,
        blank: 1,
        items: W.slice(0, 4).map((w) => ({ text: w.ko, label: `${w.zh}\n${w.ro}` })),
      },
      {
        type: 'write',
        title: '看中文写韩文：每个格子写一个字',
        cols: 2,
        items: shuffle(W, seed + 3)
          .slice(0, 6)
          .map((w) => ({ prompt: w.zh, hint: w.ro, ans: w.ko })),
      },
      { type: 'fill', title: '填空：补上缺的那个字', cols: 2, items: fillItems },
      matchSection(
        shuffle(W, seed + 5)
          .slice(0, 5)
          .map((w) => ({ left: w.ko, right: w.zh })),
        seed + 9,
        '连一连：韩文 ↔ 中文（在横线上写右边的 A–E）',
      ),
    ],
  }
}

// ---------- 句子课 ----------
function sentenceLesson({ no, title, goal, sentences, seed }) {
  const S = sentences.map(([ko, zh, blank]) => ({ ko, zh, blank, ro: romanize(ko) }))
  const fillItems = S.slice(0, 4).map((s) => {
    const i = s.ko.indexOf(s.blank)
    return {
      parts: [s.ko.slice(0, i), { blank: s.blank }, s.ko.slice(i + s.blank.length)].filter((p) => p !== ''),
      hint: s.zh,
    }
  })
  return {
    no,
    tag: '句子篇',
    title,
    goal,
    sections: [
      {
        type: 'trace',
        style: 'line',
        title: '跟写：先描灰色的句子，再在横线上自己写',
        cols: 1,
        items: S.slice(0, 3).map((s) => ({ text: s.ko, label: `${s.zh}\n${s.ro}` })),
      },
      {
        type: 'write',
        title: '看中文写韩文：写在横线上',
        lines: true,
        cols: 1,
        items: S.slice(3, 6).map((s) => ({ prompt: s.zh, hint: s.ro, ans: s.ko })),
      },
      { type: 'fill', title: '填空：补上缺的词', cols: 2, items: fillItems },
      matchSection(
        S.slice(0, 5).map((s) => ({ left: s.ko, right: s.zh })),
        seed + 9,
        '连一连：韩文 ↔ 中文（在横线上写右边的 A–E）',
      ),
    ],
  }
}

// ---------- 20 课 ----------
const seqFill = (rows) => rows.map((parts) => ({ parts }))

const lessons = [
  letterLesson({
    no: 1,
    title: '基本元音（上）',
    goal: '认读并写出 ㅏ ㅓ ㅗ ㅜ ㅡ ㅣ',
    seed: 1,
    letters: [['ㅏ', 'a'], ['ㅓ', 'eo'], ['ㅗ', 'o'], ['ㅜ', 'u'], ['ㅡ', 'eu'], ['ㅣ', 'i']],
  }),
  letterLesson({
    no: 2,
    title: '基本元音（下）',
    goal: '认读并写出 ㅑ ㅕ ㅛ ㅠ ㅐ ㅔ',
    seed: 2,
    letters: [['ㅑ', 'ya'], ['ㅕ', 'yeo'], ['ㅛ', 'yo'], ['ㅠ', 'yu'], ['ㅐ', 'ae'], ['ㅔ', 'e']],
  }),
  letterLesson({
    no: 3,
    title: '辅音（一）',
    goal: '认读并写出 ㄱ ㄴ ㄷ ㄹ ㅁ',
    seed: 3,
    letters: [['ㄱ', 'g / k'], ['ㄴ', 'n'], ['ㄷ', 'd / t'], ['ㄹ', 'r / l'], ['ㅁ', 'm']],
    review: [['ㅏ', 'a'], ['ㅗ', 'o']],
  }),
  letterLesson({
    no: 4,
    title: '辅音（二）',
    goal: '认读并写出 ㅂ ㅅ ㅇ ㅈ ㅎ',
    seed: 4,
    letters: [['ㅂ', 'b / p'], ['ㅅ', 's'], ['ㅇ', '不发音 / ng'], ['ㅈ', 'j'], ['ㅎ', 'h']],
    review: [['ㄱ', 'g / k']],
  }),
  letterLesson({
    no: 5,
    title: '送气音',
    goal: '认读并写出 ㅊ ㅋ ㅌ ㅍ，并和不送气音比一比',
    seed: 5,
    letters: [['ㅊ', 'ch'], ['ㅋ', 'k'], ['ㅌ', 't'], ['ㅍ', 'p']],
    review: [['ㅈ', 'j'], ['ㄱ', 'g / k']],
  }),
  syllableLesson({
    no: 6,
    title: '拼读（一）',
    goal: '辅音 + ㅏ 拼成音节：가 나 다 라 마 바 사 아 자 하',
    seed: 6,
    syllables: ['가', '나', '다', '라', '마', '바', '사', '아', '자', '하'],
  }),
  syllableLesson({
    no: 7,
    title: '拼读（二）',
    goal: '辅音分别和 ㅓ ㅗ ㅜ ㅡ ㅣ 拼成音节',
    seed: 7,
    syllables: ['거', '너', '고', '노', '구', '누', '그', '느', '기', '니'],
  }),
  letterLesson({
    no: 8,
    title: '浓音（紧音）',
    goal: '认读并写出 ㄲ ㄸ ㅃ ㅆ ㅉ',
    seed: 8,
    letters: [['ㄲ', 'kk'], ['ㄸ', 'tt'], ['ㅃ', 'pp'], ['ㅆ', 'ss'], ['ㅉ', 'jj']],
    review: [['ㄱ', 'g / k']],
  }),
  letterLesson({
    no: 9,
    title: '复合元音',
    goal: '认读并写出 ㅘ ㅝ ㅚ ㅟ ㅢ ㅒ ㅖ',
    seed: 9,
    letters: [['ㅘ', 'wa'], ['ㅝ', 'wo'], ['ㅚ', 'oe'], ['ㅟ', 'wi'], ['ㅢ', 'ui'], ['ㅒ', 'yae'], ['ㅖ', 'ye']],
  }),
  syllableLesson({
    no: 10,
    title: '收音（받침）',
    goal: '字下面的"收音"：각 간 갈 감 갑 강 밥 산',
    seed: 10,
    syllables: ['각', '간', '갈', '감', '갑', '강', '밥', '산'],
  }),
  wordLesson({
    no: 11,
    title: '打招呼与礼貌用语',
    goal: '会写 8 个最常用的招呼语',
    seed: 11,
    words: [
      ['안녕하세요', '你好'], ['감사합니다', '谢谢'], ['죄송합니다', '对不起'], ['괜찮아요', '没关系'],
      ['네', '是'], ['아니요', '不是'], ['안녕', '嗨'], ['미안해요', '抱歉'],
    ],
  }),
  wordLesson({
    no: 12,
    title: '数字（汉字词）',
    goal: '会写 1–10 的汉字词数字，用于日期、电话、价格',
    seed: 12,
    words: [
      ['일', '一 (1)'], ['이', '二 (2)'], ['삼', '三 (3)'], ['사', '四 (4)'], ['오', '五 (5)'],
      ['육', '六 (6)'], ['칠', '七 (7)'], ['팔', '八 (8)'], ['구', '九 (9)'], ['십', '十 (10)'],
    ],
    fill: seqFill([
      ['일', '  ', '이', '  ', { blank: '삼' }, '  ', '사', '  ', '오', '  ', { blank: '육' }],
      ['칠', '  ', { blank: '팔' }, '  ', '구', '  ', { blank: '십' }],
      [{ blank: '일' }, '  ', '이', '  ', '삼', '  ', { blank: '사' }],
    ]),
  }),
  wordLesson({
    no: 13,
    title: '数字（固有词）',
    goal: '会写 1–10 的固有词数字，用于数个数、年龄、时间',
    seed: 13,
    words: [
      ['하나', '一个'], ['둘', '两个'], ['셋', '三个'], ['넷', '四个'], ['다섯', '五个'],
      ['여섯', '六个'], ['일곱', '七个'], ['여덟', '八个'], ['아홉', '九个'], ['열', '十个'],
    ],
    fill: seqFill([
      ['하나', '  ', '둘', '  ', { blank: '셋' }, '  ', '넷'],
      ['다섯', '  ', { blank: '여섯' }, '  ', '일곱'],
      ['여덟', '  ', '아홉', '  ', { blank: '열' }],
    ]),
  }),
  wordLesson({
    no: 14,
    title: '家人',
    goal: '会写 10 个家庭成员称呼',
    seed: 14,
    words: [
      ['엄마', '妈妈'], ['아빠', '爸爸'], ['오빠', '哥哥（女生叫）'], ['언니', '姐姐（女生叫）'], ['형', '哥哥（男生叫）'],
      ['누나', '姐姐（男生叫）'], ['동생', '弟弟/妹妹'], ['할머니', '奶奶'], ['할아버지', '爷爷'], ['가족', '家人'],
    ],
  }),
  wordLesson({
    no: 15,
    title: '食物',
    goal: '会写 10 个常见食物',
    seed: 15,
    words: [
      ['밥', '饭'], ['빵', '面包'], ['고기', '肉'], ['김치', '泡菜'], ['과일', '水果'],
      ['라면', '泡面'], ['계란', '鸡蛋'], ['치킨', '炸鸡'], ['김밥', '紫菜包饭'], ['피자', '披萨'],
    ],
  }),
  wordLesson({
    no: 16,
    title: '水果与饮料',
    goal: '会写 10 个水果和饮料',
    seed: 16,
    words: [
      ['사과', '苹果'], ['바나나', '香蕉'], ['딸기', '草莓'], ['포도', '葡萄'], ['수박', '西瓜'],
      ['커피', '咖啡'], ['주스', '果汁'], ['우유', '牛奶'], ['맥주', '啤酒'], ['콜라', '可乐'],
    ],
  }),
  wordLesson({
    no: 17,
    title: '身体',
    goal: '会写 10 个身体部位',
    seed: 17,
    words: [
      ['머리', '头'], ['눈', '眼睛'], ['코', '鼻子'], ['입', '嘴'], ['귀', '耳朵'],
      ['손', '手'], ['발', '脚'], ['다리', '腿'], ['얼굴', '脸'], ['어깨', '肩膀'],
    ],
  }),
  wordLesson({
    no: 18,
    title: '颜色',
    goal: '会写 8 种常见颜色',
    seed: 18,
    words: [
      ['빨간색', '红色'], ['파란색', '蓝色'], ['노란색', '黄色'], ['초록색', '绿色'],
      ['검은색', '黑色'], ['흰색', '白色'], ['보라색', '紫色'], ['분홍색', '粉色'],
    ],
  }),
  wordLesson({
    no: 19,
    title: '地点',
    goal: '会写 10 个常去的地方',
    seed: 19,
    words: [
      ['학교', '学校'], ['집', '家'], ['병원', '医院'], ['식당', '餐厅'], ['공원', '公园'],
      ['시장', '市场'], ['은행', '银行'], ['역', '车站'], ['카페', '咖啡店'], ['공항', '机场'],
    ],
  }),
  sentenceLesson({
    no: 20,
    title: '第一批句子',
    goal: '会写 6 句最基础的自我介绍和日常用语',
    seed: 20,
    sentences: [
      ['저는 학생이에요.', '我是学生。', '학생'],
      ['이름이 뭐예요?', '你叫什么名字？', '이름'],
      ['만나서 반가워요.', '很高兴认识你。', '반가워요'],
      ['저는 중국 사람이에요.', '我是中国人。', '중국'],
      ['이거 얼마예요?', '这个多少钱？', '얼마'],
      ['물 주세요.', '请给我水。', '물'],
      ['화장실이 어디예요?', '洗手间在哪里？', '화장실'],
    ],
  }),
]

// 每页末尾加一块"自由练习"空格，并给每个 section 编号
export const worksheets = lessons.map((l) => ({
  ...l,
  big: l.tag === '字母篇' || l.tag === '拼读篇', // 字母/音节课用更大的格子
  sections: [
    ...l.sections,
    { type: 'free', title: '自由练习：把今天最容易忘的字，多写几遍', rows: 2 },
  ].map((s, i) => ({ ...s, no: '①②③④⑤⑥'[i] })),
}))
