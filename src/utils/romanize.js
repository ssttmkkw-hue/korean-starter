// 韩文 → 罗马音（国立国语院 2000 方案 RR，按实际发音：连音、收音中和、鼻音化、流音化、送气化、腭化）。
// 浓音化（如 학교 [학꾜]）按 RR 规定不标出，所以 학교 → hakgyo。
// 只处理一个词内的音变，空格 / 标点两侧不连音。

const CHO = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h']
const CHO_JAMO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
const JUNG = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i']
const JONG_JAMO = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']

// 复合收音拆成 [前, 后]
const DOUBLE = {
  ㄳ: ['ㄱ', 'ㅅ'], ㄵ: ['ㄴ', 'ㅈ'], ㄶ: ['ㄴ', 'ㅎ'], ㄺ: ['ㄹ', 'ㄱ'], ㄻ: ['ㄹ', 'ㅁ'], ㄼ: ['ㄹ', 'ㅂ'],
  ㄽ: ['ㄹ', 'ㅅ'], ㄾ: ['ㄹ', 'ㅌ'], ㄿ: ['ㄹ', 'ㅍ'], ㅀ: ['ㄹ', 'ㅎ'], ㅄ: ['ㅂ', 'ㅅ'],
}
// 收音中和（词尾 / 辅音前）
const NEUTRAL = {
  ㄱ: 'ㄱ', ㄲ: 'ㄱ', ㅋ: 'ㄱ', ㄴ: 'ㄴ', ㄷ: 'ㄷ', ㅅ: 'ㄷ', ㅆ: 'ㄷ', ㅈ: 'ㄷ', ㅊ: 'ㄷ', ㅌ: 'ㄷ', ㅎ: 'ㄷ',
  ㄹ: 'ㄹ', ㅁ: 'ㅁ', ㅂ: 'ㅂ', ㅍ: 'ㅂ', ㅇ: 'ㅇ',
}
const FINAL_RO = { ㄱ: 'k', ㄴ: 'n', ㄷ: 't', ㄹ: 'l', ㅁ: 'm', ㅂ: 'p', ㅇ: 'ng' }
// 辅音（初声 jamo）→ 罗马音
const ONSET_RO = Object.fromEntries(CHO_JAMO.map((j, i) => [j, CHO[i]]))
const ASPIRATE = { ㄱ: 'ㅋ', ㄷ: 'ㅌ', ㅂ: 'ㅍ', ㅈ: 'ㅊ' }

function toSyllables(word) {
  return [...word].map((ch) => {
    const code = ch.codePointAt(0)
    if (code < 0xac00 || code > 0xd7a3) return { raw: ch }
    const o = code - 0xac00
    return {
      cho: CHO_JAMO[Math.floor(o / 588)],
      jung: JUNG[Math.floor((o % 588) / 28)],
      jong: JONG_JAMO[o % 28],
    }
  })
}

function romanizeWord(word) {
  const syl = toSyllables(word)
  let out = ''
  let jongPrev = ''
  for (let i = 0; i < syl.length; i++) {
    const s = syl[i]
    if (s.raw !== undefined) {
      out += s.raw
      jongPrev = ''
      continue
    }
    const next = syl[i + 1] && syl[i + 1].raw === undefined ? syl[i + 1] : null
    let onset = s.cho
    // 前一个音节留下的"移过来的收音"在上一轮已经写进 syl[i].cho
    let jongStr = ''
    let jong = s.jong

    if (jong && next) {
      const parts = DOUBLE[jong]
      const first = parts ? parts[0] : jong
      const second = parts ? parts[1] : null

      if (next.cho === 'ㅇ') {
        // 连音：收音（或复合收音的后半）移到下一个音节做初声
        if (jong === 'ㅇ') {
          jongStr = 'ng'
        } else if (parts) {
          jongStr = FINAL_RO[NEUTRAL[first]] || ''
          next.cho = second === 'ㅎ' ? 'ㅇ' : second
        } else if (jong === 'ㅎ') {
          jongStr = ''
        } else {
          // ㄷ/ㅌ + 이 → 腭化 지/치（같이、해돋이）
          if ((jong === 'ㄷ' || jong === 'ㅌ') && next.jung === 'i') next.cho = jong === 'ㄷ' ? 'ㅈ' : 'ㅊ'
          else next.cho = jong
        }
      } else {
        // 后面是辅音：先中和
        let f = NEUTRAL[first] || first
        let nextCho = next.cho
        // ㄺ 在 ㄱ 前读 ㄹ（읽고），其余读 ㄱ
        if (jong === 'ㄺ') f = nextCho === 'ㄱ' ? 'ㄹ' : 'ㄱ'
        if (jong === 'ㄼ' || jong === 'ㄽ' || jong === 'ㄾ') f = 'ㄹ'
        if (jong === 'ㄻ') f = 'ㅁ'
        if (jong === 'ㄿ') f = 'ㅂ'
        // ㅎ 参与送气（좋다、많다、싫다、놓고、않고）
        if (second === 'ㅎ' || jong === 'ㅎ') {
          if (ASPIRATE[nextCho]) {
            next.cho = ASPIRATE[nextCho]
            nextCho = next.cho
            f = second === 'ㅎ' ? NEUTRAL[first] : ''
            if (jong === 'ㅎ') f = ''
          }
        }
        // 鼻音化
        if (['ㄴ', 'ㅁ'].includes(nextCho) && ['ㄱ', 'ㄷ', 'ㅂ'].includes(f)) f = { ㄱ: 'ㅇ', ㄷ: 'ㄴ', ㅂ: 'ㅁ' }[f]
        // ㄱ ㄷ ㅂ + ㄹ → 鼻音 + ㄴ（독립 → 동닙）
        if (nextCho === 'ㄹ' && ['ㄱ', 'ㄷ', 'ㅂ'].includes(f)) {
          f = { ㄱ: 'ㅇ', ㄷ: 'ㄴ', ㅂ: 'ㅁ' }[f]
          next.cho = 'ㄴ'
        } else if (nextCho === 'ㄹ' && ['ㅁ', 'ㅇ'].includes(f)) {
          next.cho = 'ㄴ'
        } else if (nextCho === 'ㄹ' && f === 'ㄴ') {
          f = 'ㄹ' // 신라 → 실라
        } else if (nextCho === 'ㄴ' && f === 'ㄹ') {
          next.cho = 'ㄹ' // 설날 → 설랄
        }
        jongStr = f ? FINAL_RO[f] : ''
      }
    } else if (jong) {
      // 词尾 / 后面不是韩文
      const parts = DOUBLE[jong]
      const f = parts ? (jong === 'ㄺ' ? 'ㄱ' : jong === 'ㄼ' || jong === 'ㄽ' || jong === 'ㄾ' || jong === 'ㅀ' ? 'ㄹ' : jong === 'ㄻ' ? 'ㅁ' : jong === 'ㄿ' ? 'ㅂ' : NEUTRAL[parts[0]]) : NEUTRAL[jong]
      jongStr = FINAL_RO[f]
    }

    let on = ONSET_RO[onset] ?? ''
    if (on === 'r' && jongPrev === 'l') on = 'l'
    out += on + s.jung + jongStr
    jongPrev = jongStr.slice(-1)
  }
  return out
}

export function romanize(text) {
  return String(text)
    .normalize('NFC')
    .split(/([^가-힣]+)/)
    .map((part, i) => (i % 2 === 0 && part ? romanizeWord(part) : part))
    .join('')
}

// 给课程数据补上 ro 字段：已有的不覆盖
export function fillRo(obj) {
  if (Array.isArray(obj)) return obj.map(fillRo)
  if (obj && typeof obj === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(obj)) out[k] = fillRo(v)
    if (typeof out.ko === 'string' && out.ro === undefined && /[가-힣]/.test(out.ko)) out.ro = romanize(out.ko)
    return out
  }
  return obj
}
