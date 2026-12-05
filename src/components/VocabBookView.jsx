import { useEffect, useMemo, useRef, useState } from 'react'
import { romanize } from '../utils/romanize'
import {
  useVocab,
  dueWords,
  nextDue,
  gradeWord,
  removeWord,
  addWord,
  clearAll,
  importWords,
  exportJson,
  BOX_DAYS,
} from '../utils/vocabBook'

const DAY = 86400000
const BOX_NAME = ['新词', '1天', '3天', '7天', '14天', '30天']

function fmtDue(ts) {
  const diff = ts - Date.now()
  if (diff <= 0) return '现在'
  if (diff < 3600000) return `${Math.ceil(diff / 60000)} 分钟后`
  if (diff < DAY) return `${Math.ceil(diff / 3600000)} 小时后`
  return `${Math.ceil(diff / DAY)} 天后`
}

// 评分后的下次间隔提示
function hint(w, grade) {
  if (grade === 'forget') return '10 分钟后'
  const box = grade === 'know' ? Math.min(w.box + 1, BOX_DAYS.length - 1) : Math.max(w.box, 1)
  return `${BOX_DAYS[box]} 天后`
}

function ReviewPane({ queue, speak, slow, onExit }) {
  const [idx, setIdx] = useState(0)
  const [shown, setShown] = useState(false)
  const [stats, setStats] = useState({ know: 0, fuzzy: 0, forget: 0 })
  const [retry, setRetry] = useState([]) // 忘了的词本轮结束前再来一遍
  const rate = slow ? 0.6 : 1
  const cur = idx < queue.length ? queue[idx] : retry[idx - queue.length]
  const total = queue.length + retry.length

  useEffect(() => {
    if (cur) speak(cur.ko, { rate })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur?.ko, idx])

  const grade = (g) => {
    if (!cur) return
    // 重做轮的评分也记录，但只有首轮影响统计
    const first = idx < queue.length
    gradeWord(cur.ko, g)
    if (first) {
      setStats((s) => ({ ...s, [g]: s[g] + 1 }))
      if (g === 'forget') setRetry((r) => [...r, cur])
    }
    setShown(false)
    setIdx((i) => i + 1)
  }

  const gradeRef = useRef(grade)
  gradeRef.current = grade
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        setShown(true)
      } else if (shown && e.key === '1') gradeRef.current('know')
      else if (shown && e.key === '2') gradeRef.current('fuzzy')
      else if (shown && e.key === '3') gradeRef.current('forget')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shown])

  if (!cur) {
    return (
      <div className="vb-done">
        <div className="vb-done-title">🎉 本轮复习完成</div>
        <div className="vb-done-stats">
          记得 {stats.know} · 模糊 {stats.fuzzy} · 忘了 {stats.forget}
        </div>
        <button className="vb-btn primary" onClick={onExit}>
          返回生词本
        </button>
      </div>
    )
  }

  return (
    <div className="vb-review">
      <div className="vb-progress">
        <div className="vb-progress-bar" style={{ width: `${(idx / total) * 100}%` }} />
        <span>
          {idx + 1} / {total}
          {idx >= queue.length && '（重做忘了的词）'}
        </span>
      </div>
      <div className="vb-card">
        <div className="vb-card-ko" onClick={() => speak(cur.ko, { rate })} title="点击朗读">
          {cur.ko}
        </div>
        {cur.src && <div className="vb-card-src">{cur.src}</div>}
        {!shown ? (
          <button className="vb-btn primary" onClick={() => setShown(true)}>
            👁 显示答案（空格）
          </button>
        ) : (
          <div className="vb-answer">
            {cur.ro && <div className="vb-ro">{cur.ro}</div>}
            <div className="vb-zh">{cur.zh || '（没有释义）'}</div>
            {cur.ex && (
              <button className="vb-ex" onClick={() => speak(cur.ex[0], { rate })}>
                <span>🔊 {cur.ex[0]}</span>
                <span className="vb-ex-zh">{cur.ex[1]}</span>
              </button>
            )}
            <div className="vb-grades">
              <button className="vb-btn forget" onClick={() => grade('forget')}>
                😵 忘了 <small>{hint(cur, 'forget')} · 3</small>
              </button>
              <button className="vb-btn fuzzy" onClick={() => grade('fuzzy')}>
                🤔 模糊 <small>{hint(cur, 'fuzzy')} · 2</small>
              </button>
              <button className="vb-btn know" onClick={() => grade('know')}>
                😊 记得 <small>{hint(cur, 'know')} · 1</small>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function AddForm() {
  const [ko, setKo] = useState('')
  const [zh, setZh] = useState('')
  const [exKo, setExKo] = useState('')
  const [exZh, setExZh] = useState('')
  const [msg, setMsg] = useState('')

  const submit = (e) => {
    e.preventDefault()
    const k = ko.trim()
    if (!k) return
    if (!/[가-힣]/.test(k)) {
      setMsg('请输入韩文单词或句子')
      return
    }
    addWord({
      ko: k,
      zh: zh.trim(),
      ro: romanize(k),
      ex: exKo.trim() ? [exKo.trim(), exZh.trim()] : null,
      src: '手动添加',
    })
    setKo('')
    setZh('')
    setExKo('')
    setExZh('')
    setMsg(`已加入：${k}`)
  }

  return (
    <form className="vb-add" onSubmit={submit}>
      <div className="vb-add-row">
        <input value={ko} onChange={(e) => setKo(e.target.value)} placeholder="韩文（如 보고 싶다）" />
        <input value={zh} onChange={(e) => setZh(e.target.value)} placeholder="中文意思" />
      </div>
      <div className="vb-add-row">
        <input value={exKo} onChange={(e) => setExKo(e.target.value)} placeholder="例句（可选）" />
        <input value={exZh} onChange={(e) => setExZh(e.target.value)} placeholder="例句翻译（可选）" />
      </div>
      <div className="vb-add-row">
        <button className="vb-btn primary" type="submit">
          ＋ 加入生词本
        </button>
        {msg && <span className="vb-msg">{msg}</span>}
      </div>
      <p className="vb-tip">罗马音会自动生成。也可以在「单词 / 语句 / 入门课 / 学校课」里点词条右上角的 ☆ 直接收藏。</p>
    </form>
  )
}

function ListPane({ list, speak, slow }) {
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('due')
  const [confirmClear, setConfirmClear] = useState(false)
  const fileRef = useRef(null)
  const rate = slow ? 0.6 : 1

  const shown = useMemo(() => {
    const kw = q.trim().toLowerCase()
    let arr = list.filter((w) => !kw || w.ko.includes(kw) || (w.zh || '').includes(kw) || (w.ro || '').includes(kw))
    if (sort === 'due') arr = [...arr].sort((a, b) => a.due - b.due)
    else if (sort === 'new') arr = [...arr].sort((a, b) => b.added - a.added)
    else if (sort === 'weak') arr = [...arr].sort((a, b) => b.lapses - a.lapses || a.box - b.box)
    return arr
  }, [list, q, sort])

  const doExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = '生词本.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const doImport = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const arr = JSON.parse(await f.text())
      const n = importWords(Array.isArray(arr) ? arr : [])
      alert(`导入完成，新增 ${n} 个词。`)
    } catch {
      alert('文件格式不对，需要之前导出的 生词本.json。')
    }
  }

  return (
    <div className="vb-list-wrap">
      <div className="vb-list-tools">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索 韩文 / 中文 / 罗马音" />
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="due">按复习时间</option>
          <option value="new">按添加时间</option>
          <option value="weak">按易错程度</option>
        </select>
        <button className="vb-btn" onClick={doExport} disabled={!list.length}>
          导出
        </button>
        <button className="vb-btn" onClick={() => fileRef.current?.click()}>
          导入
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={doImport} />
        {confirmClear ? (
          <>
            <button
              className="vb-btn forget"
              onClick={() => {
                clearAll()
                setConfirmClear(false)
              }}
            >
              确认清空
            </button>
            <button className="vb-btn" onClick={() => setConfirmClear(false)}>
              取消
            </button>
          </>
        ) : (
          <button className="vb-btn" onClick={() => setConfirmClear(true)} disabled={!list.length}>
            清空
          </button>
        )}
      </div>
      {!shown.length ? (
        <div className="vb-empty">{list.length ? '没有匹配的词' : '生词本还是空的。在任意词条右上角点 ☆ 就能收藏，或在「添加」里手动加。'}</div>
      ) : (
        <div className="vb-list">
          {shown.map((w) => (
            <div key={w.ko} className="vb-item">
              <button className="vb-item-ko" onClick={() => speak(w.ko, { rate })} title="点击朗读">
                {w.ko}
              </button>
              <div className="vb-item-main">
                <div className="vb-item-zh">
                  <span className="vb-item-ro">{w.ro}</span> {w.zh}
                </div>
                {w.ex && <div className="vb-item-ex">{w.ex[0]} · {w.ex[1]}</div>}
              </div>
              <div className="vb-item-meta">
                <span className={`vb-box b${w.box}`}>{BOX_NAME[w.box]}</span>
                <span className="vb-due">{fmtDue(w.due)}</span>
              </div>
              <button className="vb-del" onClick={() => removeWord(w.ko)} title="移出生词本">
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function VocabBookView({ speak, slow }) {
  const list = useVocab()
  const [tab, setTab] = useState('review')
  const [queue, setQueue] = useState(null) // 进行中的复习队列
  const due = dueWords(list)
  const mastered = list.filter((w) => w.box >= 4).length
  const nd = nextDue(list)

  const startReview = (all) => {
    const base = all ? [...list].sort((a, b) => a.due - b.due) : due
    setQueue(base.slice(0, 30))
  }

  return (
    <div className="vocab-book">
      <div className="vb-stats">
        <div>
          <b>{list.length}</b>
          <span>生词总数</span>
        </div>
        <div className={due.length ? 'hot' : ''}>
          <b>{due.length}</b>
          <span>今日待复习</span>
        </div>
        <div>
          <b>{mastered}</b>
          <span>已熟练（≥14天）</span>
        </div>
      </div>

      <div className="vb-tabs">
        {[
          ['review', '🔁 复习'],
          ['list', `📒 列表 (${list.length})`],
          ['add', '＋ 添加'],
        ].map(([id, t]) => (
          <button key={id} className={`vb-tab ${tab === id ? 'on' : ''}`} onClick={() => { setTab(id); setQueue(null) }}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'review' &&
        (queue ? (
          <ReviewPane queue={queue} speak={speak} slow={slow} onExit={() => setQueue(null)} />
        ) : (
          <div className="vb-start">
            {!list.length ? (
              <p>还没有生词。去「单词 / 语句 / 入门课 / 学校课」里点词条右上角的 ☆ 收藏，之后每天来这里复习。</p>
            ) : due.length ? (
              <>
                <p>有 <b>{due.length}</b> 个词该复习了。每次最多 30 个，先看词，想一想意思再点「显示答案」。</p>
                <button className="vb-btn primary big" onClick={() => startReview(false)}>
                  开始复习（{Math.min(due.length, 30)} 个）
                </button>
              </>
            ) : (
              <>
                <p>🎉 今天的复习都完成了。{nd ? `下一个词 ${fmtDue(nd)} 到期。` : ''}</p>
                <button className="vb-btn" onClick={() => startReview(true)}>
                  提前复习（最早到期的 {Math.min(list.length, 30)} 个）
                </button>
              </>
            )}
            <p className="vb-tip">
              间隔：记得 → 间隔升一档（1 / 3 / 7 / 14 / 30 天）；模糊 → 明天再来；忘了 → 10 分钟后，并在本轮末尾重做。数据只保存在这台电脑的浏览器里，可在「列表」里导出备份。
            </p>
          </div>
        ))}
      {tab === 'list' && <ListPane list={list} speak={speak} slow={slow} />}
      {tab === 'add' && <AddForm />}
    </div>
  )
}
