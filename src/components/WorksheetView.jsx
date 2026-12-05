import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { worksheets } from '../data/worksheets'
import WorksheetSheet from './WorksheetSheet'

// 练习纸板块：默认显示可打印的空白练习纸；"查看答案"切换成答案页；
// 打印 / 存为 PDF 走浏览器的打印对话框（A4，矢量，字体不会糊）。
export default function WorksheetView({ sheet }) {
  const [showAnswers, setShowAnswers] = useState(false)
  const [job, setJob] = useState(null) // { sheets, answers }
  const [zoom, setZoom] = useState(0.9)
  const stageRef = useRef(null)

  // 预览按容器宽度缩放（A4 宽约 794px），打印时不受影响
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const fit = () => setZoom(Math.min(1, Math.max(0.4, (el.clientWidth - 32) / 794)))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!job) return
    const done = () => setJob(null)
    window.addEventListener('afterprint', done)
    const t = setTimeout(() => window.print(), 200)
    return () => {
      clearTimeout(t)
      window.removeEventListener('afterprint', done)
    }
  }, [job])

  const print = (sheets, answers) => setJob({ sheets, answers })

  return (
    <div className="ws-view">
      <div className="ws-toolbar">
        <button className="dlg-btn primary" onClick={() => print([sheet], false)}>
          🖨 打印本页
        </button>
        <button className="dlg-btn" onClick={() => print([sheet], true)}>
          打印本页答案
        </button>
        <button className="dlg-btn" onClick={() => setShowAnswers((v) => !v)}>
          {showAnswers ? '🙈 隐藏答案' : '👁 查看答案'}
        </button>
        <span className="ws-toolbar-gap" />
        <button className="dlg-btn" onClick={() => print(worksheets, false)}>
          全部 20 页（练习）
        </button>
        <button className="dlg-btn" onClick={() => print(worksheets, true)}>
          全部 20 页（答案）
        </button>
      </div>
      <p className="ws-tip">
        点"打印"会打开浏览器的打印窗口：选打印机直接打印，或把"目标打印机"换成"另存为 PDF"下载文件。纸张 A4，边距选"无"或"默认"都可以，缩放 100%。
      </p>

      <div className="ws-stage" ref={stageRef} style={{ '--z': zoom }}>
        <WorksheetSheet sheet={sheet} answers={showAnswers} />
      </div>

      {job &&
        createPortal(
          <div className="ws-print-root">
            {job.sheets.map((s) => (
              <WorksheetSheet key={s.no} sheet={s} answers={job.answers} />
            ))}
          </div>,
          document.body,
        )}
    </div>
  )
}
