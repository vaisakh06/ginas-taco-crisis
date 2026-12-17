import { eventBus } from '../EventBus.ts'

export type GagTrigger =
  | 'enemy-hit'
  | 'death'
  | 'button'
  | 'checkpoint'
  | 'npc'
  | 'room-enter'
  | 'boss-intro'
  | 'secret'

export interface GagDefinition {
  id: string
  trigger: GagTrigger
  cooldownMs: number
  oncePerVisit: boolean
  oncePerRun?: boolean
  text: string
  tone?: 'info' | 'good' | 'bad'
}

export class ComedyDirector {
  private readonly now: () => number
  private readonly gags = new Map<string, GagDefinition>()
  private readonly lastFired = new Map<string, number>()
  private readonly visitFired = new Set<string>()
  private readonly runFired = new Set<string>()

  constructor(now: () => number = () => Date.now()) {
    this.now = now
  }

  register(gag: GagDefinition): void {
    this.gags.set(gag.id, gag)
  }

  trigger(trigger: GagTrigger): GagDefinition | null {
    const now = this.now()
    for (const gag of this.gags.values()) {
      if (gag.trigger !== trigger) continue
      if (gag.oncePerRun && this.runFired.has(gag.id)) continue
      if (gag.oncePerVisit && this.visitFired.has(gag.id)) continue
      const last = this.lastFired.get(gag.id)
      if (last !== undefined && now - last < gag.cooldownMs) continue

      this.lastFired.set(gag.id, now)
      if (gag.oncePerRun) this.runFired.add(gag.id)
      if (gag.oncePerVisit) this.visitFired.add(gag.id)
      eventBus.emit('hud:notify', { text: gag.text, tone: gag.tone ?? 'info' })
      return gag
    }
    return null
  }

  resetVisit(): void {
    this.visitFired.clear()
    for (const [id, gag] of this.gags) {
      if (gag.oncePerVisit) this.lastFired.delete(id)
    }
  }

  resetRun(): void {
    this.visitFired.clear()
    this.runFired.clear()
    this.lastFired.clear()
  }
}
