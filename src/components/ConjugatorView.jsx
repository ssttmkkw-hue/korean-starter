import { useMemo, useState } from 'react'
import { conjugate, irregularHint, IRREGULAR_LABEL, FORM_GROUPS } from '../utils/conjugate'
import { conjIntro, conjWordGroups, conjWordMap, irregularGuide } from '../data/conjugation'

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

function Quiz({ speak, rate }) {
  const [scope, setScope] = useState('all')
  const [item, setItem] = useState(null)
  const [shown, setShown] = useState(false)

  const pool = useMemo(() => {
    const groups = scope === 'irr' ? conjWordGroups.filter((g) => g.id.startsWith('irr-')) : conjWordGroups
    return groups.flatMap((g) => g.words)
  }, [scope])

  const next = (s = scope) => {
    const words = (s === 'irr' ? conjWordGroups.filter((g) => g.id.startsWith('irr-')) : conjWordGroups).flatMap((g) => g.words)
    const [ko, zh, t] = pick(words)
    const r = conjugate(ko, t)
    const f = pick(r.forms.filter((x) => ['present', 'past', 'present-formal', 'honor', 'future', 'because-a', 'if', 'must', 'mod-past', 'mod-adj', 'want'].includes(x.id)))
    setItem({ ko, zh, t, form: f, irr: r.irr })
    setShown(false)
  }

  return (
    <div className="cj-quiz">
      <div className="cj-quiz-head">
        <div className="cj-side-title">✍️ 变形自测（先在心里变一下，再点显示答案）</div>
        <div className="im-pills">
          {[
            { v: 'all', t: '全部词' },
            { v: 'irr', t: '只练不规则' },
          ].map((o) => (
            <button
              key={o.v}
              className={`im-pill ${scope === o.v ? 'on' : ''}`}
              onClick={() => {
                setScope(o.v)
                next(o.v)
              }}
            >
              {o.t}
            </button>
          ))}
        </div>
      </div>
      {!item ? (
        <button className="lr-btn" onClick={() => next()} disabled={!pool.length}>
          开始出题
        </button>
      ) : (
        <div className="cj-quiz-card">
          <div className="cj-quiz-q">
            <span className="cj-quiz-word">{item.ko}</span>
            <span className="cj-quiz-zh">（{item.zh}）</span>
            <span className="cj-quiz-arrow">→</span>
            <span className="cj-quiz-label">
              {item.form.label} <small>{item.form.pattern}</small>
            </span>
          </div>
          <div className="cj-quiz-a">
            {shown ? (
              <>
                <span className="cj-quiz-ans" onClick={() => speak(item.form.ko.replace('?', ''), { rate })}>
                  {item.form.ko}
                </span>
                <button className="gr-example-play" onClick={() => speak(item.form.ko.replace('?', ''), { rate })}>
                  🔊
                </button>
                {item.irr !== 'none' && <span className="cj-badge irr">{IRREGULAR_LABEL[item.irr]}</span>}
              </>
            ) : (
              <button className="lr-btn" onClick={() => setShown(true)}>
                显示答案
              </button>
            )}
            {shown && (
              <button className="lr-btn" onClick={() => setShown(false)}>
                隐藏
              </button>
            )}
            <button className="lr-btn primary" onClick={() => next()}>
              下一题 →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ConjugatorView({ speak, slow }) {
  const rate = slow ? 0.6 : 1
  const [input, setInput] = useState('돕다')
  const [typeChoice, setTypeChoice] = useState('v')
  const [error, setError] = useState('')

  const known = conjWordMap.get(input.trim())
  const type = known ? known.t : typeChoice
  const result = useMemo(() => conjugate(input, type), [input, type])

  const choose = (ko) => {
    setInput(ko)
    setError('')
  }

  const onInput = (v) => {
    setInput(v)
    const t = v.trim()
    if (!t) setError('')
    else if (t === '이다' || t === '아니다') setError('이다（是）/ 아니다（不是）有自己的特殊变化：이에요/예요、아니에요，请看"学校课程"第 1、2 课。')
    else if (!/^[가-힣]+다$/.test(t)) setError('请输入词典形，也就是以 다 结尾的词，比如 가다、먹다、예쁘다。')
    else setError('')
  }

  const hint = result ? irregularHint(result) : ''

  return (
    <div className="cj">
      <p className="sp-intro">{conjIntro}</p>

      <div className="cj-layout">
        <div className="cj-main">
          <div className="cj-input-row">
            <input
              className="sp-text cj-input"
              value={input}
              onChange={(e) => onInput(e.target.value)}
              placeholder="输入词典形，如 가다"
              lang="ko"
            />
            {!known && (
              <div className="im-pills">
                {[
                  { v: 'v', t: '动词' },
                  { v: 'a', t: '形容词' },
                ].map((o) => (
                  <button key={o.v} className={`im-pill ${typeChoice === o.v ? 'on' : ''}`} onClick={() => setTypeChoice(o.v)}>
                    {o.t}
                  </button>
                ))}
              </div>
            )}
          </div>
          {error && <div className="sp-error">{error}</div>}
          {!known && result && (
            <p className="sp-muted">这个词不在词表里，按"{type === 'v' ? '动词' : '形容词'}"推算；不规则词请对照词典确认。</p>
          )}

          {result && (
            <>
              <div className="cj-head">
                <span className="cj-head-ko" onClick={() => speak(result.dict, { rate })}>
                  {result.dict}
                </span>
                {known && <span className="cj-head-zh">{known.zh}</span>}
                <span className="cj-badge">{result.type === 'v' ? '动词' : '形容词'}</span>
                <span className={`cj-badge ${result.irr !== 'none' ? 'irr' : ''}`}>{IRREGULAR_LABEL[result.irr]}</span>
              </div>
              {hint && <div className="cj-hint">💡 {hint}</div>}

              {FORM_GROUPS.map((g) => {
                const items = result.forms.filter((f) => f.group === g.id)
                if (!items.length) return null
                return (
                  <div key={g.id} className="cj-group">
                    <div className="cj-group-title">{g.title}</div>
                    <div className="cj-grid">
                      {items.map((f) => (
                        <button key={f.id} className="cj-form" onClick={() => speak(f.ko.replace('?', ''), { rate })}>
                          <span className="cj-form-label">{f.label}</span>
                          <span className="cj-form-ko">{f.ko}</span>
                          <span className="cj-form-pat">{f.pattern} 🔊</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
              <p className="sp-muted">
                提示：吃、喝、睡、有等词的敬语有专门的说法（먹다→드세요，마시다→드세요，자다→주무세요，있다→계세요），上面按普通规则算出的是通用形态。
              </p>
            </>
          )}

          <Quiz speak={speak} rate={rate} />
        </div>

        <aside className="cj-side">
          <div className="cj-side-title">📚 点词选择</div>
          {conjWordGroups.map((g) => (
            <div key={g.id} className="cj-chip-group">
              <div className={`cj-chip-title ${g.id.startsWith('irr-') ? 'irr' : ''}`}>{g.title}</div>
              <div className="cj-chips">
                {g.words.map(([ko, zh]) => (
                  <button key={ko} className={`cj-chip ${input.trim() === ko ? 'on' : ''}`} onClick={() => choose(ko)} title={zh}>
                    {ko}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </aside>
      </div>

      <div className="cj-guide">
        <div className="cj-side-title">🧭 不规则变化速查</div>
        <div className="cj-guide-grid">
          {irregularGuide.map((g) => (
            <div key={g.id} className="cj-guide-card">
              <div className="cj-guide-title">{g.title}</div>
              <p className="cj-guide-rule">{g.rule}</p>
              {g.examples.map((e) => (
                <div key={e.ko} className="cj-guide-ex" onClick={() => choose(e.ko)}>
                  <b>{e.ko}</b> → {e.form}
                  <span>{e.note}</span>
                </div>
              ))}
              <p className="cj-guide-warn">⚠ {g.warn}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
