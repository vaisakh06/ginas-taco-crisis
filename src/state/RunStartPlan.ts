export interface SavedRunRecord {
  tacos: string[]
  tulips: string[]
  deaths: number
  checkpointId: string
  completed: boolean
  bestTimeMs: number | null
}

export interface CheckpointPosition {
  id: string
  x: number
  y: number
}

export interface RunStartPlan {
  tacos: string[]
  tulips: string[]
  deaths: number
  checkpointId: string
  spawn: { x: number; y: number }
  isReplay: boolean
}

export interface RunStartOptions {
  validTacoIds: Set<string>
  validTulipIds: Set<string>
  checkpoints: CheckpointPosition[]
  levelSpawn: { x: number; y: number }
}

export function planRunStart(
  saved: SavedRunRecord | undefined,
  options: RunStartOptions,
): RunStartPlan {
  const fresh: RunStartPlan = {
    tacos: [],
    tulips: [],
    deaths: 0,
    checkpointId: 'start',
    spawn: options.levelSpawn,
    isReplay: false,
  }

  if (!saved) return fresh

  // A completed save is a record of a finished run, never a resume point.
  // Replay begins a new run with no run-specific state carried over.
  if (saved.completed) return { ...fresh, isReplay: true }

  const checkpoint = options.checkpoints.find((entry) => entry.id === saved.checkpointId)
  return {
    tacos: saved.tacos.filter((id) => options.validTacoIds.has(id)),
    tulips: saved.tulips.filter((id) => options.validTulipIds.has(id)),
    deaths: saved.deaths,
    checkpointId: checkpoint ? checkpoint.id : 'start',
    spawn: checkpoint ? { x: checkpoint.x, y: checkpoint.y } : options.levelSpawn,
    isReplay: false,
  }
}
