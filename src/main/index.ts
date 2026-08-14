import { app, BrowserWindow, screen } from 'electron'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { registerIpcHandlers } from './ipc'
import { getLinuxAddonLibraryDir } from './whisper/nativeLibraryPath'

// On Linux, whisper-node-addon's native module can only find its bundled
// .so files via LD_LIBRARY_PATH, and that only takes effect if it's set
// *before* the process starts — mutating process.env at runtime doesn't
// reach the dynamic linker. So if it's missing, relaunch the whole app with
// it set, once (the check below is what prevents relaunching forever).
function relaunchWithLibraryPathIfNeeded(): boolean {
  if (process.platform !== 'linux') return false

  const platformDir = getLinuxAddonLibraryDir()
  const existing = process.env.LD_LIBRARY_PATH ?? ''
  if (existing.split(':').includes(platformDir)) return false

  spawn(process.execPath, process.argv.slice(1), {
    env: { ...process.env, LD_LIBRARY_PATH: existing ? `${platformDir}:${existing}` : platformDir },
    detached: true,
    stdio: 'inherit'
  }).unref()
  return true
}

if (relaunchWithLibraryPathIfNeeded()) {
  app.exit(0)
}

let controlWindow: BrowserWindow | null = null
let displayWindow: BrowserWindow | null = null

function rendererUrl(name: 'control' | 'display'): string {
  const devServerUrl = process.env.ELECTRON_RENDERER_URL
  if (devServerUrl) return `${devServerUrl}/${name}/index.html`
  return `file://${join(__dirname, `../renderer/${name}/index.html`)}`
}

function preloadPath(name: 'control' | 'display'): string {
  return join(__dirname, `../preload/${name}.mjs`)
}

function createControlWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1360,
    height: 800,
    title: 'Scripture AI — Control',
    webPreferences: {
      preload: preloadPath('control'),
      contextIsolation: true,
      sandbox: false
    }
  })
  win.loadURL(rendererUrl('control'))
  win.on('closed', () => {
    controlWindow = null
    displayWindow?.close()
  })
  return win
}

function createDisplayWindow(): BrowserWindow {
  const displays = screen.getAllDisplays()
  const externalDisplay = displays.find((d) => d.id !== screen.getPrimaryDisplay().id)

  // With no second monitor connected (e.g. during dev/testing on a laptop),
  // fullscreening on the only display would bury the Control window behind
  // it. Open windowed and off to the side instead; setDisplayWindowTarget
  // (an explicit operator choice) still fullscreens for real projector use.
  const isSingleDisplay = !externalDisplay
  const target = externalDisplay ?? displays[0]

  const win = new BrowserWindow({
    x: isSingleDisplay ? target.bounds.x + 60 : target.bounds.x,
    y: isSingleDisplay ? target.bounds.y + 60 : target.bounds.y,
    width: isSingleDisplay ? 960 : target.bounds.width,
    height: isSingleDisplay ? 540 : target.bounds.height,
    frame: isSingleDisplay,
    title: 'Scripture AI — Display',
    backgroundColor: '#000000',
    webPreferences: {
      preload: preloadPath('display'),
      contextIsolation: true,
      sandbox: false
    }
  })
  win.loadURL(rendererUrl('display'))
  if (!isSingleDisplay) win.setFullScreen(true)
  win.on('closed', () => {
    displayWindow = null
  })
  return win
}

app.whenReady().then(() => {
  controlWindow = createControlWindow()
  displayWindow = createDisplayWindow()

  registerIpcHandlers({
    getControlWindow: () => controlWindow,
    getDisplayWindow: () => displayWindow,
    setDisplayWindowTarget: (displayId: number) => {
      const allDisplays = screen.getAllDisplays()
      const target = allDisplays.find((d) => d.id === displayId)
      if (!target || !displayWindow) return
      displayWindow.setFullScreen(false)
      // Only fullscreen when there's actually more than one screen — on a
      // single-monitor machine, fullscreening the only display would bury
      // the Control window (see createDisplayWindow for the same reasoning).
      if (allDisplays.length > 1) {
        displayWindow.setBounds(target.bounds)
        displayWindow.setFullScreen(true)
      } else {
        displayWindow.setBounds({ ...target.bounds, x: target.bounds.x + 60, y: target.bounds.y + 60, width: 960, height: 540 })
      }
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      controlWindow = createControlWindow()
      displayWindow = createDisplayWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
