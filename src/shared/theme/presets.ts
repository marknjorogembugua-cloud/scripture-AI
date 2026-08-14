// Background themes for the Display window. Each preset pairs a background
// with text colors chosen for contrast against it, so operators can't
// accidentally pick a combination that's unreadable from the back pew.

export interface ThemePreset {
  id: string
  name: string
  background: string // CSS `background` value — solid color or gradient
  verseColor: string
  referenceColor: string
  translationColor: string
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'classicBlack',
    name: 'Classic Black',
    background: '#000000',
    verseColor: '#ffffff',
    referenceColor: '#f0c04a',
    translationColor: '#c9c9c9'
  },
  {
    id: 'midnight',
    name: 'Midnight Blue',
    background: 'linear-gradient(160deg, #0b1220, #1b2a4a)',
    verseColor: '#f5f7fb',
    referenceColor: '#7fb2ff',
    translationColor: '#aab4c8'
  },
  {
    id: 'charcoal',
    name: 'Deep Charcoal',
    background: 'linear-gradient(160deg, #17181c, #2a2c33)',
    verseColor: '#f2f2f0',
    referenceColor: '#e0b45c',
    translationColor: '#b7b9bd'
  },
  {
    id: 'royalPurple',
    name: 'Royal Purple',
    background: 'linear-gradient(160deg, #1c1030, #3b1f5c)',
    verseColor: '#f7f3ff',
    referenceColor: '#d9a9ff',
    translationColor: '#c3b5d6'
  },
  {
    id: 'sunset',
    name: 'Warm Sunset',
    background: 'linear-gradient(160deg, #2b1710, #6b3320)',
    verseColor: '#fff3e8',
    referenceColor: '#ffb156',
    translationColor: '#e0b7a0'
  },
  {
    id: 'forest',
    name: 'Forest Green',
    background: 'linear-gradient(160deg, #0e1f16, #1d3d2a)',
    verseColor: '#f1faf3',
    referenceColor: '#7fd99a',
    translationColor: '#a9c4b2'
  }
]

// Not a preset — selecting it means the Display window renders
// customBackgroundImage (see AppSettings) with a fixed overlay + text
// colors, since the text colors above are only valid against their own
// specific background.
export const CUSTOM_THEME_ID = 'custom'

export const DEFAULT_THEME_ID = THEME_PRESETS[0].id

export function findThemePreset(id: string): ThemePreset {
  return THEME_PRESETS.find((p) => p.id === id) ?? THEME_PRESETS[0]
}
