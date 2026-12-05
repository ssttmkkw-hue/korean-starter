import { songsNotice } from '../data/songs'
import VocabStar from './VocabStar'

// 一首歌：歌名拆解 → 关键词 → 原创例句 → 小贴士 → 去哪里听 / 看正版歌词
// 不收歌词（版权）；只有《아리랑》这种公共领域民谣才显示歌词。
export default function SongView({ song, speak, slow }) {
  const rate = slow ? 0.6 : 1
  const q = (s) => encodeURIComponent(s)
  const isFolk = song.lyrics.length > 0
  const mvUrl = `https://www.youtube.com/results?search_query=${q(isFolk ? `${song.title} 민요` : `${song.artist} ${song.title} official MV`)}`
  const lyricUrl = `https://search.naver.com/search.naver?query=${q(`${song.title} ${song.artist} 가사`)}`

  return (
    <div className="drama song">
      <div className="drama-head">
        <div className="drama-title">
          {song.title} <span className="drama-title-zh">{song.artist}</span>
        </div>
        <div className="drama-meta">
          {song.year} · {song.tag}
        </div>
        <div className="song-actions">
          <button className="dlg-btn" onClick={() => speak(song.title, { rate, voice: 'F' })}>
            🔊 听歌名
          </button>
          <a className="dlg-btn song-link" href={mvUrl} target="_blank" rel="noreferrer">
            {isFolk ? '▶ 听演唱版本' : '▶ 找官方 MV'}
          </a>
          {song.lyrics.length === 0 && (
            <a className="dlg-btn song-link" href={lyricUrl} target="_blank" rel="noreferrer">
              📄 查正版歌词（外站）
            </a>
          )}
        </div>
      </div>

      <div className="drama-blocks">
        <div className="lesson-block">
          <div className="lesson-block-head">🎵 这首歌</div>
          <p className="lesson-block-text">{song.intro}</p>
        </div>
        <div className="lesson-block">
          <div className="lesson-block-head">🔍 歌名拆解</div>
          <p className="lesson-block-text">{song.titleNote}</p>
        </div>
      </div>

      {song.lyrics.length > 0 && (
        <>
          <div className="lesson-part-title">📜 歌词（传统民谣，公共领域）</div>
          <div className="drama-lines">
            {song.lyrics.map((l, i) => (
              <div key={i} className="drama-line" onClick={() => speak(l.ko, { rate, voice: 'F' })}>
                <div className="drama-ko">{l.ko}</div>
                <div className="drama-ro">{l.ro}</div>
                <div className="drama-zh">{l.zh}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="lesson-part-title">🔑 主题关键词（点击听发音，点 ☆ 收藏）</div>
      <div className="lesson-words">
        {song.vocab.map((w) => (
          <span key={w.ko} className="chip-wrap">
            <button className="letter-word-chip" onClick={() => speak(w.ko, { rate, voice: 'F' })}>
              <span className="letter-word-ko">{w.ko}</span>
              <span className="letter-word-ro">{w.ro}</span>
              <span className="letter-word-zh">{w.zh}</span>
            </button>
            <VocabStar className="vstar-corner" item={{ ko: w.ko, zh: w.zh, ro: w.ro, src: `歌曲·${song.title}` }} />
          </span>
        ))}
      </div>

      <div className="lesson-part-title">✍️ 例句（本站原创，不是歌词）</div>
      <div className="drama-practice">
        {song.examples.map((x) => (
          <div key={x.ko} className="drama-practice-item" onClick={() => speak(x.ko, { rate })}>
            <div className="drama-practice-ko">{x.ko}</div>
            <div className="drama-practice-ro">{x.ro}</div>
            <div className="drama-practice-zh">{x.zh}</div>
          </div>
        ))}
      </div>

      <div className="lesson-block song-tip">
        <div className="lesson-block-head">🇰🇷 小贴士</div>
        <p className="lesson-block-text">{song.tip}</p>
      </div>

      <p className="drama-notice">{songsNotice}</p>
    </div>
  )
}
