import { BACKGROUND_ASSETS } from '../config/AssetManifest.ts'
import { GameConfig } from '../config/GameConfig.ts'
import { ROOMS } from '../data/LevelData.ts'

export type ParallaxLayerName = 'clouds' | 'far-city' | 'mid-city' | 'near-scenery'

export const PARALLAX_LAYERS: readonly ParallaxLayerName[] = [
  'clouds',
  'far-city',
  'mid-city',
  'near-scenery',
]

export interface BuildingPlacement {
  key: string
  x: number
  room: string
  collidable: false
}

// Buildings use world-space placement (scroll factor 1) so each one stays in
// its room; the parallax depth comes from the skyline layers behind them.
export const BUILDING_PLACEMENTS: BuildingPlacement[] = [
  { key: 'taco-shop', x: 260, room: 'l1_01', collidable: false },
  { key: 'small-shop', x: 980, room: 'l1_01', collidable: false },
  { key: 'apartment-shop', x: 1830, room: 'l1_02', collidable: false },
  { key: 'garage', x: 2450, room: 'l1_02', collidable: false },
  { key: 'apartment-balcony', x: 3150, room: 'l1_02', collidable: false },
  { key: 'laundromat', x: 3800, room: 'l1_03', collidable: false },
  { key: 'apartment-balcony', x: 4550, room: 'l1_03', collidable: false },
  { key: 'water-tower-roof', x: 5250, room: 'l1_03', collidable: false },
  { key: 'garage', x: 7650, room: 'l1_05', collidable: false },
  { key: 'apartment-shop', x: 8600, room: 'l1_05', collidable: false },
  { key: 'small-shop', x: 9430, room: 'l1_05', collidable: false },
]

export function layerWidth(name: ParallaxLayerName): number {
  return BACKGROUND_ASSETS[name].width
}

export function layerScrollFactor(name: ParallaxLayerName): number {
  return BACKGROUND_ASSETS[name].scrollFactor
}

// Mirror-repeat period: a normal copy followed by a flipped copy makes the
// touching edges identical, hiding the non-seamless artwork's seam.
export function mirrorPeriod(name: ParallaxLayerName): number {
  return layerWidth(name) * 2
}

export function wrapOffset(cameraScrollX: number, scrollFactor: number, period: number): number {
  const shifted = cameraScrollX * scrollFactor
  const offset = -(shifted % period)
  return offset > 0 ? offset - period : offset
}

export function coversViewport(period: number, viewportWidth: number): boolean {
  return period >= viewportWidth
}

export function layerOrder(): ParallaxLayerName[] {
  return [...PARALLAX_LAYERS].sort(
    (a, b) => GameConfig.background.layerDepth[a] - GameConfig.background.layerDepth[b],
  )
}

export function buildingsForRoom(roomId: string): BuildingPlacement[] {
  return BUILDING_PLACEMENTS.filter((placement) => placement.room === roomId)
}

export function placementsAreDeterministic(
  placements: BuildingPlacement[] = BUILDING_PLACEMENTS,
): boolean {
  const seen = new Set<string>()
  for (const placement of placements) {
    const signature = `${placement.key}@${placement.x}`
    if (seen.has(signature)) return false
    seen.add(signature)
    const room = ROOMS.find((entry) => entry.id === placement.room)
    if (!room) return false
    if (placement.x < room.startX || placement.x >= room.endX) return false
    if (placement.collidable !== false) return false
  }
  return true
}

export function backgroundTexturesReady(available: Set<string>): boolean {
  return Object.values(BACKGROUND_ASSETS).every((def) => available.has(`bg-${def.key}`))
}

export const MIRROR_COPIES = 4

// Horizontal span the mirror copies occupy; must cover the viewport for any offset.
export function mirrorSpan(name: ParallaxLayerName): number {
  return layerWidth(name) * MIRROR_COPIES
}

export function expectedParallaxObjectCount(
  placements: BuildingPlacement[] = BUILDING_PLACEMENTS,
): number {
  // One fixed sky, four mirrored copies per repeating layer, one image per building.
  return 1 + PARALLAX_LAYERS.length * MIRROR_COPIES + placements.length
}
