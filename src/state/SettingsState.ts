export interface GameSettings {
  musicVolume: number
  sfxVolume: number
  reducedMotion: boolean
}

export const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 0.6,
  sfxVolume: 0.8,
  reducedMotion: false,
}

export const VOLUME_STEP = 0.1

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, Math.round(value * 10) / 10))
}

export function stepVolume(current: number, delta: number): number {
  return clampVolume(current + delta)
}

export function normalizeSettings(raw: Partial<GameSettings> | undefined): GameSettings {
  return {
    musicVolume: clampVolume(raw?.musicVolume ?? DEFAULT_SETTINGS.musicVolume),
    sfxVolume: clampVolume(raw?.sfxVolume ?? DEFAULT_SETTINGS.sfxVolume),
    reducedMotion: raw?.reducedMotion === true,
  }
}

// The setting can force reduced motion on; the OS preference still applies.
export function resolveReducedMotion(saved: boolean, system: boolean): boolean {
  return saved || system
}

export type StartMode = 'fresh' | 'continue'

export interface SavedRunShape {
  checkpointId: string
  tacos: string[]
  tulips: string[]
  deaths: number
  completed: boolean
}

export function hasResumableRun(entry: SavedRunShape | undefined): boolean {
  if (!entry || entry.completed) return false
  return (
    entry.checkpointId !== 'start' ||
    entry.tacos.length > 0 ||
    entry.tulips.length > 0 ||
    entry.deaths > 0
  )
}

export function resolveStartMode(
  requested: 'play' | 'continue' | 'replay' | 'resume' | undefined,
  hasSavedRun: boolean,
): StartMode {
  if (requested === 'continue' || requested === 'resume') {
    return hasSavedRun ? 'continue' : 'fresh'
  }
  if (requested === 'play' || requested === 'replay') return 'fresh'
  // No explicit request keeps the original restore behaviour.
  return 'continue'
}
