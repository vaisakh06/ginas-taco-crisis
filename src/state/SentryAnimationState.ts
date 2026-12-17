import { SENTRY_SPRITES } from '../config/AssetManifest.ts'

export type SentryAnimation = 'idle' | 'patrol' | 'alert' | 'defeat'

export interface SentryAnimationInput {
  defeated: boolean
  alert: boolean
  moving: boolean
}

export function selectSentryAnimation(input: SentryAnimationInput): SentryAnimation {
  if (input.defeated) return 'defeat'
  if (input.alert) return 'alert'
  if (input.moving) return 'patrol'
  return 'idle'
}

export function sentryFlipX(direction: 1 | -1): boolean {
  return direction < 0
}

export function defeatAnimationMs(frames: number, fps: number): number {
  return Math.round((frames / fps) * 1000)
}

export function sentryTexturesReady(
  available: Set<string>,
  required: string[] = Object.values(SENTRY_SPRITES).map((def) => def.key),
): boolean {
  return required.every((key) => available.has(key))
}

// The rectangle and CAT label are shown only when no sprite visual exists.
export function sentryPlaceholderVisible(hasVisual: boolean): boolean {
  return !hasVisual
}
