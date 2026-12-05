// 韩语动词 / 形容词变形：输入词典形（가다），算出常用词尾的形态。
// 只处理规则变化 + ㅂ ㄷ ㅅ ㅎ 르 ㅡ ㄹ 不规则 + 하다；이다/아니다 和敬语特殊词（드시다、계시다）不在此处理。

const BASE = 0xac00

// 中声 index
const V = { ㅏ: 0, ㅐ: 1, ㅑ: 2, ㅒ: 3, ㅓ: 4, ㅕ: 6, ㅗ: 8, ㅘ: 9, ㅙ: 10, ㅚ: 11, ㅜ: 13, ㅝ: 14, ㅟ: 16, ㅡ: 18, ㅣ: 20 }
// 终声 index
const J = { none: 0, ㄴ: 4, ㄷ: 7, ㄹ: 8, ㅂ: 17, ㅅ: 19, ㅆ: 20, ㅎ: 27 }

function parse(ch) {
  const code = ch.codePointAt(0)
  if (code < BASE || code > 0xd7a3) return null
  const o = code - BASE
  return { c: Math.floor(o / 588), v: Math.floor((o % 588) / 28), j: o % 28 }
}
const make = ({ c, v, j }) => String.fromCharCode(BASE + (c * 21 + v) * 28 + j)

const last = (s) => [...s].at(-1)
const init = (s) => [...s].slice(0, -1).join('')
const setLast = (s, fn) => {
  const p = parse(last(s))
  return init(s) + make(fn({ ...p }))
}
const addJong = (s, j) => setLast(s, (p) => ({ ...p, j }))
const dropJong = (s) => setLast(s, (p) => ({ ...p, j: 0 }))
const jongOf = (s) => parse(last(s))?.j ?? 0
const vowelOf = (s) => parse(last(s))?.v ?? -1

// ---------- 不规则判定 ----------
const B_VERBS = new Set(['돕', '곱', '눕', '굽', '줍'])
const B_REGULAR = new Set(['입', '잡', '좁', '씹', '접', '뽑', '업', '꼽', '집', '넓', '곱씹'])
const D_VERBS = new Set(['듣', '걷', '묻', '싣', '깨닫', '일컫'])
const S_VERBS = new Set(['낫', '짓', '붓', '잇', '긋', '젓'])
const REU_AS_EU = new Set(['따르', '치르', '들르', '다다르'])

export function detectIrregular(dict, type) {
  const stem = dict.slice(0, -1)
  if (dict.endsWith('하다')) return 'none'
  if (D_VERBS.has(stem) && type === 'v') return 'ㄷ'
  if (S_VERBS.has(stem)) return 'ㅅ'
  if (stem.endsWith('르') && stem.length >= 2 && !REU_AS_EU.has(stem)) return '르'
  if (type === 'a' && /(랗|갛|맣|얗|렇|떻)$/.test(stem)) return 'ㅎ'
  if (B_VERBS.has(stem) && type === 'v') return 'ㅂ'
  if (type === 'a' && jongOf(stem) === J.ㅂ && !B_REGULAR.has(stem)) return 'ㅂ'
  if (jongOf(stem) === J.none && last(stem) && parse(last(stem))?.v === V.ㅡ) return 'ㅡ'
  return 'none'
}

export const IRREGULAR_LABEL = {
  none: '规则变化',
  ㅂ: 'ㅂ 不规则',
  ㄷ: 'ㄷ 不规则',
  ㅅ: 'ㅅ 不规则',
  ㅎ: 'ㅎ 不规则',
  르: '르 不规则',
  ㅡ: 'ㅡ 脱落',
}

// ---------- 词干描述 ----------
// plain：接辅音开头的词尾（고、지만、습니다…）用的词干
// eu：接 (으)- 类词尾（세요、니까、면、ㄹ、ㄴ）用的词干，euKind 决定要不要加 으：V 元音结尾 / C 辅音结尾 / L ㄹ 结尾
// aeo：接 아/어 后已经缩合好的形态（가 → 가，오 → 와，듣 → 들어）
function describe(dict, type, irrOverride) {
  const stem = dict.slice(0, -1)
  const irr = irrOverride ?? detectIrregular(dict, type)
  const kindOf = (s) => (jongOf(s) === J.none ? 'V' : jongOf(s) === J.ㄹ ? 'L' : 'C')
  const harmony = (s) => ([V.ㅏ, V.ㅗ].includes(vowelOf(s)) ? '아' : '어')

  const d = { stem, irr, plain: stem, plainKind: kindOf(stem), eu: stem, euKind: kindOf(stem), aeo: '' }

  if (stem.endsWith('하') && jongOf(stem) === 0) {
    d.aeo = init(stem) + '해'
    return d
  }

  switch (irr) {
    case 'ㅂ': {
      const base = dropJong(stem)
      d.aeo = base + (['돕', '곱'].includes(stem) ? '와' : '워')
      d.eu = base + '우'
      d.euKind = 'V'
      break
    }
    case 'ㄷ': {
      d.eu = setLast(stem, (p) => ({ ...p, j: J.ㄹ }))
      d.euKind = 'C'
      d.aeo = d.eu + harmony(d.eu)
      break
    }
    case 'ㅅ': {
      const base = dropJong(stem)
      d.eu = base
      d.euKind = 'C'
      d.aeo = base + harmony(base)
      break
    }
    case 'ㅎ': {
      const base = dropJong(stem)
      d.eu = base
      d.euKind = 'V'
      d.aeo = setLast(base, (p) => ({ ...p, v: { 0: 1, 4: 1, 2: 3 }[p.v] ?? p.v }))
      break
    }
    case '르': {
      const prev = init(stem)
      const pv = vowelOf(prev)
      d.aeo = addJong(prev, J.ㄹ) + ([V.ㅏ, V.ㅗ].includes(pv) ? '라' : '러')
      break
    }
    case 'ㅡ': {
      const prev = init(stem)
      if (!prev) {
        d.aeo = setLast(stem, (p) => ({ ...p, v: V.ㅓ }))
      } else {
        d.aeo = prev + setLast(last(stem), (p) => ({ ...p, v: [V.ㅏ, V.ㅗ].includes(vowelOf(prev)) ? V.ㅏ : V.ㅓ }))
      }
      break
    }
    default:
      d.aeo = contractRegular(stem)
  }
  return d
}

function contractRegular(stem) {
  const p = parse(last(stem))
  if (!p) return stem + '어'
  if (p.j !== J.none) return stem + ([V.ㅏ, V.ㅗ].includes(p.v) ? '아' : '어')
  switch (p.v) {
    case V.ㅏ:
    case V.ㅓ:
    case V.ㅕ:
    case 1: // ㅐ
    case 5: // ㅔ
      return stem
    case V.ㅗ:
      return setLast(stem, (q) => ({ ...q, v: V.ㅘ }))
    case V.ㅜ:
      return setLast(stem, (q) => ({ ...q, v: V.ㅝ }))
    case V.ㅣ:
      return setLast(stem, (q) => ({ ...q, v: V.ㅕ }))
    case V.ㅚ:
      return setLast(stem, (q) => ({ ...q, v: V.ㅙ }))
    default:
      return stem + '어'
  }
}

// ---------- 词尾拼接 ----------
const dropL = (s) => dropJong(s)

function joinEu(d, kind, which) {
  const s = d.eu
  const k = d.euKind
  switch (which) {
    case 'sae': // -(으)세요
      return k === 'V' ? s + '세요' : k === 'L' ? dropL(s) + '세요' : s + '으세요'
    case 'nikka': // -(으)니까
      return k === 'V' ? s + '니까' : k === 'L' ? dropL(s) + '니까' : s + '으니까'
    case 'myeon': // -(으)면
      return k === 'V' ? s + '면' : k === 'L' ? s + '면' : s + '으면'
    case 'rl': // -(으)ㄹ
      return k === 'V' ? addJong(s, J.ㄹ) : k === 'L' ? s : s + '을'
    case 'n': // -(으)ㄴ
      return k === 'V' ? addJong(s, J.ㄴ) : k === 'L' ? addJong(dropL(s), J.ㄴ) : s + '은'
    default:
      return s
  }
}

function joinBnida(d) {
  const s = d.plain
  return d.plainKind === 'V' ? addJong(s, J.ㅂ) + '니다' : d.plainKind === 'L' ? addJong(dropL(s), J.ㅂ) + '니다' : s + '습니다'
}

const pastStem = (aeo) => addJong(aeo, J.ㅆ)

// 名词 + 하다 的动词，否定要拆开说：공부 안 해요
const NOT_NOUN_HADA = /(아|어|워|여)하다$/

export const FORM_GROUPS = [
  { id: 'basic', title: '基础时态' },
  { id: 'grammar', title: '常用语法' },
  { id: 'link', title: '连接' },
  { id: 'modify', title: '修饰名词' },
]

// type: 'v' 动词 / 'a' 形容词
export function conjugate(dict, type = 'v', irrOverride) {
  const word = String(dict).trim().normalize('NFC')
  if (!/^[가-힣]+다$/.test(word)) return null
  if (word === '이다' || word === '아니다') return null
  const d = describe(word, type, irrOverride)
  const A = d.aeo
  const P = pastStem(A)
  const verb = type === 'v'
  const isHada = word.endsWith('하다')
  const nounHada = isHada && word.length > 2 && !NOT_NOUN_HADA.test(word)

  const forms = []
  const add = (group, id, label, pattern, ko, only) => {
    if (only === 'v' && !verb) return
    if (only === 'a' && verb) return
    forms.push({ group, id, label, pattern, ko })
  }

  const negHaeyo = nounHada ? `${word.slice(0, -2)} 안 해요` : `안 ${A}요`

  add('basic', 'present', '现在（해요体）', '-아/어요', `${A}요`)
  add('basic', 'present-formal', '现在（합니다体）', '-ㅂ/습니다', joinBnida(d))
  add('basic', 'past', '过去（해요体）', '-았/었어요', `${P}어요`)
  add('basic', 'past-formal', '过去（합니다体）', '-았/었습니다', `${P}습니다`)
  add('basic', 'future', '将来 / 打算', '-(으)ㄹ 거예요', `${joinEu(d, null, 'rl')} 거예요`)
  add('basic', 'neg-an', '否定（短）', '안 + 해요体', negHaeyo)
  add('basic', 'neg-long', '否定（长）', '-지 않아요', `${d.plain}지 않아요`)

  add('grammar', 'want', '想要……', '-고 싶어요', `${d.plain}고 싶어요`, 'v')
  add('grammar', 'honor', '请……（敬语）', '-(으)세요', joinEu(d, null, 'sae'))
  add('grammar', 'dont', '请不要……', '-지 마세요', `${d.plain}지 마세요`, 'v')
  add('grammar', 'please', '请帮我……', '-아/어 주세요', `${A} 주세요`, 'v')
  add('grammar', 'shall', '……好吗？（提议）', '-(으)ㄹ까요?', `${joinEu(d, null, 'rl')}까요?`, 'v')
  add('grammar', 'can', '能 / 会……', '-(으)ㄹ 수 있어요', `${joinEu(d, null, 'rl')} 수 있어요`, 'v')
  add('grammar', 'must', '必须……', '-아/어야 해요', `${A}야 해요`)
  add('grammar', 'may', '可以……', '-아/어도 돼요', `${A}도 돼요`)

  add('link', 'and', '……并且 / 然后', '-고', `${d.plain}고`)
  add('link', 'but', '……但是', '-지만', `${d.plain}지만`)
  add('link', 'because-a', '因为 / 所以', '-아/어서', `${A}서`)
  add('link', 'because-n', '因为（常接请求）', '-(으)니까', joinEu(d, null, 'nikka'))
  add('link', 'if', '如果……', '-(으)면', joinEu(d, null, 'myeon'))

  if (verb) {
    const nowMod = d.plainKind === 'L' ? dropL(d.plain) + '는' : d.plain + '는'
    add('modify', 'mod-now', '……的（现在）', '-는', nowMod)
    add('modify', 'mod-past', '……的（过去）', '-(으)ㄴ', joinEu(d, null, 'n'))
  } else {
    const adjMod = /(있|없)다$/.test(word) ? d.plain + '는' : joinEu(d, null, 'n')
    add('modify', 'mod-adj', '……的（修饰名词）', '-(으)ㄴ', adjMod)
  }

  return { dict: word, type, irr: d.irr, stem: d.stem, forms }
}

// 变化要点：给不规则词一句话说明
export function irregularHint(result) {
  const { irr, stem, dict } = result
  const A = result.forms.find((f) => f.id === 'present')?.ko.replace(/요$/, '')
  const rl = result.forms.find((f) => f.id === 'honor')?.ko
  switch (irr) {
    case 'ㅂ':
      return `ㅂ 不规则：词干 ${stem} 的 ㅂ 在元音前变成 우/오（${A}、${rl}），但接辅音（${result.forms.find((f) => f.id === 'present-formal')?.ko}）不变。`
    case 'ㄷ':
      return `ㄷ 不规则：词干 ${stem} 的 ㄷ 在元音前变成 ㄹ（${A}、${rl}），接辅音不变。`
    case 'ㅅ':
      return `ㅅ 不规则：词干 ${stem} 的 ㅅ 在元音前脱落（${A}、${rl}），接辅音不变。`
    case 'ㅎ':
      return `ㅎ 不规则：${stem} 的 ㅎ 在元音前脱落，而且 -아/어 会和前面的元音合成 ㅐ（${A}）。`
    case '르':
      return `르 不规则：接 아/어 时 르 的 ㅡ 脱落，前一个字加 ㄹ（${dict} → ${A}）。`
    case 'ㅡ':
      return `ㅡ 脱落：词干最后的 ㅡ 在 아/어 前脱落（${dict} → ${A}）。`
    default:
      if (dict.endsWith('하다')) return '하다 类：接 아/어 时变成 해（합니다 / 해요 / 했어요），其余规则变化。'
      if (jongOf(stem) === J.ㄹ)
        return 'ㄹ 收音词干：接 ㄴ、ㅂ、ㅅ 开头的词尾时 ㄹ 脱落（사세요、삽니다、사는）。'
      return ''
  }
}
