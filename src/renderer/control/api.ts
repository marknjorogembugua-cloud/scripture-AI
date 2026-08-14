import type { ControlApi } from '../../preload/control'

// contextBridge exposes this at runtime; typed locally rather than via a
// `declare global` augmentation so it doesn't collide with the display
// window's differently-shaped `window.scriptureAI` under one tsc program.
export const api: ControlApi = (window as unknown as { scriptureAI: ControlApi }).scriptureAI
