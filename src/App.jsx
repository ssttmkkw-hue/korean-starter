import { useState } from 'react'
import { useKoreanTTS } from './useKoreanTTS'
import Dictionary from './components/Dictionary'
import './App.css'
import './school.css'
import './immerse.css'
import './speak.css'
import './conj.css'
import './vocab.css'
import './worksheet.css'
import './layout.css'// 整体版式（侧边栏 / 二级导航 / 响应式），放最后以覆盖旧样式

function App() {
  const [slow, setSlow] = useState(false)
  const { speak, stop, supported, hasKoreanVoice, hasAudioFiles } = useKoreanTTS()

  const notices = []
  if (!supported) notices.push('你的浏览器不支持语音朗读，建议使用最新版 Chrome 或 Edge。')
  else if (!hasKoreanVoice && !hasAudioFiles)
    notices.push('未检测到系统内置的韩语语音包，朗读可能使用默认语言发音，效果会打折扣。')

  return <Dictionary speak={speak} stop={stop} slow={slow} setSlow={setSlow} notices={notices} />
}

export default App
