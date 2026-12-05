import { useVocab, hasWord, toggleWord } from '../utils/vocabBook'

// 小星标：点一下加入 / 移出生词本
export default function VocabStar({ item, className = '' }) {
  const list = useVocab()
  const on = hasWord(list, item.ko)
  return (
    <button
      type="button"
      className={`vstar ${on ? 'on' : ''} ${className}`}
      title={on ? '已在生词本，点击移出' : '加入生词本'}
      onClick={(e) => {
        e.stopPropagation()
        toggleWord(item)
      }}
    >
      {on ? '★' : '☆'}
    </button>
  )
}
