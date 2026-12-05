import { Fragment, useEffect, useRef, useState } from 'react'
import { categories } from '../data/phrases'
import { wordCategories } from '../data/words'
import { alphabetGroups } from '../data/hangul'
import { syllableTable } from '../data/syllables'
import { dialogueCategories } from '../data/dialogues'
import { patternGroups } from '../data/sentencePatterns'
import { lessons, lessonsIntro } from '../data/lessons'
import { dramas, dramaNotice } from '../data/dramas'
import { tales, heritages } from '../data/folk'
import { schoolLessons, schoolIntro } from '../data/school'
import FlipCard from './FlipCard'
import SyllableTable from './SyllableTable'
import DialogueBox from './DialogueBox'
import LetterPanel from './LetterPanel'
import PatternDrill from './PatternDrill'
import PhoneticsPanel from './PhoneticsPanel'
import StoryPlayer from './StoryPlayer'
import LessonView from './LessonView'
import DramaView from './DramaView'
import FolkView from './FolkView'
import ProverbList from './ProverbList'
import SchoolView from './SchoolView'
import ImmersionPlayer from './ImmersionPlayer'
import SpeakPractice from './SpeakPractice'
import ConjugatorView from './ConjugatorView'
import VocabBookView from './VocabBookView'
import SongView from './SongView'
import WorksheetView from './WorksheetView'
import { worksheets } from '../data/worksheets'
import { songs } from '../data/songs'
import { useVocab, dueWords } from '../utils/vocabBook'

// 侧边栏导航：按学习用途分组
const NAV_GROUPS = [
  {
    title: '课程',
    items: [
      { id: 'lessons', icon: '🌱', zh: '入门课程', ko: '첫걸음', desc: '零基础先开口：一课一个小目标' },
      { id: 'school', icon: '🎓', zh: '学校课程', ko: '정규 과정', desc: '12 课正规路线，语法 + 会话 + 练习' },
    ],
  },
  {
    title: '发音基础',
    items: [
      { id: 'alphabet', icon: 'ㄱ', zh: '字母', ko: '한글', desc: '40 个字母，每个配例词和小对话' },
      { id: 'phonetics', icon: '👄', zh: '发音精讲', ko: '발음', desc: '口型与发音方法，对比拼音、假名、英语' },
      { id: 'syllables', icon: '🔤', zh: '拼读表', ko: '가나다', desc: '140 个基础音节，点一点就能听' },
    ],
  },
  {
    title: '词汇与语法',
    items: [
      { id: 'words', icon: '📚', zh: '单词', ko: '단어', desc: '按主题分类，每个词都有例句' },
      { id: 'phrases', icon: '💬', zh: '语句', ko: '문장', desc: '按场景整理的常用语' },
      { id: 'conjugate', icon: '🔧', zh: '变形器', ko: '활용', desc: '动词 / 形容词变形，含不规则' },
      { id: 'patterns', icon: '🧩', zh: '造句练习', ko: '문형', desc: '换词填空练句型' },
      { id: 'vocab', icon: '⭐', zh: '生词本', ko: '복습', desc: '收藏生词，按遗忘曲线间隔复习' },
    ],
  },
  {
    title: '动手写',
    items: [
      { id: 'worksheets', icon: '🖨', zh: '练习纸', ko: '쓰기', desc: 'A4 打印练习：跟写、看提示写、填空、圈选、连线，20 课每课一页，可看答案' },
    ],
  },
  {
    title: '听与说',
    items: [
      { id: 'immerse', icon: '🎧', zh: '磨耳朵', ko: '귀 열기', desc: '把内容连续播放，先把耳朵泡熟' },
      { id: 'dialogues', icon: '🗣', zh: '对话', ko: '회화', desc: '生活场景对话，翻译可隐藏' },
      { id: 'speak', icon: '🎙', zh: '开口说', ko: '말하기', desc: '跟读与情景对话练习' },
    ],
  },
  {
    title: '故事与文化',
    items: [
      { id: 'story', icon: '📖', zh: '留学故事', ko: '이야기', desc: '第一视角文字游戏' },
      { id: 'dramas', icon: '📺', zh: '韩剧学韩语', ko: '드라마', desc: '经典台词里的语法与表达' },
      { id: 'folk', icon: '🏮', zh: '传统故事', ko: '옛이야기', desc: '民间故事、谚语、民谣' },
      { id: 'songs', icon: '🎵', zh: '歌曲学习', ko: '노래', desc: '20 首经典韩语歌：歌名拆解、主题词汇、原创例句（不收歌词）' },
    ],
  },
]
const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items)

function normalizeWord(item) {
  return { display: item.ko, audio: item.ko, ro: item.ro, meta: item.zh, ex: item.ex }
}

// 单词分类较多（38 个），按用途归成几组，左侧列表里显示分组标题
const WORD_GROUPS = [
  ['基础表达', ['numbers-sino', 'numbers-native', 'time', 'seasons', 'colors', 'directions', 'question-words', 'adverbs', 'connectors']],
  ['动词与形容词', ['verbs', 'verbs-more', 'adjectives', 'adjectives-more', 'emotions']],
  ['人与身体', ['family', 'people', 'jobs', 'body']],
  ['饮食', ['food', 'drinks', 'fruitveg', 'taste', 'restaurant']],
  ['生活用品与场所', ['items', 'house', 'clothes', 'shopping', 'tech', 'transportation', 'places']],
  ['自然与动物', ['nature', 'weather', 'animals']],
  ['学习·出行·健康', ['school', 'campus', 'hobbies', 'travel', 'hospital']],
]
const wordNavItems = WORD_GROUPS.flatMap(([group, ids]) =>
  ids.map((id) => ({ id, group, title: wordCategories.find((c) => c.id === id)?.title || id })),
)

// 把 "第 1 课 · 标题" 拆成两行显示
function splitTitle(t) {
  const i = t.indexOf(' · ')
  return i > 0 ? [t.slice(0, i), t.slice(i + 3)] : [null, t]
}

// 二级导航：side = 左侧竖排列表（条目多），top = 顶部分段按钮（条目少）
function SubNav({ items, value, onChange, variant = 'side' }) {
  const ref = useRef(null)
  // 选中项滚进可视范围（只滚导航自己，不带动整页）
  useEffect(() => {
    const nav = ref.current
    const on = nav?.querySelector('.subnav-item.on')
    if (!nav || !on) return
    if (nav.scrollHeight > nav.clientHeight + 2) {
      const top = on.offsetTop
      if (top < nav.scrollTop || top + on.offsetHeight > nav.scrollTop + nav.clientHeight)
        nav.scrollTop = top - nav.clientHeight / 2 + on.offsetHeight / 2
    } else if (nav.scrollWidth > nav.clientWidth + 2) {
      nav.scrollLeft = on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2
    }
  }, [value])
  return (
    <nav ref={ref} className={`subnav ${variant}`}>
      {items.map((it, i) => {
        const [lead, rest] = splitTitle(it.title)
        return (
          <Fragment key={it.id}>
            {it.group && it.group !== items[i - 1]?.group && <div className="subnav-group">{it.group}</div>}
            <button className={`subnav-item ${it.id === value ? 'on' : ''}`} onClick={() => onChange(it.id)}>
              {lead && <b>{lead}</b>}
              <span>{rest}</span>
            </button>
          </Fragment>
        )
      })}
    </nav>
  )
}

// 左 导航 + 右 内容 的两栏版式（窄屏自动变成上下排列）
function Split({ nav, children, variant = 'side' }) {
  return (
    <div className={`split ${variant}`}>
      {nav}
      <div className="split-body">{children}</div>
    </div>
  )
}

export default function Dictionary({ speak, stop, slow, setSlow, notices = [] }) {
  const [section, setSection] = useState('lessons')
  const dueCount = dueWords(useVocab()).length
  const [immersing, setImmersing] = useState(false)
  const [activeLesson, setActiveLesson] = useState(lessons[0].id)
  const [activeDrama, setActiveDrama] = useState(dramas[0].id)
  const [activeFolk, setActiveFolk] = useState(tales[0].id)
  const [activeSong, setActiveSong] = useState(songs[0].id)
  const [activeSheet, setActiveSheet] = useState(worksheets[0].no)
  const [activeSchool, setActiveSchool] = useState(schoolLessons[0].id)
  const [activeAlphabet, setActiveAlphabet] = useState(alphabetGroups[0].id)
  const [activePhonetics, setActivePhonetics] = useState(alphabetGroups[0].id)
  const [activeWordCat, setActiveWordCat] = useState(wordCategories[0].id)
  const [activePhraseCat, setActivePhraseCat] = useState(categories[0].id)
  const [activeDialogueCat, setActiveDialogueCat] = useState(dialogueCategories[0].id)
  const [activePatternGroup, setActivePatternGroup] = useState(patternGroups[0].id)

  const currentLesson = lessons.find((l) => l.id === activeLesson)
  const currentDrama = dramas.find((d) => d.id === activeDrama)
  const currentSchool = schoolLessons.find((l) => l.id === activeSchool)
  const folkTabs = [
    ...tales.map((t) => ({ id: t.id, title: t.title })),
    { id: 'proverbs', title: '속담 谚语' },
    ...heritages.map((h) => ({ id: h.id, title: h.title })),
  ]
  const currentFolkItem = [...tales, ...heritages].find((x) => x.id === activeFolk)
  const currentAlphabetGroup = alphabetGroups.find((g) => g.id === activeAlphabet)
  const currentPhoneticsGroup = alphabetGroups.find((g) => g.id === activePhonetics)
  const currentWordCat = wordCategories.find((c) => c.id === activeWordCat)
  const currentPhraseCat = categories.find((c) => c.id === activePhraseCat)
  const currentDialogueCat = dialogueCategories.find((c) => c.id === activeDialogueCat)
  const currentPatternGroup = patternGroups.find((g) => g.id === activePatternGroup)

  const totalWords = wordCategories.reduce((sum, c) => sum + c.items.length, 0)
  const totalPhrases = categories.reduce((sum, c) => sum + c.phrases.length, 0)
  const totalDialogues = dialogueCategories.reduce((sum, c) => sum + c.dialogues.length, 0)
  const nav = NAV_ITEMS.find((n) => n.id === section)

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">한</div>
          <div className="brand-text">
            <b>韩语入门</b>
            <span>한국어 첫걸음</span>
          </div>
        </div>
        <nav className="side-nav">
          {NAV_GROUPS.map((g) => (
            <div key={g.title} className="side-group">
              <div className="side-group-title">{g.title}</div>
              {g.items.map((n) => (
                <button
                  key={n.id}
                  className={`side-item ${n.id === section ? 'on' : ''}`}
                  onClick={() => setSection(n.id)}
                  title={`${n.zh} · ${n.ko}`}
                >
                  <span className="side-icon">{n.icon}</span>
                  <span className="side-zh">{n.zh}</span>
                  <span className="side-ko">{n.ko}</span>
                  {n.id === 'immerse' && immersing && <i className="side-dot live" />}
                  {n.id === 'vocab' && dueCount > 0 && <i className="side-badge">{dueCount}</i>}
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-title">
            <h1>
              {nav.zh}
              <span>{nav.ko}</span>
            </h1>
            <p>{nav.desc}</p>
          </div>
          <label className="slow-switch" title="朗读时放慢语速">
            <input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} />
            <i />
            慢速朗读
          </label>
        </header>

        {notices.map((n, i) => (
          <p key={i} className="warning">
            {n}
          </p>
        ))}

        <div className="content">
          {section === 'lessons' && (
            <Split nav={<SubNav items={lessons} value={activeLesson} onChange={setActiveLesson} />}>
              <p className="hint lessons-intro">{lessonsIntro}</p>
              <LessonView key={currentLesson.id} lesson={currentLesson} speak={speak} slow={slow} />
            </Split>
          )}

          {section === 'alphabet' && (
            <Split
              variant="top"
              nav={<SubNav variant="top" items={alphabetGroups} value={activeAlphabet} onChange={setActiveAlphabet} />}
            >
              <p className="hint">每个字母配了 6 个高频例词和一段两句小对话，帮你在语境里记住读音。</p>
              <main className="letter-panel-grid">
                {currentAlphabetGroup.items.map((item, i) => (
                  <LetterPanel key={i} item={item} speak={speak} slow={slow} />
                ))}
              </main>
            </Split>
          )}

          {section === 'phonetics' && (
            <Split
              variant="top"
              nav={<SubNav variant="top" items={alphabetGroups} value={activePhonetics} onChange={setActivePhonetics} />}
            >
              <p className="hint">
                每个字母详细讲解发音方法和口型，并对比汉语拼音、日语假名、英语发音的异同，例词也比"字母"板块更多。
              </p>
              <main className="phon-grid">
                {currentPhoneticsGroup.items.map((item, i) => (
                  <PhoneticsPanel key={i} item={item} speak={speak} slow={slow} />
                ))}
              </main>
            </Split>
          )}

          {section === 'syllables' && (
            <>
              <p className="hint">
                14 个基础辅音 × 10 个基础元音 = 140 个音节，点击任意一个听发音，是最经典的拼读练习表。
              </p>
              <SyllableTable table={syllableTable} speak={speak} slow={slow} />
            </>
          )}

          {section === 'words' && (
            <Split nav={<SubNav items={wordNavItems} value={activeWordCat} onChange={setActiveWordCat} />}>
              <p className="hint">
                共 {totalWords} 个单词，按主题分类 · 当前「{currentWordCat.title}」{currentWordCat.items.length} 个 · 点「答案」看释义和例句，点 ☆ 收藏
              </p>
              <main className="flip-grid">
                {currentWordCat.items.map((w, i) => (
                  <FlipCard key={`${currentWordCat.id}-${i}`} item={normalizeWord(w)} speak={speak} slow={slow} />
                ))}
              </main>
            </Split>
          )}

          {section === 'phrases' && (
            <Split nav={<SubNav items={categories} value={activePhraseCat} onChange={setActivePhraseCat} />}>
              <p className="hint">共 {totalPhrases} 句常用语，按场景分类</p>
              <main className="flip-grid wide">
                {currentPhraseCat.phrases.map((p, i) => (
                  <FlipCard key={`${currentPhraseCat.id}-${i}`} item={normalizeWord(p)} speak={speak} slow={slow} />
                ))}
              </main>
            </Split>
          )}

          {section === 'dialogues' && (
            <Split nav={<SubNav items={dialogueCategories} value={activeDialogueCat} onChange={setActiveDialogueCat} />}>
              <p className="hint">共 {totalDialogues} 段生活对话，按场景分类，翻译默认隐藏，点按钮统一显示</p>
              <main className="dialogue-list">
                {currentDialogueCat.dialogues.map((d) => (
                  <DialogueBox key={d.id} dialogue={d} speak={speak} slow={slow} />
                ))}
              </main>
            </Split>
          )}

          {section === 'patterns' && (
            <Split nav={<SubNav items={patternGroups} value={activePatternGroup} onChange={setActivePatternGroup} />}>
              <p className="hint">点单词卡片填进句型空格，句子会实时拼出来并朗读——同一个句型换着词多练几遍就记住了</p>
              <main className="drill-list">
                {currentPatternGroup.patterns.map((p) => (
                  <PatternDrill key={p.id} pattern={p} speak={speak} slow={slow} />
                ))}
              </main>
            </Split>
          )}

          {section === 'story' && (
            <>
              <p className="hint">
                第一视角文字游戏：你是刚到韩国的中国留学生，边寄宿边上语言学校。点选项推进剧情，韩文台词会自动朗读。
              </p>
              <StoryPlayer speak={speak} slow={slow} />
            </>
          )}

          <div style={{ display: section === 'immerse' ? 'block' : 'none' }}>
            <ImmersionPlayer speak={speak} stop={stop} slow={slow} onRunningChange={setImmersing} />
          </div>

          <div style={{ display: section === 'speak' ? 'block' : 'none' }}>
            <SpeakPractice speak={speak} stop={stop} slow={slow} active={section === 'speak'} />
          </div>

          {section === 'conjugate' && <ConjugatorView speak={speak} slow={slow} />}
          {section === 'vocab' && <VocabBookView speak={speak} slow={slow} />}

          {section === 'school' && (
            <Split
              nav={
                <SubNav
                  items={schoolLessons.map((l) => ({ id: l.id, title: `제${l.no}과 · ${l.title}` }))}
                  value={activeSchool}
                  onChange={setActiveSchool}
                />
              }
            >
              <p className="hint lessons-intro">{schoolIntro}</p>
              <SchoolView key={currentSchool.id} lesson={currentSchool} speak={speak} slow={slow} />
            </Split>
          )}

          {section === 'dramas' && (
            <Split nav={<SubNav items={dramas} value={activeDrama} onChange={setActiveDrama} />}>
              <p className="hint lessons-intro">{dramaNotice}</p>
              <DramaView key={currentDrama.id} drama={currentDrama} speak={speak} slow={slow} />
            </Split>
          )}

          {section === 'worksheets' && (
            <Split
              nav={
                <SubNav
                  items={worksheets.map((w) => ({ id: w.no, title: `第 ${w.no} 课 · ${w.title}`, group: w.tag }))}
                  value={activeSheet}
                  onChange={setActiveSheet}
                />
              }
            >
              <WorksheetView key={activeSheet} sheet={worksheets.find((w) => w.no === activeSheet)} />
            </Split>
          )}

          {section === 'songs' && (
            <Split
              nav={
                <SubNav
                  items={songs.map((s) => ({ id: s.id, title: `${s.artist} · ${s.title}` }))}
                  value={activeSong}
                  onChange={setActiveSong}
                />
              }
            >
              <p className="hint lessons-intro">
                韩语歌词受版权保护，本站不收录歌词；每首歌讲歌名、主题词汇和原创例句，想看歌词可跳转到官方平台。《아리랑》是公共领域民谣，歌词完整收录。
              </p>
              <SongView key={activeSong} song={songs.find((s) => s.id === activeSong)} speak={speak} slow={slow} />
            </Split>
          )}

          {section === 'folk' && (
            <Split nav={<SubNav items={folkTabs} value={activeFolk} onChange={setActiveFolk} />}>
              <p className="hint lessons-intro">
                从韩国的民间故事、谚语、训民正音和传统民谣里学韩语：每篇配讲解、单词、语言点，还可以整段播放。
              </p>
              {activeFolk === 'proverbs' ? (
                <ProverbList speak={speak} slow={slow} />
              ) : (
                <FolkView key={activeFolk} item={currentFolkItem} speak={speak} slow={slow} />
              )}
            </Split>
          )}
        </div>
      </div>
    </div>
  )
}
