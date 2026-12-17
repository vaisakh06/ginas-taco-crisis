export function withinRadius(dx: number, dy: number, radius: number): boolean {
  return dx * dx + dy * dy <= radius * radius
}

export function standingCentreY(y: number, height: number, playerHalfHeight = 14): number {
  return y - height / 2 - playerHalfHeight
}

export function maxJumpHeight(jumpVelocityMagnitude: number, gravity: number): number {
  return (jumpVelocityMagnitude * jumpVelocityMagnitude) / (2 * gravity)
}

export function runJumpHorizontalReach(
  speed: number,
  jumpVelocityMagnitude: number,
  gravity: number,
): number {
  return speed * ((2 * jumpVelocityMagnitude) / gravity)
}
