import { ARENA_ASSETS, arenaTextureKey } from '../config/AssetManifest.ts'
import { GameConfig } from '../config/GameConfig.ts'
import { LEVEL_1, ROOMS } from '../data/LevelData.ts'

export const ARENA_ROOM_ID = 'l1_06'

export interface ArenaArea {
  id: string
  label: string
  startX: number
  endX: number
}

export interface ArenaPlacement {
  key: string
  x: number
  y: number
  area: string
  anchor: 'floor' | 'wall'
  backdrop?: boolean
  collidable: false
}

export const ARENA_AREAS: ArenaArea[] = [
  { id: 'entrance', label: 'Royal entrance', startX: 9600, endX: 9950 },
  { id: 'throne', label: 'Central throne backdrop', startX: 9950, endX: 10600 },
  { id: 'storage', label: 'Taco treasure storage', startX: 10600, endX: 10960 },
  { id: 'boundary', label: 'Decorative royal boundaries', startX: 10960, endX: 11136 },
]

export function arenaBounds(): { startX: number; endX: number; width: number; bottomY: number } {
  const room = ROOMS.find((entry) => entry.id === ARENA_ROOM_ID)
  if (!room) throw new Error(`Level 1 has no room ${ARENA_ROOM_ID}`)
  const ground = LEVEL_1.entities.find(
    (item) => item.type === 'ground' && item.room === ARENA_ROOM_ID,
  )
  // Derived from the actual ground so validation cannot drift from geometry.
  const bottomY = ground ? ground.y - (ground.height ?? 24) / 2 : 246
  return { startX: room.startX, endX: room.endX, width: room.endX - room.startX, bottomY }
}

export function isInsideArena(x: number): boolean {
  const bounds = arenaBounds()
  return x >= bounds.startX && x < bounds.endX
}

export const ARENA_PLACEMENTS: ArenaPlacement[] = [
  // Royal entrance.
  { key: 'gold-post', x: 9640, y: 246, area: 'entrance', anchor: 'floor', collidable: false },
  { key: 'banner-royal', x: 9640, y: 60, area: 'entrance', anchor: 'wall', collidable: false },
  { key: 'balustrade', x: 9800, y: 246, area: 'entrance', anchor: 'floor', collidable: false },
  { key: 'crown', x: 9800, y: 199, area: 'entrance', anchor: 'floor', collidable: false },
  { key: 'lamp-post', x: 9880, y: 246, area: 'entrance', anchor: 'floor', collidable: false },

  // Central throne backdrop (behind the fight).
  { key: 'pillar', x: 10050, y: 246, area: 'throne', anchor: 'floor', collidable: false },
  { key: 'throne-arch', x: 10320, y: 246, area: 'throne', anchor: 'floor', backdrop: true, collidable: false },
  { key: 'royal-drape', x: 10160, y: 120, area: 'throne', anchor: 'wall', backdrop: true, collidable: false },
  { key: 'pillar-short', x: 10520, y: 246, area: 'throne', anchor: 'floor', collidable: false },
  { key: 'brazier', x: 10580, y: 246, area: 'throne', anchor: 'floor', collidable: false },
  { key: 'banner-tall', x: 10440, y: 70, area: 'throne', anchor: 'wall', collidable: false },

  // Taco treasure storage.
  { key: 'taco-sack-crates', x: 10640, y: 246, area: 'storage', anchor: 'floor', collidable: false },
  { key: 'taco-crate', x: 10720, y: 246, area: 'storage', anchor: 'floor', collidable: false },
  { key: 'crate-stack', x: 10780, y: 246, area: 'storage', anchor: 'floor', collidable: false },
  { key: 'barrel-wide', x: 10830, y: 246, area: 'storage', anchor: 'floor', collidable: false },
  { key: 'treasure-chest', x: 10900, y: 246, area: 'storage', anchor: 'floor', collidable: false },
  { key: 'small-box', x: 10920, y: 204, area: 'storage', anchor: 'floor', collidable: false },

  // Decorative royal boundaries.
  { key: 'rope-fence', x: 11030, y: 246, area: 'boundary', anchor: 'floor', collidable: false },
  { key: 'ivy-planter', x: 11090, y: 246, area: 'boundary', anchor: 'floor', collidable: false },
  { key: 'hanging-ivy', x: 11100, y: 100, area: 'boundary', anchor: 'wall', collidable: false },
]

export function placementsForArea(areaId: string): ArenaPlacement[] {
  return ARENA_PLACEMENTS.filter((placement) => placement.area === areaId)
}

// Box centre. Floor props are bottom-anchored at y, wall props top-anchored.
export function placementBox(placement: ArenaPlacement): {
  x: number
  y: number
  width: number
  height: number
} {
  const def = ARENA_ASSETS[placement.key]
  const y = placement.anchor === 'wall' ? placement.y + def.height / 2 : placement.y - def.height / 2
  return { x: placement.x, y, width: def.width, height: def.height }
}

export function placementsAreValid(
  placements: ArenaPlacement[] = ARENA_PLACEMENTS,
): boolean {
  const bounds = arenaBounds()
  const seen = new Set<string>()
  for (const placement of placements) {
    const def = ARENA_ASSETS[placement.key]
    if (!def) return false
    if (!Number.isFinite(placement.x) || !Number.isFinite(placement.y)) return false
    if (placement.collidable !== false) return false
    const area = ARENA_AREAS.find((entry) => entry.id === placement.area)
    if (!area || placement.x < area.startX || placement.x >= area.endX) return false
    if (placement.x - def.width / 2 < bounds.startX || placement.x + def.width / 2 > bounds.endX) {
      return false
    }
    const top = placement.anchor === 'wall' ? placement.y : placement.y - def.height
    const bottom = placement.anchor === 'wall' ? placement.y + def.height : placement.y
    if (top < 0 || bottom > bounds.bottomY) return false
    const signature = `${placement.key}@${placement.x}@${placement.y}`
    if (seen.has(signature)) return false
    seen.add(signature)
  }
  return true
}

// Props must render behind every combat entity so warnings, shells, charges,
// health bars and prompts stay readable.
export function arenaReadabilityOrdered(): boolean {
  const arena = GameConfig.arena
  return (
    GameConfig.background.buildingDepth < arena.backdropDepth &&
    arena.backdropDepth < arena.surfaceDepth &&
    arena.surfaceDepth < arena.carpetDepth &&
    arena.carpetDepth < arena.propDepth &&
    arena.propDepth < arena.entityDepth
  )
}

export function arenaGrounds(): Array<{ x: number; y: number; width: number; height: number }> {
  return LEVEL_1.entities
    .filter((item) => item.type === 'ground' && item.room === ARENA_ROOM_ID)
    .map((item) => ({ x: item.x, y: item.y, width: item.width ?? 32, height: item.height ?? 24 }))
}

export function arenaTexturesAvailable(available: Set<string>): boolean {
  return Object.keys(ARENA_ASSETS).every((key) => available.has(arenaTextureKey(key)))
}

export function arenaTextureKeys(): string[] {
  return Object.keys(ARENA_ASSETS).map((key) => arenaTextureKey(key))
}

export function expectedArenaObjectCount(
  placements: ArenaPlacement[] = ARENA_PLACEMENTS,
): number {
  // surface band + fill band + carpet per ground, one gold boundary band,
  // plus one prop per placement
  return arenaGrounds().length * 3 + 1 + placements.length
}

export function tileCoverageFor(width: number, tileSize = 32): { fullTiles: number; remainder: number } {
  return { fullTiles: Math.floor(width / tileSize), remainder: width % tileSize }
}
