export interface TouchState {
  left: boolean
  right: boolean
  jump: boolean
  dash: boolean
  use: boolean
}

export const IDLE_TOUCH: TouchState = {
  left: false,
  right: false,
  jump: false,
  dash: false,
  use: false,
}

export function releaseTouch(): TouchState {
  return { ...IDLE_TOUCH }
}

export function movementDirection(state: TouchState): -1 | 0 | 1 {
  if (state.left && !state.right) return -1
  if (state.right && !state.left) return 1
  return 0
}

// Phaser tracks one touch pointer by default; move + jump needs at least two.
export const REQUIRED_TOUCH_POINTERS = 4

export interface JumpCutInput {
  held: boolean
  alreadyCut: boolean
  elapsedSinceJumpMs: number
  minHoldMs: number
}

// A short tap must not be cut on the same frame it starts, or the jump
// collapses to a hop (the main mobile reachability defect).
export function shouldApplyJumpCut(input: JumpCutInput): boolean {
  if (input.held || input.alreadyCut) return false
  return input.elapsedSinceJumpMs >= input.minHoldMs
}

export function portraitOverlayVisible(portrait: boolean, touch: boolean): boolean {
  return portrait && touch
}
