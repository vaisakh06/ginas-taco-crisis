import { eventBus } from '../systems/EventBus.ts'

export interface SavedLevelProgress {
  tacos: string[]
  tulips: string[]
  deaths: number
  checkpointId: string
  completed: boolean
  elapsedMs: number
}

export class RunState {
  readonly levelId: string
  readonly totalTacos: number
  readonly totalTulips: number
  readonly tacos = new Set<string>()
  readonly tulips = new Set<string>()
  deaths = 0
  checkpointId = 'start'
  checkpointX: number
  checkpointY: number
  completed = false
  elapsedMs = 0

  constructor(
    levelId: string,
    totalTacos: number,
    totalTulips: number,
    spawn: { x: number; y: number },
  ) {
    this.levelId = levelId
    this.totalTacos = totalTacos
    this.totalTulips = totalTulips
    this.checkpointX = spawn.x
    this.checkpointY = spawn.y
  }

  collectTaco(id: string): boolean {
    if (this.tacos.has(id)) return false
    this.tacos.add(id)
    eventBus.emit('run:taco', { id, count: this.tacos.size, total: this.totalTacos })
    return true
  }

  collectTulip(id: string): boolean {
    if (this.tulips.has(id)) return false
    this.tulips.add(id)
    eventBus.emit('run:tulip', { id, count: this.tulips.size, total: this.totalTulips })
    return true
  }

  die(message: string): void {
    this.deaths += 1
    eventBus.emit('run:death', { count: this.deaths, message })
  }

  activateCheckpoint(id: string, x: number, y: number): boolean {
    if (this.checkpointId === id) return false
    this.checkpointId = id
    this.checkpointX = x
    this.checkpointY = y
    eventBus.emit('run:checkpoint', { id, x, y })
    return true
  }

  noteDash(readyAt: number): void {
    eventBus.emit('run:dash', { readyAt })
  }

  complete(): boolean {
    if (this.completed) return false
    this.completed = true
    eventBus.emit('run:complete', {
      tacos: this.tacos.size,
      tulips: this.tulips.size,
      deaths: this.deaths,
    })
    return true
  }

  tick(deltaMs: number): void {
    if (!this.completed) this.elapsedMs += deltaMs
  }

  // Restoring a saved run is silent: no notifications for a load.
  restore(progress: SavedLevelProgress, spawn: { x: number; y: number }): void {
    for (const id of progress.tacos) this.tacos.add(id)
    for (const id of progress.tulips) this.tulips.add(id)
    this.deaths = progress.deaths
    this.checkpointId = progress.checkpointId
    this.checkpointX = spawn.x
    this.checkpointY = spawn.y
    this.completed = progress.completed
    this.elapsedMs = progress.elapsedMs
  }

  toSavedProgress(): SavedLevelProgress {
    return {
      tacos: [...this.tacos],
      tulips: [...this.tulips],
      deaths: this.deaths,
      checkpointId: this.checkpointId,
      completed: this.completed,
      elapsedMs: this.elapsedMs,
    }
  }
}
