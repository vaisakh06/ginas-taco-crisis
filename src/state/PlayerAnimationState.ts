export type PlayerAnimation = 'idle' | 'run' | 'jump' | 'fall' | 'dash' | 'death'

export interface PlayerAnimationInput {
  dead: boolean
  dashing: boolean
  airborne: boolean
  velocityY: number
  horizontalSpeed: number
}

export interface AfterimageInput {
  dashing: boolean
  reducedMotion: boolean
  time: number
  nextAt: number
}

export function shouldSpawnAfterimage(input: AfterimageInput): boolean {
  return input.dashing && !input.reducedMotion && input.time >= input.nextAt
}

export function effectsEnabled(reducedMotion: boolean): boolean {
  return !reducedMotion
}

export function selectPlayerAnimation(input: PlayerAnimationInput): PlayerAnimation {
  // Death outranks every other state; the caller keeps the placeholder flop
  // until dedicated death sprites exist. Dash outranks normal locomotion.
  if (input.dead) return 'death'
  if (input.dashing) return 'dash'
  if (input.airborne) return input.velocityY < 0 ? 'jump' : 'fall'
  if (input.horizontalSpeed > 10) return 'run'
  return 'idle'
}
