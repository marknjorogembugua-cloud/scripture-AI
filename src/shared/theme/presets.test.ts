import { describe, expect, it } from 'vitest'
import { CUSTOM_THEME_ID, DEFAULT_THEME_ID, THEME_PRESETS, findThemePreset } from './presets'

describe('theme presets', () => {
  it('has unique, non-empty ids that never collide with the custom theme id', () => {
    const ids = THEME_PRESETS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.every((id) => id.length > 0)).toBe(true)
    expect(ids).not.toContain(CUSTOM_THEME_ID)
  })

  it('has a default theme id that resolves to a real preset', () => {
    expect(THEME_PRESETS.some((p) => p.id === DEFAULT_THEME_ID)).toBe(true)
  })

  it('falls back to the first preset for an unknown id', () => {
    expect(findThemePreset('does-not-exist')).toBe(THEME_PRESETS[0])
  })

  it('resolves a known id to its own preset', () => {
    const last = THEME_PRESETS[THEME_PRESETS.length - 1]
    expect(findThemePreset(last.id)).toBe(last)
  })
})
