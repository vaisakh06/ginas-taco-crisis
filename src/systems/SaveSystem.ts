import { GameConfig } from '../config/GameConfig.ts'

export type SaveVersion = typeof GameConfig.save.version

export interface SaveData {
  version: SaveVersion
  settings: {
    musicVolume: number
    sfxVolume: number
    reducedMotion: boolean
  }
  progress: Record<
    string,
    {
      tacos: string[]
      tulips: string[]
      deaths: number
      checkpointId: string
      completed: boolean
      bestTimeMs: number | null
    }
  >
}

function defaultSave(): SaveData {
  return {
    version: GameConfig.save.version,
    settings: { musicVolume: 0.6, sfxVolume: 0.8, reducedMotion: false },
    progress: {},
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function clamp01(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : fallback
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((entry): entry is string => typeof entry === 'string')
}

function nonNegativeInt(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : 0
}

function positiveOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

function validate(raw: unknown): SaveData | null {
  if (!isRecord(raw) || raw.version !== GameConfig.save.version) return null
  const settings = isRecord(raw.settings) ? raw.settings : {}
  const progress = isRecord(raw.progress) ? raw.progress : {}
  const result = defaultSave()

  result.settings.musicVolume = clamp01(settings.musicVolume, result.settings.musicVolume)
  result.settings.sfxVolume = clamp01(settings.sfxVolume, result.settings.sfxVolume)
  result.settings.reducedMotion = settings.reducedMotion === true

  for (const [levelId, value] of Object.entries(progress)) {
    if (!isRecord(value)) continue
    result.progress[levelId] = {
      tacos: stringArray(value.tacos),
      tulips: stringArray(value.tulips),
      deaths: nonNegativeInt(value.deaths),
      checkpointId: typeof value.checkpointId === 'string' ? value.checkpointId : 'start',
      completed: value.completed === true,
      bestTimeMs: positiveOrNull(value.bestTimeMs),
    }
  }
  return result
}

function migrate(raw: Record<string, unknown>): SaveData | null {
  if (raw.version === GameConfig.save.version) return validate(raw)
  // Only v1 exists today; treat older/unversioned records as legacy v0 and
  // validate their fields under the current schema.
  if (typeof raw.version === 'number' && raw.version < GameConfig.save.version) {
    return validate({ ...raw, version: GameConfig.save.version })
  }
  console.warn('[SaveSystem] unknown save version; using fresh data')
  return null
}

function resolveStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    // Accessing localStorage can throw when storage is disabled.
    return null
  }
}

export class SaveSystem {
  private readonly key: string
  private readonly storage: Storage | null
  private data: SaveData
  private warned = false

  constructor(key: string = GameConfig.save.key, storage: Storage | null = resolveStorage()) {
    this.key = key
    this.storage = storage
    this.data = this.load()
  }

  get(): SaveData {
    return this.data
  }

  update(mutator: (draft: SaveData) => void): void {
    mutator(this.data)
    this.write()
  }

  flush(): void {
    this.write()
  }

  reset(): SaveData {
    this.data = defaultSave()
    try {
      this.storage?.removeItem(this.key)
      this.storage?.removeItem(`${this.key}.corrupt`)
    } catch {
      this.warn('could not clear saved data')
    }
    this.write()
    return this.data
  }

  private load(): SaveData {
    let rawText: string | null = null
    try {
      rawText = this.storage?.getItem(this.key) ?? null
    } catch {
      this.warn('storage unavailable; using in-memory save')
    }
    if (rawText === null) return defaultSave()

    try {
      const parsed: unknown = JSON.parse(rawText)
      if (!isRecord(parsed)) throw new Error('save root is not an object')
      const migrated = migrate(parsed)
      if (migrated) return migrated
      this.preserveCorrupt(rawText)
      this.warn('unrecognised save; using fresh data')
    } catch {
      this.preserveCorrupt(rawText)
      this.warn('corrupted save; using fresh data')
    }
    return defaultSave()
  }

  private preserveCorrupt(rawText: string): void {
    try {
      this.storage?.setItem(`${this.key}.corrupt`, rawText)
    } catch {
      // Best effort only; never discard the original silently.
    }
  }

  private write(): void {
    try {
      this.storage?.setItem(this.key, JSON.stringify(this.data))
    } catch {
      this.warn('could not write save; continuing in memory')
    }
  }

  private warn(message: string): void {
    if (this.warned) return
    this.warned = true
    console.warn(`[SaveSystem] ${message}`)
  }
}
