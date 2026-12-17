import { BOSS_SPRITES } from '../config/AssetManifest.ts'
import type { BossAttack, BossPhase } from './BossState.ts'

export type BossAnimation =
  | 'idle'
  | 'warning'
  | 'toss'
  | 'charge'
  | 'fakeout'
  | 'recovery'
  | 'defeat'

export interface BossVisualState {
  phase: BossPhase
  attack: BossAttack
  defeated: boolean
  attacking: boolean
  vulnerable: boolean
}

const ATTACK_ANIMATIONS: Record<BossAttack, BossAnimation> = {
  shell: 'toss',
  charge: 'charge',
  fakeout: 'fakeout',
}

export function animationForBossState(state: BossVisualState): BossAnimation {
  if (state.defeated) return 'defeat'
  if (state.phase === 'telegraph') return 'warning'
  if (state.attacking) return ATTACK_ANIMATIONS[state.attack]
  if (state.vulnerable) return 'recovery'
  return 'idle'
}

export function animationDurationMs(animation: BossAnimation): number {
  const def = BOSS_SPRITES[animation]
  return Math.round((def.frames / def.fps) * 1000)
}

export function bossFlipX(playerX: number, bossX: number): boolean {
  return playerX < bossX
}

export function bossTexturesReady(
  available: Set<string>,
  required: string[] = Object.values(BOSS_SPRITES).map((def) => def.key),
): boolean {
  return required.every((key) => available.has(key))
}

export function bossPlaceholderVisible(hasVisual: boolean): boolean {
  return !hasVisual
}
