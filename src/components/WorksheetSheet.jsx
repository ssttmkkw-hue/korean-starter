// 一张 A4 练习纸。answers=true 时把答案用红字填进格子（答案页）。
const chars = (s) => [...s].filter((c) => c !== ' ')

function Boxes({ text, show, gray }) {
  return (
    <span className="ws-boxes">
      {chars(text).map((c, i) => (
        <i key={i} className={`ws-box ${gray ? 'gray' : ''} ${show ? 'ans' : ''}`}>
          {gray || show ? c : ''}
        </i>
      ))}
    </span>
  )
}

function Label({ text }) {
  const [a, b] = text.split('\n')
  return (
    <span className="ws-label">
      {a}
      {b && <small>{b}</small>}
    </span>
  )
}

function Section({ s, answers }) {
  return (
    <section className="ws-section">
      <h3>
        <b>{s.no}</b> {s.title}
      </h3>

      {s.type === 'trace' && s.style === 'line' && (
        <div className="ws-grid cols1">
          {s.items.map((it, i) => (
            <div key={i} className="ws-trace-line">
              <Label text={it.label} />
              <div className="ws-gray-line">{it.text}</div>
              <div className="ws-rule" />
            </div>
          ))}
        </div>
      )}

      {s.type === 'trace' && s.style !== 'line' && (
        <div className={`ws-grid cols${s.cols}`}>
          {s.items.map((it, i) => (
            <div key={i} className="ws-trace">
              <Label text={it.label} />
              {Array.from({ length: s.gray }).map((_, k) => (
                <Boxes key={`g${k}`} text={it.text} gray />
              ))}
              {Array.from({ length: s.blank }).map((_, k) => (
                <Boxes key={`b${k}`} text={it.text} />
              ))}
            </div>
          ))}
        </div>
      )}

      {s.type === 'write' && (
        <div className={`ws-grid cols${s.cols}`}>
          {s.items.map((it, i) => (
            <div key={i} className={`ws-write ${s.lines ? 'lines' : ''}`}>
              <span className="ws-q">
                {it.prompt}
                {it.hint && <small>{it.hint}</small>}
              </span>
              {s.lines ? (
                <span className="ws-rule">{answers && <b className="ws-red">{it.ans}</b>}</span>
              ) : (
                <Boxes text={it.ans} show={answers} />
              )}
            </div>
          ))}
        </div>
      )}

      {s.type === 'fill' && (
        <div className={`ws-grid cols${s.cols}`}>
          {s.items.map((it, i) => (
            <div key={i} className="ws-fill">
              <span className="ws-n">{i + 1}</span>
              {it.parts.map((p, k) =>
                typeof p === 'string' ? (
                  <span key={k} className="ws-t">
                    {p}
                  </span>
                ) : (
                  <Boxes key={k} text={p.blank} show={answers} />
                ),
              )}
              {it.hint && <small className="ws-hint">{it.hint}</small>}
            </div>
          ))}
        </div>
      )}

      {s.type === 'circle' && (
        <div className={`ws-grid cols${s.cols}`}>
          {s.items.map((it, i) => (
            <div key={i} className="ws-circle">
              <div className="ws-q">
                {i + 1}. {it.q}
              </div>
              <div className="ws-opts">
                {it.options.map((o, k) => (
                  <span key={k} className={`ws-opt ${answers && k === it.ans ? 'on' : ''}`}>
                    {o}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {s.type === 'free' && (
        <div className="ws-free">
          {Array.from({ length: s.rows }).map((_, r) => (
            <div key={r} className="ws-boxes">
              {Array.from({ length: s.perRow || 15 }).map((__, k) => (
                <i key={k} className="ws-box" />
              ))}
            </div>
          ))}
        </div>
      )}

      {s.type === 'match' && (
        <div className="ws-match">
          <div className="ws-col">
            {s.left.map((l, i) => (
              <div key={i} className="ws-m-row">
                <b>{i + 1}</b>
                <span className="ws-ko">{l}</span>
                <i className="ws-blank">{answers && <span className="ws-red">{'ABCDE'[s.ans[i]]}</span>}</i>
              </div>
            ))}
          </div>
          <div className="ws-col">
            {s.right.map((r, i) => (
              <div key={i} className="ws-m-row">
                <b>{'ABCDE'[i]}</b>
                <span className="ws-zh">{r}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

export default function WorksheetSheet({ sheet, answers = false }) {
  return (
    <div className={`ws-sheet ${sheet.big ? 'big' : ''}`}>
      <header className="ws-head">
        <div>
          <div className="ws-title">
            한글 쓰기 연습 <span>· 第 {sheet.no} 课 · {sheet.title}</span>
          </div>
          <div className="ws-goal">
            <em>{sheet.tag}</em> 目标：{sheet.goal}
            {answers && <strong className="ws-red"> 【答案页】</strong>}
          </div>
        </div>
        <div className="ws-meta">
          姓名 <i /> 日期 <i />
        </div>
      </header>
      {sheet.sections.map((s) => (
        <Section key={s.no} s={s} answers={answers} />
      ))}
      <footer className="ws-foot">
        <span>做法：跟写 → 看提示写 → 填空 → 连线；写完对照答案页，错的字再写 3 遍。</span>
        <span>
          {sheet.no} / 20
        </span>
      </footer>
    </div>
  )
}
