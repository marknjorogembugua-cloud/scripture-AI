import { useEffect, useState, type CSSProperties } from 'react'
import type { AppSettings, VerseText } from '@shared/ipcContract'
import { CUSTOM_THEME_ID, findThemePreset } from '@shared/theme/presets'
import { api } from './api'

// A fixed dark overlay under any operator-uploaded photo, so verse text
// stays legible regardless of what's in the image — unlike the curated
// presets, a custom background can't have text colors chosen to match it.
const CUSTOM_OVERLAY = 'linear-gradient(180deg, rgba(0,0,0,0.55), rgba(0,0,0,0.35) 40%, rgba(0,0,0,0.6))'

function themeStyle(settings: AppSettings | null): CSSProperties {
  if (!settings) return {}

  if (settings.themeId === CUSTOM_THEME_ID && settings.customBackgroundImage) {
    return {
      backgroundImage: `${CUSTOM_OVERLAY}, url(${settings.customBackgroundImage})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      '--verse-color': '#ffffff',
      '--reference-color': '#f0c04a',
      '--translation-color': '#d9d9d9'
    } as CSSProperties
  }

  const preset = findThemePreset(settings.themeId)
  return {
    background: preset.background,
    '--verse-color': preset.verseColor,
    '--reference-color': preset.referenceColor,
    '--translation-color': preset.translationColor
  } as CSSProperties
}

export function App() {
  const [verse, setVerse] = useState<VerseText | null>(null)
  const [visible, setVisible] = useState(false)
  const [settings, setSettings] = useState<AppSettings | null>(null)

  useEffect(() => {
    api.getSettings().then(setSettings)
    const offSettings = api.onSettingsChanged(setSettings)
    const offPushed = api.onVersePushed((v) => {
      setVerse(v)
      // brief delay so the fade-in transition actually runs
      requestAnimationFrame(() => setVisible(true))
    })
    const offCleared = api.onDisplayCleared(() => {
      setVisible(false)
      setVerse(null)
    })
    return () => {
      offSettings()
      offPushed()
      offCleared()
    }
  }, [])

  return (
    <div className="display-shell" style={themeStyle(settings)}>
      {verse ? (
        <div className={`verse-card ${visible ? 'visible' : ''}`}>
          <p className="verse-text">{verse.text}</p>
          <p className="verse-reference">
            {verse.reference} <span className="translation">({verse.translation})</span>
          </p>
        </div>
      ) : (
        <div className="idle-card">
          <p className="idle-church-name">{settings?.churchName || 'Scripture AI'}</p>
          <p className="idle-hint">Ready</p>
        </div>
      )}
    </div>
  )
}
