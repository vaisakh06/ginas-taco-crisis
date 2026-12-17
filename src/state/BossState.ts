export type BossPhase = 'idle' | 'telegraph' | 'attack' | 'recover' | 'defeated'
export type BossAttack = 'shell' | 'charge' | 'fakeout'

export const BOSS_ATTACKS: readonly BossAttack[] = ['shell', 'charge', 'fakeout']

export class BossState {
  health = 4
  phase: BossPhase = 'idle'
  attackIndex = 0
  timer = 400

  readonly telegraphMs = 600
  readonly attackMs = 500
  readonly recoverMs = 900

  get attack(): BossAttack {
    return BOSS_ATTACKS[this.attackIndex % BOSS_ATTACKS.length]
  }

  get vulnerable(): boolean {
    return this.phase === 'recover'
  }

  get attacking(): boolean {
    return this.phase === 'attack'
  }

  get defeated(): boolean {
    return this.phase === 'defeated'
  }

  update(deltaMs: number): void {
    if (this.phase === 'defeated') return
    this.timer -= deltaMs
    if (this.timer > 0) return

    switch (this.phase) {
      case 'idle':
        this.phase = 'telegraph'
        this.timer = this.telegraphMs
        break
      case 'telegraph':
        this.phase = 'attack'
        this.timer = this.attackMs
        break
      case 'attack':
        this.phase = 'recover'
        this.timer = this.recoverMs
        this.attackIndex += 1
        break
      case 'recover':
        this.phase = 'telegraph'
        this.timer = this.telegraphMs
        break
    }
  }

  hit(): boolean {
    if (this.phase !== 'recover' || this.health <= 0) return false
    this.health -= 1
    if (this.health === 0) {
      this.phase = 'defeated'
      this.timer = 0
    } else {
      this.phase = 'idle'
      this.timer = 400
    }
    return true
  }

  reset(): void {
    this.health = 4
    this.phase = 'idle'
    this.attackIndex = 0
    this.timer = 400
  }
}
