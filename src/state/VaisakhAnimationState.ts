import { VAISAKH_SPRITES } from '../config/AssetManifest.ts'

export type VaisakhAnimation = 'idle' | 'talk' | 'think' | 'shrug' | 'happy'

// Index-aligned with VAISAKH_LINES in VaisakhNPC; dialogue text is unchanged.
export const DIALOGUE_ANIMATIONS: readonly VaisakhAnimation[] = [
  'think',
  'shrug',
  'talk',
  'happy',
  'happy',
]

export function animationForDialogueIndex(index: number): VaisakhAnimation {
  return DIALOGUE_ANIMATIONS[index] ?? 'talk'
}

export function initialAnimation(): VaisakhAnimation {
  return 'idle'
}

export function animationAfterReaction(): VaisakhAnimation {
  return 'idle'
}

export function reactionDurationMs(animation: VaisakhAnimation): number {
  const def = VAISAKH_SPRITES[animation]
  return Math.round((def.frames / def.fps) * 1000) + 100
}

export function dialogueIndexFromGagId(id: string): number {
  const match = /^gag_box_advice_(\d+)$/.exec(id)
  return match ? Number(match[1]) - 1 : 0
}

export function vaisakhTexturesReady(
  available: Set<string>,
  required: string[] = Object.values(VAISAKH_SPRITES).map((def) => def.key),
): boolean {
  return required.every((key) => available.has(key))
}

export function vaisakhPlaceholderVisible(hasVisual: boolean): boolean {
  return !hasVisual
}

export function vaisakhFlipX(playerX: number, npcX: number): boolean {
  return playerX < npcX
}
