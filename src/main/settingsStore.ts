import { app } from 'electron'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { AppSettings } from '@shared/ipcContract'
import { DEFAULT_THEME_ID } from '@shared/theme/presets'

const DEFAULT_SETTINGS: AppSettings = {
  churchName: '',
  whisperModel: 'base.en',
  autoDisplay: true,
  displayId: null,
  selectedDeviceId: '',
  themeId: DEFAULT_THEME_ID,
  customBackgroundImage: null
}

function settingsFilePath(): string {
  return join(app.getPath('userData'), 'settings.json')
}

// Merges over DEFAULT_SETTINGS (rather than trusting the file's shape
// outright) so a settings.json written by an older version — missing
// fields this version added — still loads cleanly.
export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await readFile(settingsFilePath(), 'utf-8')
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await mkdir(app.getPath('userData'), { recursive: true })
  await writeFile(settingsFilePath(), JSON.stringify(settings, null, 2))
}
