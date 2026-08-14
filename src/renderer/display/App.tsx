import { useEffect, useState } from 'react'
import type { VerseText } from '@shared/ipcContract'
import { api } from './api'

export function App() {
  const [verse, setVerse] = useState<VerseText | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const offPushed = api.onVersePushed((v) => {
      setVerse(v)
      // brief delay so the fade-in transition actually runs
      requestAnimationFrame(() => setVisible(true))
    })
    const offCleared = api.onDisplayCleared(() => {
      setVisible(false)
    })
    return () => {
      offPushed()
      offCleared()
    }
  }, [])

  return (
    <div className="display-shell">
      {verse && (
        <div className={`verse-card ${visible ? 'visible' : ''}`}>
          <p className="verse-text">{verse.text}</p>
          <p className="verse-reference">
            {verse.reference} <span className="translation">({verse.translation})</span>
          </p>
        </div>
      )}
    </div>
  )
}
