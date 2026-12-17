export interface GameEvents {
  'run:taco': { id: string; count: number; total: number }
  'run:tulip': { id: string; count: number; total: number }
  'run:death': { count: number; message: string }
  'run:checkpoint': { id: string; x: number; y: number }
  'run:dash': { readyAt: number }
  'run:complete': { tacos: number; tulips: number; deaths: number }
  'hud:notify': { text: string; tone: 'info' | 'good' | 'bad' }
}

type Listener = (payload: unknown) => void

class TypedEventBus {
  private readonly listeners = new Map<keyof GameEvents, Set<Listener>>()

  on<K extends keyof GameEvents>(
    event: K,
    handler: (payload: GameEvents[K]) => void,
  ): () => void {
    let bucket = this.listeners.get(event)
    if (!bucket) {
      bucket = new Set<Listener>()
      this.listeners.set(event, bucket)
    }
    const target = bucket
    const listener = handler as Listener
    target.add(listener)
    return () => {
      target.delete(listener)
      if (target.size === 0) this.listeners.delete(event)
    }
  }

  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void {
    const bucket = this.listeners.get(event)
    if (!bucket) return
    for (const listener of bucket) listener(payload)
  }

  clear(): void {
    this.listeners.clear()
  }
}

export const eventBus = new TypedEventBus()
