import { ROOFTOP_ASSETS, rooftopTextureKey } from '../config/AssetManifest.ts'
import { GameConfig } from '../config/GameConfig.ts'
import { LEVEL_1, ROOMS } from '../data/LevelData.ts'

export const ROOFTOP_ROOMS = ['l1_03', 'l1_05'] as const
export const PRIMARY_ROOFTOP_ROOM = 'l1_03'
export const LATER_ROOFTOP_ROOM = 'l1_05'

export interface RooftopArea {
  id: string
  label: string
  startX: number
  endX: number
}

export interface RooftopPlacement {
  key: string
  x: number
  y: number
  room: string
  area: string
  anchor: 'floor' | 'wall'
  collidable: false
}

// Getaway Lane keeps a single loose area label rather than themed zones.
export const KNOWN_AREA_IDS: readonly string[] = [
  'laundry',
  'utility',
  'garden',
  'relaxation',
  'getaway',
]

export const ROOFTOP_AREAS: RooftopArea[] = [
  { id: 'laundry', label: 'Laundry area', startX: 3456, endX: 4200 },
  { id: 'utility', label: 'Utility area', startX: 4200, endX: 4600 },
  { id: 'garden', label: 'Garden area', startX: 4600, endX: 5100 },
  { id: 'relaxation', label: 'Relaxation area', startX: 5100, endX: 5504 },
]

export const ROOFTOP_PLACEMENTS: RooftopPlacement[] = [
  { key: 'chimney-single', x: 3500, y: 246, room: 'l1_03', area: 'laundry', anchor: 'floor', collidable: false },
  { key: 'ac-unit', x: 3580, y: 246, room: 'l1_03', area: 'laundry', anchor: 'floor', collidable: false },
  // Wall props hang from a line: y is the top edge.
  { key: 'laundry-1', x: 3800, y: 108, room: 'l1_03', area: 'laundry', anchor: 'wall', collidable: false },
  { key: 'chimney-double', x: 4100, y: 246, room: 'l1_03', area: 'laundry', anchor: 'floor', collidable: false },
  { key: 'vent-grille', x: 4400, y: 246, room: 'l1_03', area: 'utility', anchor: 'floor', collidable: false },
  { key: 'water-tower-warm', x: 4470, y: 246, room: 'l1_03', area: 'utility', anchor: 'floor', collidable: false },
  { key: 'railing', x: 4560, y: 246, room: 'l1_03', area: 'utility', anchor: 'floor', collidable: false },
  { key: 'laundry-2', x: 5000, y: 108, room: 'l1_03', area: 'garden', anchor: 'wall', collidable: false },
  { key: 'tulip-planter', x: 4950, y: 246, room: 'l1_03', area: 'garden', anchor: 'floor', collidable: false },
  { key: 'ivy-planter', x: 5040, y: 246, room: 'l1_03', area: 'garden', anchor: 'floor', collidable: false },
  { key: 'roof-access', x: 5150, y: 246, room: 'l1_03', area: 'relaxation', anchor: 'floor', collidable: false },
  { key: 'hanging-plant', x: 5300, y: 112, room: 'l1_03', area: 'relaxation', anchor: 'wall', collidable: false },
  { key: 'bench', x: 5250, y: 246, room: 'l1_03', area: 'relaxation', anchor: 'floor', collidable: false },
  { key: 'small-bench', x: 5320, y: 246, room: 'l1_03', area: 'relaxation', anchor: 'floor', collidable: false },
  { key: 'sleeping-cat', x: 5360, y: 246, room: 'l1_03', area: 'relaxation', anchor: 'floor', collidable: false },

  { key: 'water-tower-lilac', x: 7350, y: 246, room: 'l1_05', area: 'getaway', anchor: 'floor', collidable: false },
  { key: 'vent-pipe', x: 8200, y: 246, room: 'l1_05', area: 'getaway', anchor: 'floor', collidable: false },
  { key: 'bench', x: 9200, y: 246, room: 'l1_05', area: 'getaway', anchor: 'floor', collidable: false },
  { key: 'rope-fence', x: 9480, y: 246, room: 'l1_05', area: 'getaway', anchor: 'floor', collidable: false },
]

export function placementsForRoom(room: string): RooftopPlacement[] {
  return ROOFTOP_PLACEMENTS.filter((placement) => placement.room === room)
}

export function placementsForArea(areaId: string): RooftopPlacement[] {
  return ROOFTOP_PLACEMENTS.filter((placement) => placement.area === areaId)
}

// Returns the box centre. Floor props are bottom-anchored at y; wall props are
// top-anchored at y (they hang from a line).
export function placementBox(placement: RooftopPlacement): {
  x: number
  y: number
  width: number
  height: number
} {
  const def = ROOFTOP_ASSETS[placement.key]
  const y = placement.anchor === 'wall' ? placement.y + def.height / 2 : placement.y - def.height / 2
  return { x: placement.x, y, width: def.width, height: def.height }
}

export function placementTop(placement: RooftopPlacement): number {
  const box = placementBox(placement)
  return box.y - box.height / 2
}

function roomFor(roomId: string): { startX: number; endX: number } {
  const room = ROOMS.find((entry) => entry.id === roomId)
  if (!room) throw new Error(`Level 1 has no room ${roomId}`)
  return { startX: room.startX, endX: room.endX }
}

export function placementsAreValid(
  placements: RooftopPlacement[] = ROOFTOP_PLACEMENTS,
): boolean {
  const seen = new Set<string>()
  for (const placement of placements) {
    const def = ROOFTOP_ASSETS[placement.key]
    if (!def) return false
    if (placement.collidable !== false) return false
    if (!(ROOFTOP_ROOMS as readonly string[]).includes(placement.room)) return false
    const room = roomFor(placement.room)
    if (placement.x - def.width / 2 < room.startX || placement.x + def.width / 2 > room.endX) {
      return false
    }
    const top = placement.anchor === 'wall' ? placement.y : placement.y - def.height
    const bottom = placement.anchor === 'wall' ? placement.y + def.height : placement.y
    if (top < 0 || bottom > 270) return false
    if (!KNOWN_AREA_IDS.includes(placement.area)) return false
    if (placement.room === PRIMARY_ROOFTOP_ROOM) {
      const area = ROOFTOP_AREAS.find((entry) => entry.id === placement.area)
      if (!area || placement.x < area.startX || placement.x >= area.endX) return false
    }
    const signature = `${placement.key}@${placement.x}@${placement.y}`
    if (seen.has(signature)) return false
    seen.add(signature)
  }
  return true
}

export function rooftopGrounds(room: string): Array<{ x: number; y: number; width: number; height: number }> {
  return LEVEL_1.entities
    .filter((item) => item.type === 'ground' && item.room === room)
    .map((item) => ({
      x: item.x,
      y: item.y,
      width: item.width ?? 32,
      height: item.height ?? 24,
    }))
}

export function rooftopPlatforms(room: string): Array<{ id: string; x: number; y: number; width: number; height: number }> {
  return LEVEL_1.entities
    .filter((item) => item.type === 'platform' && item.room === room)
    .map((item) => ({
      id: item.id,
      x: item.x,
      y: item.y,
      width: item.width ?? 32,
      height: item.height ?? 12,
    }))
}

export function rooftopTexturesAvailable(available: Set<string>): boolean {
  return Object.keys(ROOFTOP_ASSETS).every((key) => available.has(rooftopTextureKey(key)))
}

export function rooftopTextureKeys(): string[] {
  return Object.keys(ROOFTOP_ASSETS).map((key) => rooftopTextureKey(key))
}

export function expectedRooftopObjectCount(
  placements: RooftopPlacement[] = ROOFTOP_PLACEMENTS,
): number {
  // two ground bands per ground + one ledge per platform + one prop per placement
  const grounds = rooftopGrounds(PRIMARY_ROOFTOP_ROOM).length + rooftopGrounds(LATER_ROOFTOP_ROOM).length
  const platforms = rooftopPlatforms(PRIMARY_ROOFTOP_ROOM).length
  return grounds * 2 + platforms + placements.length
}

export function rooftopDepthOrdered(): boolean {
  const rooftop = GameConfig.rooftop
  return (
    GameConfig.background.buildingDepth < rooftop.surfaceDepth &&
    rooftop.surfaceDepth < rooftop.ledgeDepth &&
    rooftop.ledgeDepth < rooftop.propDepth &&
    rooftop.propDepth < rooftop.entityDepth
  )
}

export function tileCoverageFor(width: number, tileSize = 32): { fullTiles: number; remainder: number } {
  return { fullTiles: Math.floor(width / tileSize), remainder: width % tileSize }
}
