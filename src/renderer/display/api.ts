import type { DisplayApi } from '../../preload/display'

export const api: DisplayApi = (window as unknown as { scriptureAI: DisplayApi }).scriptureAI
