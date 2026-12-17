export type EnemyContact = 'none' | 'stomp' | 'hurt'

export class EnemyState {
  readonly id: string
  readonly y: number
  readonly minX: number
  readonly maxX: number
  readonly speed: number
  x: number
  direction: 1 | -1
  alive = true
  alerted = false

  private readonly startX: number
  private readonly startDirection: 1 | -1

  constructor(
    id: string,
    y: number,
    minX: number,
    maxX: number,
    speed: number,
    startX: number,
    startDirection: 1 | -1 = 1,
  ) {
    this.id = id
    this.y = y
    this.minX = minX
    this.maxX = maxX
    this.speed = speed
    this.startX = startX
    this.startDirection = startDirection
    this.x = startX
    this.direction = startDirection
  }

  update(deltaMs: number): void {
    if (!this.alive) return
    this.x += this.speed * (deltaMs / 1000) * this.direction
    if (this.x >= this.maxX) {
      this.x = this.maxX
      this.direction = -1
      this.alerted = true
    } else if (this.x <= this.minX) {
      this.x = this.minX
      this.direction = 1
      this.alerted = true
    }
  }

  contact(
    playerX: number,
    playerY: number,
    playerVelocityY: number,
    invulnerable: boolean,
  ): EnemyContact {
    if (!this.alive || Math.abs(playerX - this.x) > 18) return 'none'
    if (Math.abs(playerY - this.y) > 26) return 'none'
    const playerBottom = playerY + 14
    if (playerVelocityY > 0 && playerBottom <= this.y - 6) return 'stomp'
    return invulnerable ? 'none' : 'hurt'
  }

  defeat(): void {
    this.alive = false
  }

  reset(): void {
    this.alive = true
    this.alerted = false
    this.x = this.startX
    this.direction = this.startDirection
  }
}
