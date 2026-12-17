import { ENVIRONMENT_ASSETS, ENVIRONMENT_TILE_KEYS } from '../config/AssetManifest.ts'

export interface RoomTiles {
  top: string[]
  fill: string[]
  platform: string[]
}

export const ROOM_TILES: Record<string, RoomTiles> = {
  l1_01: {
    top: ['grass-top-1', 'grass-top-2', 'grass-top-3', 'grass-top-4', 'grass-top-5', 'grass-top-6'],
    fill: ['soil-fill'],
    platform: ['brick-top-1', 'brick-top-2', 'brick-top-3', 'brick-top-4', 'brick-top-5', 'brick-top-6'],
  },
  l1_02: {
    top: ['brick-top-1', 'brick-top-2', 'brick-top-3', 'brick-top-4', 'brick-top-5', 'brick-top-6'],
    fill: ['brick-fill-1', 'brick-fill-2', 'brick-fill-3', 'brick-fill-4', 'brick-fill-5'],
    platform: ['wood-platform-1', 'wood-platform-2', 'wood-platform-3', 'wood-platform-4', 'wood-platform-5', 'wood-platform-6', 'wood-platform-7'],
  },
  l1_03: {
    top: ['brick-top-1', 'brick-top-2', 'brick-top-3', 'brick-top-4', 'brick-top-5', 'brick-top-6'],
    fill: ['brick-fill-1', 'brick-fill-2', 'brick-fill-3', 'brick-fill-4', 'brick-fill-5'],
    platform: ['wall-variant-1', 'wall-variant-2', 'wall-variant-3', 'wall-variant-4', 'wall-variant-5', 'wall-variant-6', 'wall-variant-7', 'wall-variant-8'],
  },
  l1_04: {
    top: ['wall-variant-1', 'wall-variant-2', 'wall-variant-3', 'wall-variant-4', 'wall-variant-5', 'wall-variant-6', 'wall-variant-7', 'wall-variant-8'],
    fill: ['soil-fill'],
    platform: ['wood-platform-1', 'wood-platform-2', 'wood-platform-3', 'wood-platform-4', 'wood-platform-5', 'wood-platform-6', 'wood-platform-7'],
  },
  l1_05: {
    top: ['grass-top-1', 'grass-top-2', 'grass-top-3', 'grass-top-4', 'grass-top-5', 'grass-top-6'],
    fill: ['soil-fill'],
    platform: ['wall-variant-1', 'wall-variant-2', 'wall-variant-3', 'wall-variant-4', 'wall-variant-5', 'wall-variant-6', 'wall-variant-7', 'wall-variant-8'],
  },
  l1_06: {
    top: ['brick-top-1', 'brick-top-2', 'brick-top-3', 'brick-top-4', 'brick-top-5', 'brick-top-6'],
    fill: ['brick-fill-1', 'brick-fill-2', 'brick-fill-3', 'brick-fill-4', 'brick-fill-5'],
    platform: ['brick-top-1', 'brick-top-2', 'brick-top-3', 'brick-top-4', 'brick-top-5', 'brick-top-6'],
  },
}

export function tilesForRoom(roomId: string): RoomTiles {
  return ROOM_TILES[roomId] ?? ROOM_TILES.l1_01
}

export function pickTile(keys: string[], index: number, salt = 0): string {
  if (keys.length === 0) return ''
  return keys[Math.abs(index * 7 + salt * 13) % keys.length]
}

export function tileCoverage(width: number, tileSize = 32): { fullTiles: number; partialWidth: number } {
  return { fullTiles: Math.floor(width / tileSize), partialWidth: width % tileSize }
}

export function movingPlatformVisualX(platformX: number): number {
  return platformX
}

export interface DecorationPlacement {
  key: string
  x: number
  y: number
  room: string
  collidable: false
}

// Ground-standing props use y = 246 - height / 2 so their base sits on the
// pavement (ground top 246); wall-mounted props keep their authored height.
export const DECOR_PLACEMENTS: DecorationPlacement[] = [
  { key: 'taco-sign', x: 300, y: 214, room: 'l1_01', collidable: false },
  { key: 'trash-can', x: 420, y: 226, room: 'l1_01', collidable: false },
  { key: 'plant-pot', x: 1850, y: 226, room: 'l1_02', collidable: false },
  { key: 'crate', x: 2150, y: 230, room: 'l1_02', collidable: false },
  { key: 'wanted-poster', x: 2450, y: 205, room: 'l1_02', collidable: false },
  { key: 'ac-unit', x: 3720, y: 215, room: 'l1_03', collidable: false },
  { key: 'vent', x: 4550, y: 215, room: 'l1_03', collidable: false },
  { key: 'menu-board', x: 5850, y: 205, room: 'l1_04', collidable: false },
  { key: 'flower-pot', x: 6350, y: 226, room: 'l1_04', collidable: false },
  { key: 'bench', x: 7750, y: 226, room: 'l1_05', collidable: false },
  { key: 'lamp', x: 8250, y: 214, room: 'l1_05', collidable: false },
  { key: 'tulip-planter', x: 9000, y: 226, room: 'l1_05', collidable: false },
  { key: 'paw-banner', x: 10900, y: 195, room: 'l1_06', collidable: false },
]

export function environmentTexturesReady(
  available: Set<string>,
  required: string[] = ENVIRONMENT_TILE_KEYS,
): boolean {
  return required.every((key) => available.has(key))
}

export function environmentAssetExists(key: string): boolean {
  return Boolean(ENVIRONMENT_ASSETS[key])
}

// Rooms with dedicated renderers (shop interior, royal arena) draw their own
// scenery; outdoor decor there would float in front of it or overlap it.
export const INTERIOR_ROOM = 'l1_04'
export const ARENA_ROOM = 'l1_06'

export function decorForOutdoorRooms(
  placements: DecorationPlacement[] = DECOR_PLACEMENTS,
): DecorationPlacement[] {
  return placements.filter(
    (placement) => placement.room !== INTERIOR_ROOM && placement.room !== ARENA_ROOM,
  )
}
