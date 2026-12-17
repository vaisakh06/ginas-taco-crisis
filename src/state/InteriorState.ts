import { INTERIOR_ASSETS, interiorTextureKey } from '../config/AssetManifest.ts'
import { GameConfig } from '../config/GameConfig.ts'
import { LEVEL_1, ROOMS } from '../data/LevelData.ts'

export const INTERIOR_ROOM_ID = 'l1_04'

export interface InteriorArea {
  id: string
  label: string
  startX: number
  endX: number
}

export interface InteriorPlacement {
  key: string
  x: number
  y: number
  area: string
  anchor: 'floor' | 'wall'
  collidable: false
}

export interface ShopBounds {
  startX: number
  endX: number
  width: number
  bottomY: number
}

export const INTERIOR_AREAS: InteriorArea[] = [
  { id: 'dining', label: 'Dining area', startX: 5504, endX: 6000 },
  { id: 'serving', label: 'Serving area', startX: 6000, endX: 6480 },
  { id: 'storage', label: 'Storage area', startX: 6480, endX: 6900 },
  { id: 'kitchen', label: 'Kitchen area', startX: 6900, endX: 7296 },
]

export const INTERIOR_EDGE_STRIPS_PER_SIDE = 4
export const INTERIOR_EDGE_STRIPS = INTERIOR_EDGE_STRIPS_PER_SIDE * 2
export const INTERIOR_WALL_DETAIL_POSITIONS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 5850, y: 88 },
  { x: 6700, y: 100 },
]
export const INTERIOR_WALL_DETAIL_COUNT = INTERIOR_WALL_DETAIL_POSITIONS.length

export function shopBounds(): ShopBounds {
  const room = ROOMS.find((entry) => entry.id === INTERIOR_ROOM_ID)
  if (!room) throw new Error(`Level 1 has no room ${INTERIOR_ROOM_ID}`)
  return {
    startX: room.startX,
    endX: room.endX,
    width: room.endX - room.startX,
    bottomY: GameConfig.interior.wallBottomY,
  }
}

export function isInsideShop(x: number): boolean {
  const bounds = shopBounds()
  return x >= bounds.startX && x < bounds.endX
}

// Floor-anchored props use y as their bottom edge; wall props hang from y.
export const INTERIOR_PLACEMENTS: InteriorPlacement[] = [
  { key: 'booth', x: 5600, y: 246, area: 'dining', anchor: 'floor', collidable: false },
  { key: 'stool', x: 5680, y: 246, area: 'dining', anchor: 'floor', collidable: false },
  { key: 'table', x: 5720, y: 246, area: 'dining', anchor: 'floor', collidable: false },
  { key: 'tulip-pot', x: 5780, y: 246, area: 'dining', anchor: 'floor', collidable: false },
  { key: 'bench', x: 5830, y: 246, area: 'dining', anchor: 'floor', collidable: false },
  { key: 'plant-pot', x: 5920, y: 246, area: 'dining', anchor: 'floor', collidable: false },
  { key: 'lamp-2', x: 5600, y: 140, area: 'dining', anchor: 'wall', collidable: false },
  { key: 'poster-meow', x: 5850, y: 170, area: 'dining', anchor: 'wall', collidable: false },

  { key: 'taco-picture', x: 6010, y: 160, area: 'serving', anchor: 'wall', collidable: false },
  { key: 'hanging-plant', x: 6050, y: 130, area: 'serving', anchor: 'wall', collidable: false },
  { key: 'counter', x: 6120, y: 246, area: 'serving', anchor: 'floor', collidable: false },
  { key: 'menu', x: 6120, y: 168, area: 'serving', anchor: 'wall', collidable: false },
  { key: 'stool', x: 6220, y: 246, area: 'serving', anchor: 'floor', collidable: false },
  { key: 'lamp-1', x: 6260, y: 150, area: 'serving', anchor: 'wall', collidable: false },
  { key: 'poster-happiness', x: 6300, y: 170, area: 'serving', anchor: 'wall', collidable: false },

  { key: 'ingredient-shelf', x: 6500, y: 246, area: 'storage', anchor: 'floor', collidable: false },
  { key: 'tulip-picture', x: 6500, y: 150, area: 'storage', anchor: 'wall', collidable: false },
  { key: 'notice-board', x: 6640, y: 160, area: 'storage', anchor: 'wall', collidable: false },
  { key: 'dish-shelf', x: 6740, y: 246, area: 'storage', anchor: 'floor', collidable: false },
  { key: 'crates', x: 6840, y: 246, area: 'storage', anchor: 'floor', collidable: false },

  { key: 'prep-table', x: 7060, y: 246, area: 'kitchen', anchor: 'floor', collidable: false },
  { key: 'utensils', x: 7000, y: 160, area: 'kitchen', anchor: 'wall', collidable: false },
  { key: 'stove', x: 7160, y: 246, anchor: 'floor', area: 'kitchen', collidable: false },
  { key: 'hood', x: 7160, y: 170, area: 'kitchen', anchor: 'wall', collidable: false },
  { key: 'fridge', x: 7240, y: 246, area: 'kitchen', anchor: 'floor', collidable: false },
  { key: 'paw-banner', x: 7240, y: 120, area: 'kitchen', anchor: 'wall', collidable: false },

  { key: 'string-lights', x: 5900, y: 43, area: 'dining', anchor: 'wall', collidable: false },
  { key: 'string-lights', x: 6600, y: 43, area: 'storage', anchor: 'wall', collidable: false },
]

export function placementsForArea(areaId: string): InteriorPlacement[] {
  return INTERIOR_PLACEMENTS.filter((placement) => placement.area === areaId)
}

// Screen-space box for a placement, anchored at the bottom of the artwork.
export function placementBox(placement: InteriorPlacement): {
  x: number
  y: number
  width: number
  height: number
} {
  const def = INTERIOR_ASSETS[placement.key]
  return {
    x: placement.x,
    y: placement.y - def.height / 2,
    width: def.width,
    height: def.height,
  }
}

export function placementsAreValid(
  placements: InteriorPlacement[] = INTERIOR_PLACEMENTS,
): boolean {
  const bounds = shopBounds()
  const seen = new Set<string>()
  for (const placement of placements) {
    const def = INTERIOR_ASSETS[placement.key]
    if (!def) return false
    if (placement.collidable !== false) return false
    const area = INTERIOR_AREAS.find((entry) => entry.id === placement.area)
    if (!area || placement.x < area.startX || placement.x >= area.endX) return false
    const half = def.width / 2
    if (placement.x - half < bounds.startX || placement.x + half > bounds.endX) return false
    if (placement.y - def.height < 0 || placement.y > bounds.bottomY) return false
    const signature = `${placement.key}@${placement.x}@${placement.y}`
    if (seen.has(signature)) return false
    seen.add(signature)
  }
  return true
}

export function floorSegments(): Array<{ x: number; y: number; width: number; height: number }> {
  return LEVEL_1.entities
    .filter((item) => item.type === 'ground' && item.room === INTERIOR_ROOM_ID)
    .map((item) => ({
      x: item.x,
      y: item.y,
      width: item.width ?? 32,
      height: item.height ?? 24,
    }))
}

export function shopPlatforms(): Array<{ id: string; x: number; y: number; width: number; height: number }> {
  return LEVEL_1.entities
    .filter((item) => item.type === 'platform' && item.room === INTERIOR_ROOM_ID)
    .map((item) => ({
      id: item.id,
      x: item.x,
      y: item.y,
      width: item.width ?? 32,
      height: item.height ?? 12,
    }))
}

export function pickInteriorTile(keys: string[], index: number): string {
  if (keys.length === 0) return ''
  return keys[Math.abs(index) % keys.length]
}

export function interiorTexturesReady(available: Set<string>): boolean {
  return Object.keys(INTERIOR_ASSETS).every((key) => available.has(interiorTextureKey(key)))
}

export function interiorTextureKeys(): string[] {
  return Object.keys(INTERIOR_ASSETS).map((key) => interiorTextureKey(key))
}

export function expectedInteriorObjectCount(
  placements: InteriorPlacement[] = INTERIOR_PLACEMENTS,
): number {
  // one inset wall + edge-fade strips + wall details + one floor per ground
  // segment + one ledge per platform + one prop per placement
  return (
    1 +
    INTERIOR_EDGE_STRIPS +
    INTERIOR_WALL_DETAIL_COUNT +
    floorSegments().length +
    shopPlatforms().length +
    placements.length
  )
}

export function interiorDepthOrdered(): boolean {
  const interior = GameConfig.interior
  return (
    GameConfig.background.skyDepth <
      GameConfig.background.layerDepth['near-scenery'] &&
    GameConfig.background.buildingDepth < interior.wallDepth &&
    interior.wallDepth < interior.floorDepth &&
    interior.floorDepth < interior.ledgeDepth &&
    interior.ledgeDepth < interior.propDepth &&
    interior.propDepth < interior.entityDepth
  )
}

export function outdoorLayerKeys(): string[] {
  return ['bg-sky', 'bg-clouds', 'bg-far-city', 'bg-mid-city', 'bg-near-scenery']
}

export function tileCoverageFor(width: number, tileSize = 32): { fullTiles: number; remainder: number } {
  return { fullTiles: Math.floor(width / tileSize), remainder: width % tileSize }
}
