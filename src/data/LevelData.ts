export type EntityType =
  | 'spawn'
  | 'ground'
  | 'platform'
  | 'moving_platform'
  | 'taco'
  | 'tulip'
  | 'checkpoint'
  | 'enemy_cat'
  | 'npc_vaisakh'
  | 'forbidden_button'
  | 'secret_area'
  | 'boss_trigger'
  | 'boss'
  | 'finish'

export const ENTITY_TYPES: readonly EntityType[] = [
  'spawn',
  'ground',
  'platform',
  'moving_platform',
  'taco',
  'tulip',
  'checkpoint',
  'enemy_cat',
  'npc_vaisakh',
  'forbidden_button',
  'secret_area',
  'boss_trigger',
  'boss',
  'finish',
]

export interface EntityDef {
  type: EntityType
  id: string
  x: number
  y: number
  room: string
  width?: number
  height?: number
  endX?: number
  speed?: number
  minX?: number
  maxX?: number
}

export interface RoomDef {
  id: string
  name: string
  startX: number
  endX: number
}

export interface LevelDef {
  id: string
  name: string
  worldWidth: number
  worldHeight: number
  spawn: { x: number; y: number }
  rooms: RoomDef[]
  entities: EntityDef[]
}

const entity = (
  type: EntityType,
  id: string,
  x: number,
  y: number,
  room: string,
  extra: Partial<EntityDef> = {},
): EntityDef => ({ type, id, x, y, room, ...extra })

export const ROOMS: RoomDef[] = [
  { id: 'l1_01', name: 'Crime Scene', startX: 0, endX: 1536 },
  { id: 'l1_02', name: 'Taco Alley', startX: 1536, endX: 3456 },
  { id: 'l1_03', name: 'Laundromat Rooftops', startX: 3456, endX: 5504 },
  { id: 'l1_04', name: 'Shop Interior', startX: 5504, endX: 7296 },
  { id: 'l1_05', name: 'Getaway Lane', startX: 7296, endX: 9600 },
  { id: 'l1_06', name: 'Rooftop Showdown', startX: 9600, endX: 11136 },
]

export function roomForX(x: number): string {
  return ROOMS.find((room) => x >= room.startX && x < room.endX)?.id ?? ROOMS[ROOMS.length - 1].id
}

export const LEVEL_1: LevelDef = {
  id: 'l1_taco_robbery',
  name: 'The Great Taco Robbery',
  worldWidth: 11136,
  worldHeight: 270,
  spawn: { x: 60, y: 200 },
  rooms: ROOMS,
  entities: [
    entity('spawn', 'l1_spawn', 60, 200, 'l1_01'),

    // Ground segments. Gaps between them are the pits.
    ...(
      [
        [340, 680], [1153, 766], [1898, 724], [2903, 1106], [3828, 744],
        [4902, 1204], [5952, 896], [6888, 816], [7798, 1004], [8995, 1210],
        [10368, 1536],
      ] as ReadonlyArray<readonly [number, number]>
    ).map(([x, width], index) =>
      entity('ground', `l1_ground_${String(index + 1).padStart(2, '0')}`, x, 258, roomForX(x), {
        width,
        height: 24,
      }),
    ),

    // Static ledges (one per teaching beat).
    entity('platform', 'l1_plat_01', 220, 210, 'l1_01', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_02', 560, 180, 'l1_01', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_03', 1750, 190, 'l1_02', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_04', 2050, 150, 'l1_02', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_05', 3650, 180, 'l1_03', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_06', 4760, 160, 'l1_03', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_07', 5700, 180, 'l1_04', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_08', 6900, 145, 'l1_04', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_09', 7550, 190, 'l1_05', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_10', 9300, 170, 'l1_05', { width: 96, height: 12 }),

    // Corrective stepping ledges. Kept well inside the 75 px jump ceiling and
    // the no-dash horizontal jump reach so ordinary collectibles stay optional.
    entity('platform', 'l1_plat_04_step', 1900, 165, 'l1_02', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_06_step', 4650, 195, 'l1_03', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_08_step_a', 6600, 190, 'l1_04', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_08_step_b', 6750, 165, 'l1_04', { width: 96, height: 12 }),
    entity('platform', 'l1_plat_10_step', 9150, 195, 'l1_05', { width: 96, height: 12 }),
    entity('platform', 'l1_secret_ledge', 6980, 210, 'l1_04', { width: 64, height: 12 }),

    // Reusable moving platform type, two placements.
    entity('moving_platform', 'l1_mp_rooftops', 4240, 205, 'l1_03', {
      width: 80, height: 12, endX: 4340, speed: 70,
    }),
    entity('moving_platform', 'l1_mp_lane', 8340, 205, 'l1_05', {
      width: 80, height: 12, endX: 8440, speed: 80,
    }),

    // 12 tacos.
    entity('taco', 'l1_taco_01', 120, 230, 'l1_01'),
    entity('taco', 'l1_taco_02', 600, 160, 'l1_01'),
    entity('taco', 'l1_taco_03', 1600, 230, 'l1_02'),
    entity('taco', 'l1_taco_04', 2050, 130, 'l1_02'),
    entity('taco', 'l1_taco_05', 2750, 230, 'l1_02'),
    entity('taco', 'l1_taco_06', 3650, 160, 'l1_03'),
    entity('taco', 'l1_taco_07', 4760, 140, 'l1_03'),
    entity('taco', 'l1_taco_08', 5700, 160, 'l1_04'),
    entity('taco', 'l1_taco_09', 6900, 125, 'l1_04'),
    entity('taco', 'l1_taco_10', 7550, 170, 'l1_05'),
    entity('taco', 'l1_taco_11', 9300, 150, 'l1_05'),
    entity('taco', 'l1_taco_12', 10200, 230, 'l1_06'),

    // Optional tulips.
    entity('tulip', 'l1_tulip_alley', 2030, 115, 'l1_02'),
    entity('tulip', 'l1_tulip_shop', 6880, 111, 'l1_04'),

    // Checkpoints.
    entity('checkpoint', 'cp_alley_end', 3350, 220, 'l1_02'),
    entity('checkpoint', 'cp_rooftops_end', 5400, 220, 'l1_03'),
    entity('checkpoint', 'cp_arena_entry', 9700, 220, 'l1_06'),

    // One enemy type, four placements.
    entity('enemy_cat', 'l1_cat_rooftops', 3850, 215, 'l1_03', {
      minX: 3600, maxX: 4050, speed: 55,
    }),
    entity('enemy_cat', 'l1_cat_shop', 6100, 215, 'l1_04', {
      minX: 5900, maxX: 6350, speed: 60,
    }),
    entity('enemy_cat', 'l1_cat_lane_a', 7600, 215, 'l1_05', {
      minX: 7400, maxX: 8000, speed: 65,
    }),
    entity('enemy_cat', 'l1_cat_lane_b', 9050, 215, 'l1_05', {
      minX: 8800, maxX: 9400, speed: 70,
    }),

    entity('npc_vaisakh', 'l1_vaisakh', 1700, 215, 'l1_02'),
    entity('forbidden_button', 'l1_forbidden', 8750, 215, 'l1_05'),
    entity('secret_area', 'l1_secret_nook', 6950, 190, 'l1_04'),
    entity('boss_trigger', 'l1_boss', 9950, 215, 'l1_06'),
    entity('boss', 'l1_boss_getaway', 10150, 215, 'l1_06'),
    entity('finish', 'l1_finish', 10980, 215, 'l1_06'),
  ],
}

export function validateLevel(level: LevelDef): string[] {
  const errors: string[] = []
  const ids = new Set<string>()
  const roomIds = new Set(level.rooms.map((room) => room.id))
  const counts = new Map<EntityType, number>()

  for (const item of level.entities) {
    counts.set(item.type, (counts.get(item.type) ?? 0) + 1)
    if (!ENTITY_TYPES.includes(item.type)) errors.push(`unknown entity type: ${item.type} (${item.id})`)
    if (ids.has(item.id)) errors.push(`duplicate entity id: ${item.id}`)
    ids.add(item.id)
    if (!roomIds.has(item.room)) errors.push(`unknown room: ${item.room} (${item.id})`)
    if (!Number.isFinite(item.x) || !Number.isFinite(item.y)) errors.push(`non-finite position: ${item.id}`)
    if (item.x < 0 || item.x > level.worldWidth) errors.push(`out-of-world x: ${item.id}`)
    if (item.type === 'moving_platform' && (item.endX === undefined || item.endX === item.x)) {
      errors.push(`moving platform needs a distinct endX: ${item.id}`)
    }
    if (
      item.type === 'enemy_cat' &&
      (item.minX === undefined || item.maxX === undefined || item.minX >= item.maxX)
    ) {
      errors.push(`enemy needs ordered patrol bounds: ${item.id}`)
    }
    if (
      (item.type === 'ground' || item.type === 'platform' || item.type === 'moving_platform') &&
      ((item.width ?? 0) <= 0 || (item.height ?? 0) <= 0)
    ) {
      errors.push(`invalid platform size: ${item.id}`)
    }
    if (item.type === 'moving_platform') {
      if ((item.speed ?? 0) <= 0) errors.push(`invalid platform speed: ${item.id}`)
      if (item.endX !== undefined && (item.endX < 0 || item.endX > level.worldWidth)) {
        errors.push(`platform endX outside world: ${item.id}`)
      }
    }
    if (item.type === 'enemy_cat' && (item.speed ?? 0) <= 0) {
      errors.push(`invalid enemy speed: ${item.id}`)
    }
  }

  const expect = (type: EntityType, minimum: number): void => {
    if ((counts.get(type) ?? 0) < minimum) errors.push(`missing required ${type} entities`)
  }
  expect('spawn', 1)
  expect('ground', 1)
  expect('taco', 12)
  expect('tulip', 2)
  expect('checkpoint', 3)
  expect('enemy_cat', 4)
  expect('moving_platform', 1)
  expect('npc_vaisakh', 1)
  expect('forbidden_button', 1)
  expect('secret_area', 1)
  expect('boss_trigger', 1)
  expect('boss', 1)
  expect('finish', 1)

  if (level.rooms.length !== 6) errors.push('level must have six rooms')
  if (level.spawn.x < 0 || level.spawn.x > level.worldWidth) errors.push('spawn is outside the world')
  return errors
}
