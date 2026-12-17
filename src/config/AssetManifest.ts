export interface SpriteSheetDef {
  key: string
  file: string
  frames: number
  frameWidth: number
  frameHeight: number
  fps: number
  loop: boolean
}

// Vite copies public/ into the deploy root. A BASE_URL-relative path keeps the
// assets working when the game is hosted under a subdirectory.
const baseUrl =
  typeof import.meta.env !== 'undefined' && typeof import.meta.env.BASE_URL === 'string'
    ? import.meta.env.BASE_URL
    : ''

export const ginaSpritePath = (file: string, base: string = baseUrl): string =>
  `${base}assets/sprites/gina/${file}`

export const sentrySpritePath = (file: string, base: string = baseUrl): string =>
  `${base}assets/sprites/sentry/${file}`

export const vaisakhSpritePath = (file: string, base: string = baseUrl): string =>
  `${base}assets/sprites/vaisakh/${file}`

export const bossSpritePath = (file: string, base: string = baseUrl): string =>
  `${base}assets/sprites/boss/${file}`

export const environmentAssetPath = (file: string, base: string = baseUrl): string =>
  `${base}assets/environment/${file}`

export const backgroundAssetPath = (file: string, base: string = baseUrl): string =>
  `${base}assets/backgrounds/${file}`

export const interiorAssetPath = (file: string, base: string = baseUrl): string =>
  `${base}assets/interior/${file}`

export const rooftopAssetPath = (file: string, base: string = baseUrl): string =>
  `${base}assets/rooftop/${file}`

export const collectibleAssetPath = (file: string, base: string = baseUrl): string =>
  `${base}assets/collectibles/${file}`

export interface CollectibleAssetDef {
  key: string
  width: number
  height: number
  group: string
}

export const COLLECTIBLE_TEXTURE_PREFIX = 'collectible-'

export const collectibleTextureKey = (key: string): string =>
  `${COLLECTIBLE_TEXTURE_PREFIX}${key}`

const COLLECTIBLE_DIMS: ReadonlyArray<readonly [string, number, number, string]> = [
  ['taco-idle-0', 32, 32, 'taco'], ['taco-idle-1', 32, 32, 'taco'],
  ['taco-idle-2', 32, 32, 'taco'], ['taco-idle-3', 32, 32, 'taco'],
  ['tulip-idle-0', 32, 32, 'tulip'], ['tulip-idle-1', 32, 32, 'tulip'],
  ['tulip-idle-2', 32, 32, 'tulip'], ['tulip-idle-3', 32, 32, 'tulip'],
  ['checkpoint-inactive', 48, 64, 'checkpoint'], ['checkpoint-active', 48, 64, 'checkpoint'],
  ['dust-0', 32, 32, 'dust'], ['dust-1', 32, 32, 'dust'],
  ['dust-2', 32, 32, 'dust'], ['dust-3', 32, 32, 'dust'],
  ['sparkle-0', 32, 32, 'sparkle'], ['sparkle-1', 32, 32, 'sparkle'],
  ['sparkle-2', 32, 32, 'sparkle'], ['sparkle-3', 32, 32, 'sparkle'],
  ['petals', 32, 32, 'effect'], ['paw-burst', 32, 32, 'effect'], ['ghost', 32, 32, 'effect'],
]

export const COLLECTIBLE_ASSETS: Record<string, CollectibleAssetDef> = Object.fromEntries(
  COLLECTIBLE_DIMS.map(([key, width, height, group]): [string, CollectibleAssetDef] => [
    key,
    { key, width, height, group },
  ]),
)

export interface CollectibleAnimationDef {
  frames: string[]
  fps: number
  loop: boolean
}

export const COLLECTIBLE_ANIMATIONS: Record<string, CollectibleAnimationDef> = {
  taco: { frames: ['taco-idle-0', 'taco-idle-1', 'taco-idle-2', 'taco-idle-3'], fps: 8, loop: true },
  tulip: { frames: ['tulip-idle-0', 'tulip-idle-1', 'tulip-idle-2', 'tulip-idle-3'], fps: 8, loop: true },
  dust: { frames: ['dust-0', 'dust-1', 'dust-2', 'dust-3'], fps: 12, loop: false },
  sparkle: { frames: ['sparkle-0', 'sparkle-1', 'sparkle-2', 'sparkle-3'], fps: 12, loop: false },
  petals: { frames: ['petals'], fps: 8, loop: false },
  'paw-burst': { frames: ['paw-burst'], fps: 8, loop: false },
  ghost: { frames: ['ghost'], fps: 8, loop: false },
}

export type EffectGroup = 'sparkle' | 'petals' | 'paw-burst' | 'dust' | 'ghost'

export function effectForEvent(
  event: 'taco' | 'tulip' | 'checkpoint' | 'jump' | 'land' | 'death',
): EffectGroup {
  switch (event) {
    case 'taco':
      return 'sparkle'
    case 'tulip':
      return 'petals'
    case 'checkpoint':
      return 'paw-burst'
    case 'death':
      return 'ghost'
    case 'jump':
    case 'land':
      return 'dust'
  }
}

export const arenaAssetPath = (file: string, base: string = baseUrl): string =>
  `${base}assets/arena/${file}`

export type ArenaCategory = 'tile' | 'prop'

export interface ArenaAssetDef {
  key: string
  width: number
  height: number
  category: ArenaCategory
}

export const ARENA_TEXTURE_PREFIX = 'arena-'

export const arenaTextureKey = (key: string): string => `${ARENA_TEXTURE_PREFIX}${key}`

const ARENA_TILE_KEYS = [
  'stone-brick', 'stone-cracked', 'royal-diamond', 'royal-carpet',
  'ledge-stone', 'ledge-gold-1', 'ledge-gold-2', 'ledge-drape',
  'wall-stone', 'wall-gold', 'wall-ornate',
]

const ARENA_PROP_DIMS: ReadonlyArray<readonly [string, number, number]> = [
  ['banner-tall', 43, 86], ['pillar-ivy', 32, 79], ['throne-arch', 138, 148],
  ['pillar', 36, 80], ['banner-royal', 35, 84], ['brazier', 45, 63],
  ['pillar-short', 38, 61], ['crate-stack', 56, 54], ['taco-crate', 56, 63],
  ['barrel-wide', 42, 46], ['barrel-tall', 38, 46], ['treasure-chest', 67, 42],
  ['small-box', 34, 19], ['taco-sack-crates', 74, 66], ['taco-cart', 72, 80],
  ['banner-taco', 40, 49], ['banner-crown', 42, 48], ['banner-narrow', 28, 48],
  ['royal-drape', 51, 37], ['balustrade', 99, 47], ['rope-fence', 46, 36],
  ['gold-post', 22, 50], ['crown', 36, 22], ['taco-plaque', 38, 25],
  ['flower-urn', 38, 50], ['ivy-planter', 51, 46], ['tulip-planter', 48, 38],
  ['hanging-ivy', 48, 64], ['lamp-post', 23, 55], ['wall-lamp', 25, 36],
  ['banner-small', 30, 44],
]

export const ARENA_ASSETS: Record<string, ArenaAssetDef> = Object.fromEntries([
  ...ARENA_TILE_KEYS.map((key): [string, ArenaAssetDef] => [
    key,
    { key, width: 32, height: 32, category: 'tile' },
  ]),
  ...ARENA_PROP_DIMS.map(([key, width, height]): [string, ArenaAssetDef] => [
    key,
    { key, width, height, category: 'prop' },
  ]),
])

export const ARENA_TILE_ASSET_KEYS = ARENA_TILE_KEYS

export type RooftopCategory = 'tile' | 'prop'

export interface RooftopAssetDef {
  key: string
  width: number
  height: number
  category: RooftopCategory
}

export const ROOFTOP_TEXTURE_PREFIX = 'rooftop-'

export const rooftopTextureKey = (key: string): string => `${ROOFTOP_TEXTURE_PREFIX}${key}`

const ROOFTOP_TILE_KEYS = [
  ...Array.from({ length: 4 }, (_, i) => `shingle-${i + 1}`),
  ...Array.from({ length: 4 }, (_, i) => `flat-${i + 1}`),
  ...Array.from({ length: 4 }, (_, i) => `brick-${i + 1}`),
  ...Array.from({ length: 4 }, (_, i) => `parapet-${i + 1}`),
]

const ROOFTOP_PROP_DIMS: ReadonlyArray<readonly [string, number, number]> = [
  ['water-tower-warm', 64, 96], ['water-tower-lilac', 60, 89], ['roof-access', 130, 102],
  ['ac-unit', 43, 40], ['chimney-double', 40, 50], ['chimney-single', 32, 40],
  ['turbine', 30, 38], ['vent-pipe', 36, 40], ['vent-grille', 38, 38],
  ['laundry-1', 159, 67], ['laundry-2', 158, 67], ['crate-stack', 70, 60],
  ['parapet-steps', 64, 60], ['railing', 54, 28], ['lattice-fence', 38, 29],
  ['rope-fence', 41, 30], ['small-bench', 38, 30], ['tulip-planter', 46, 36],
  ['ivy-planter', 50, 43], ['leaf-planter', 34, 42], ['garden-trellis', 44, 48],
  ['plant-pot', 27, 41], ['hanging-plant', 36, 58], ['bench', 54, 35],
  ['wood-boxes', 33, 37], ['covered-crate', 32, 33], ['sleeping-cat', 40, 44],
]

export const ROOFTOP_ASSETS: Record<string, RooftopAssetDef> = Object.fromEntries([
  ...ROOFTOP_TILE_KEYS.map((key): [string, RooftopAssetDef] => [
    key,
    { key, width: 32, height: 32, category: 'tile' },
  ]),
  ...ROOFTOP_PROP_DIMS.map(([key, width, height]): [string, RooftopAssetDef] => [
    key,
    { key, width, height, category: 'prop' },
  ]),
])

export const ROOFTOP_TILE_ASSET_KEYS = ROOFTOP_TILE_KEYS

export type InteriorCategory = 'tile' | 'prop'

export interface InteriorAssetDef {
  key: string
  width: number
  height: number
  category: InteriorCategory
}

export const INTERIOR_TEXTURE_PREFIX = 'interior-'

export const interiorTextureKey = (key: string): string => `${INTERIOR_TEXTURE_PREFIX}${key}`

const INTERIOR_TILE_KEYS = [
  ...Array.from({ length: 5 }, (_, i) => `wall-${i + 1}`),
  ...Array.from({ length: 3 }, (_, i) => `wall-detail-${i + 1}`),
  ...Array.from({ length: 5 }, (_, i) => `floor-${i + 1}`),
  ...Array.from({ length: 3 }, (_, i) => `ledge-${i + 1}`),
]

const INTERIOR_PROP_DIMS: ReadonlyArray<readonly [string, number, number]> = [
  ['counter', 134, 76], ['stove', 92, 48], ['hood', 52, 36], ['utensils', 38, 27],
  ['fridge', 56, 86], ['ingredient-shelf', 78, 64], ['dish-shelf', 70, 66],
  ['prep-table', 78, 50], ['crates', 54, 50], ['menu', 85, 78],
  ['poster-happiness', 48, 66], ['poster-meow', 46, 71], ['taco-picture', 48, 38],
  ['paw-banner', 40, 51], ['tulip-picture', 36, 46], ['notice-board', 50, 45],
  ['booth', 92, 50], ['table', 44, 29], ['stool', 27, 31], ['bench', 71, 28],
  ['lamp-1', 30, 48], ['lamp-2', 28, 42], ['string-lights', 68, 26],
  ['tulip-pot', 28, 44], ['hanging-plant', 30, 52], ['plant-pot', 32, 50],
]

export const INTERIOR_ASSETS: Record<string, InteriorAssetDef> = Object.fromEntries([
  ...INTERIOR_TILE_KEYS.map((key): [string, InteriorAssetDef] => [key, { key, width: 32, height: 32, category: 'tile' }]),
  ...INTERIOR_PROP_DIMS.map(([key, width, height]): [string, InteriorAssetDef] => [
    key,
    { key, width, height, category: 'prop' },
  ]),
])

export const INTERIOR_TILE_ASSET_KEYS = INTERIOR_TILE_KEYS

export type BackgroundKind = 'sky' | 'layer' | 'building'

export interface BackgroundAssetDef {
  key: string
  file: string
  width: number
  height: number
  kind: BackgroundKind
  scrollFactor: number
}

export const BACKGROUND_ASSETS: Record<string, BackgroundAssetDef> = {
  sky: { key: 'sky', file: 'sky.png', width: 480, height: 270, kind: 'sky', scrollFactor: 0 },
  clouds: { key: 'clouds', file: 'clouds.png', width: 405, height: 68, kind: 'layer', scrollFactor: 0.1 },
  'far-city': { key: 'far-city', file: 'far-city.png', width: 405, height: 65, kind: 'layer', scrollFactor: 0.2 },
  'mid-city': { key: 'mid-city', file: 'mid-city.png', width: 405, height: 69, kind: 'layer', scrollFactor: 0.45 },
  'near-scenery': { key: 'near-scenery', file: 'near-scenery.png', width: 405, height: 67, kind: 'layer', scrollFactor: 0.8 },
  'taco-shop': { key: 'taco-shop', file: 'taco-shop.png', width: 185, height: 88, kind: 'building', scrollFactor: 0.8 },
  laundromat: { key: 'laundromat', file: 'laundromat.png', width: 126, height: 90, kind: 'building', scrollFactor: 0.8 },
  'apartment-shop': { key: 'apartment-shop', file: 'apartment-shop.png', width: 113, height: 90, kind: 'building', scrollFactor: 0.8 },
  'apartment-balcony': { key: 'apartment-balcony', file: 'apartment-balcony.png', width: 123, height: 82, kind: 'building', scrollFactor: 0.8 },
  'small-shop': { key: 'small-shop', file: 'small-shop.png', width: 94, height: 79, kind: 'building', scrollFactor: 0.8 },
  garage: { key: 'garage', file: 'garage.png', width: 106, height: 74, kind: 'building', scrollFactor: 0.8 },
  'water-tower-roof': { key: 'water-tower-roof', file: 'water-tower-roof.png', width: 108, height: 83, kind: 'building', scrollFactor: 0.8 },
}

export type EnvironmentKind = 'terrain' | 'platform' | 'decor'

export interface EnvironmentAssetDef {
  key: string
  width: number
  height: number
  kind: EnvironmentKind
  atlasIndex?: number
}

const TILE_KEYS = [
  ...Array.from({ length: 6 }, (_, i) => `grass-top-${i + 1}`),
  ...Array.from({ length: 6 }, (_, i) => `brick-top-${i + 1}`),
  ...Array.from({ length: 5 }, (_, i) => `brick-fill-${i + 1}`),
  'soil-fill',
  ...Array.from({ length: 7 }, (_, i) => `wood-platform-${i + 1}`),
  ...Array.from({ length: 8 }, (_, i) => `wall-variant-${i + 1}`),
]

const DECOR_DIMS: ReadonlyArray<readonly [string, number, number]> = [
  ['roof-shingles', 48, 32], ['roof-ridge', 64, 40], ['chimney', 48, 48],
  ['vent', 40, 40], ['plant-pot', 32, 40], ['tulip-planter', 48, 40],
  ['flower-pot', 32, 40], ['vine', 48, 48], ['bench', 64, 40], ['lamp', 32, 64],
  ['paw-banner', 32, 48], ['taco-sign', 48, 64], ['menu-board', 40, 56],
  ['wanted-poster', 40, 56], ['crate', 32, 32], ['ac-unit', 40, 32], ['trash-can', 32, 40],
]

export const ENVIRONMENT_ASSETS: Record<string, EnvironmentAssetDef> = Object.fromEntries([
  ...TILE_KEYS.map((key, index): [string, EnvironmentAssetDef] => [
    key,
    {
      key,
      width: 32,
      height: 32,
      kind: key.startsWith('wood-platform-') ? 'platform' : 'terrain',
      atlasIndex: index,
    },
  ]),
  ...DECOR_DIMS.map(([key, width, height]): [string, EnvironmentAssetDef] => [
    key,
    { key, width, height, kind: 'decor' },
  ]),
])

export const ENVIRONMENT_TILE_KEYS = TILE_KEYS
export const ENVIRONMENT_ATLAS_KEY = 'env-atlas'

export const GINA_SPRITES: Record<'idle' | 'run' | 'jump' | 'fall' | 'dash', SpriteSheetDef> = {
  idle: { key: 'gina-idle', file: 'gina-idle.png', frames: 4, frameWidth: 48, frameHeight: 48, fps: 4, loop: true },
  run: { key: 'gina-run', file: 'gina-run.png', frames: 6, frameWidth: 48, frameHeight: 48, fps: 12, loop: true },
  jump: { key: 'gina-jump', file: 'gina-jump.png', frames: 3, frameWidth: 48, frameHeight: 48, fps: 10, loop: false },
  fall: { key: 'gina-fall', file: 'gina-fall.png', frames: 2, frameWidth: 48, frameHeight: 48, fps: 6, loop: true },
  dash: { key: 'gina-dash', file: 'gina-dash.png', frames: 4, frameWidth: 48, frameHeight: 48, fps: 30, loop: false },
}

export type SentryAnimationName = 'idle' | 'patrol' | 'alert' | 'defeat'

export const SENTRY_SPRITES: Record<SentryAnimationName, SpriteSheetDef> = {
  idle: { key: 'sentry-idle', file: 'sentry-idle.png', frames: 4, frameWidth: 48, frameHeight: 48, fps: 4, loop: true },
  patrol: { key: 'sentry-patrol', file: 'sentry-patrol.png', frames: 6, frameWidth: 48, frameHeight: 48, fps: 10, loop: true },
  alert: { key: 'sentry-alert', file: 'sentry-alert.png', frames: 3, frameWidth: 48, frameHeight: 48, fps: 8, loop: false },
  defeat: { key: 'sentry-defeat', file: 'sentry-defeat.png', frames: 4, frameWidth: 48, frameHeight: 48, fps: 10, loop: false },
}

export type VaisakhAnimationName = 'idle' | 'talk' | 'think' | 'shrug' | 'happy'

export const VAISAKH_SPRITES: Record<VaisakhAnimationName, SpriteSheetDef> = {
  idle: { key: 'vaisakh-idle', file: 'vaisakh-idle.png', frames: 4, frameWidth: 48, frameHeight: 48, fps: 4, loop: true },
  talk: { key: 'vaisakh-talk', file: 'vaisakh-talk.png', frames: 6, frameWidth: 48, frameHeight: 48, fps: 8, loop: false },
  think: { key: 'vaisakh-think', file: 'vaisakh-think.png', frames: 4, frameWidth: 48, frameHeight: 48, fps: 5, loop: false },
  shrug: { key: 'vaisakh-shrug', file: 'vaisakh-shrug.png', frames: 3, frameWidth: 48, frameHeight: 48, fps: 6, loop: false },
  happy: { key: 'vaisakh-happy', file: 'vaisakh-happy.png', frames: 4, frameWidth: 48, frameHeight: 48, fps: 8, loop: false },
}

export type BossAnimationName =
  | 'idle'
  | 'warning'
  | 'toss'
  | 'charge'
  | 'fakeout'
  | 'recovery'
  | 'defeat'

export const BOSS_SPRITES: Record<BossAnimationName, SpriteSheetDef> = {
  idle: { key: 'boss-idle', file: 'boss-idle.png', frames: 4, frameWidth: 64, frameHeight: 64, fps: 4, loop: true },
  warning: { key: 'boss-warning', file: 'boss-warning.png', frames: 3, frameWidth: 64, frameHeight: 64, fps: 5, loop: false },
  toss: { key: 'boss-toss', file: 'boss-toss.png', frames: 4, frameWidth: 64, frameHeight: 64, fps: 10, loop: false },
  charge: { key: 'boss-charge', file: 'boss-charge.png', frames: 6, frameWidth: 64, frameHeight: 64, fps: 12, loop: true },
  fakeout: { key: 'boss-fakeout', file: 'boss-fakeout.png', frames: 4, frameWidth: 64, frameHeight: 64, fps: 8, loop: false },
  recovery: { key: 'boss-recovery', file: 'boss-recovery.png', frames: 4, frameWidth: 64, frameHeight: 64, fps: 6, loop: true },
  defeat: { key: 'boss-defeat', file: 'boss-defeat.png', frames: 6, frameWidth: 64, frameHeight: 64, fps: 8, loop: false },
}

export interface ImageAsset {
  path: string
  sheet?: SpriteSheetDef
}

export const AssetManifest = {
  images: Object.fromEntries(
    [
      ...Object.values(GINA_SPRITES).map((def): [string, ImageAsset] => [
        def.key,
        { path: ginaSpritePath(def.file), sheet: def },
      ]),
      ...Object.values(SENTRY_SPRITES).map((def): [string, ImageAsset] => [
        def.key,
        { path: sentrySpritePath(def.file), sheet: def },
      ]),
      ...Object.values(VAISAKH_SPRITES).map((def): [string, ImageAsset] => [
        def.key,
        { path: vaisakhSpritePath(def.file), sheet: def },
      ]),
      ...Object.values(BOSS_SPRITES).map((def): [string, ImageAsset] => [
        def.key,
        { path: bossSpritePath(def.file), sheet: def },
      ]),
      ...Object.values(ENVIRONMENT_ASSETS).map((def): [string, ImageAsset] => [
        def.key,
        { path: environmentAssetPath(`${def.key}.png`) },
      ]),
      [ENVIRONMENT_ATLAS_KEY, { path: environmentAssetPath('tileset.png') }],
      ...Object.values(BACKGROUND_ASSETS).map((def): [string, ImageAsset] => [
        `bg-${def.key}`,
        { path: backgroundAssetPath(def.file) },
      ]),
      ...Object.values(INTERIOR_ASSETS).map((def): [string, ImageAsset] => [
        interiorTextureKey(def.key),
        { path: interiorAssetPath(`${def.key}.png`) },
      ]),
      ...Object.values(ROOFTOP_ASSETS).map((def): [string, ImageAsset] => [
        rooftopTextureKey(def.key),
        { path: rooftopAssetPath(`${def.key}.png`) },
      ]),
      ...Object.values(ARENA_ASSETS).map((def): [string, ImageAsset] => [
        arenaTextureKey(def.key),
        { path: arenaAssetPath(`${def.key}.png`) },
      ]),
      ...Object.values(COLLECTIBLE_ASSETS).map((def): [string, ImageAsset] => [
        collectibleTextureKey(def.key),
        { path: collectibleAssetPath(`${def.key}.png`) },
      ]),
    ],
  ) as Record<string, ImageAsset>,
  audio: {} as Record<string, string>,
  fonts: {} as Record<string, string>,
}

export function validateGinaManifest(manifest: Record<string, SpriteSheetDef> = GINA_SPRITES): string[] {
  const errors: string[] = []
  const expected: Record<string, { frames: number; fps: number; loop: boolean }> = {
    idle: { frames: 4, fps: 4, loop: true },
    run: { frames: 6, fps: 12, loop: true },
    jump: { frames: 3, fps: 10, loop: false },
    fall: { frames: 2, fps: 6, loop: true },
    dash: { frames: 4, fps: 30, loop: false },
  }

  for (const [name, rule] of Object.entries(expected)) {
    const def = manifest[name]
    if (!def) {
      errors.push(`missing Gina sprite sheet: ${name}`)
      continue
    }
    if (def.frames !== rule.frames) errors.push(`${name} frame count should be ${rule.frames}`)
    if (def.fps !== rule.fps) errors.push(`${name} fps should be ${rule.fps}`)
    if (def.loop !== rule.loop) errors.push(`${name} loop should be ${rule.loop}`)
    if (def.frameWidth !== 48 || def.frameHeight !== 48) errors.push(`${name} frame size should be 48x48`)
    if (!def.file.endsWith('.png')) errors.push(`${name} file should be a PNG`)
  }
  return errors
}

export function validateSentryManifest(
  manifest: Record<string, SpriteSheetDef> = SENTRY_SPRITES,
): string[] {
  const errors: string[] = []
  const expected: Record<string, { frames: number; fps: number; loop: boolean }> = {
    idle: { frames: 4, fps: 4, loop: true },
    patrol: { frames: 6, fps: 10, loop: true },
    alert: { frames: 3, fps: 8, loop: false },
    defeat: { frames: 4, fps: 10, loop: false },
  }
  for (const [name, rule] of Object.entries(expected)) {
    const def = manifest[name]
    if (!def) {
      errors.push(`missing sentry sprite sheet: ${name}`)
      continue
    }
    if (def.frames !== rule.frames) errors.push(`${name} frame count should be ${rule.frames}`)
    if (def.fps !== rule.fps) errors.push(`${name} fps should be ${rule.fps}`)
    if (def.loop !== rule.loop) errors.push(`${name} loop should be ${rule.loop}`)
    if (def.frameWidth !== 48 || def.frameHeight !== 48) errors.push(`${name} frame size should be 48x48`)
    if (!def.file.endsWith('.png')) errors.push(`${name} file should be a PNG`)
  }
  return errors
}

export function validateVaisakhManifest(
  manifest: Record<string, SpriteSheetDef> = VAISAKH_SPRITES,
): string[] {
  const errors: string[] = []
  const expected: Record<string, { frames: number; fps: number; loop: boolean }> = {
    idle: { frames: 4, fps: 4, loop: true },
    talk: { frames: 6, fps: 8, loop: false },
    think: { frames: 4, fps: 5, loop: false },
    shrug: { frames: 3, fps: 6, loop: false },
    happy: { frames: 4, fps: 8, loop: false },
  }
  for (const [name, rule] of Object.entries(expected)) {
    const def = manifest[name]
    if (!def) {
      errors.push(`missing Vaisakh sprite sheet: ${name}`)
      continue
    }
    if (def.frames !== rule.frames) errors.push(`${name} frame count should be ${rule.frames}`)
    if (def.fps !== rule.fps) errors.push(`${name} fps should be ${rule.fps}`)
    if (def.loop !== rule.loop) errors.push(`${name} loop should be ${rule.loop}`)
    if (def.frameWidth !== 48 || def.frameHeight !== 48) errors.push(`${name} frame size should be 48x48`)
    if (!def.file.endsWith('.png')) errors.push(`${name} file should be a PNG`)
  }
  return errors
}

export function validateBossManifest(
  manifest: Record<string, SpriteSheetDef> = BOSS_SPRITES,
): string[] {
  const errors: string[] = []
  const expected: Record<BossAnimationName, { frames: number; fps: number; loop: boolean }> = {
    idle: { frames: 4, fps: 4, loop: true },
    warning: { frames: 3, fps: 5, loop: false },
    toss: { frames: 4, fps: 10, loop: false },
    charge: { frames: 6, fps: 12, loop: true },
    fakeout: { frames: 4, fps: 8, loop: false },
    recovery: { frames: 4, fps: 6, loop: true },
    defeat: { frames: 6, fps: 8, loop: false },
  }
  for (const [name, rule] of Object.entries(expected)) {
    const def = manifest[name]
    if (!def) {
      errors.push(`missing boss sprite sheet: ${name}`)
      continue
    }
    if (def.frames !== rule.frames) errors.push(`${name} frame count should be ${rule.frames}`)
    if (def.fps !== rule.fps) errors.push(`${name} fps should be ${rule.fps}`)
    if (def.loop !== rule.loop) errors.push(`${name} loop should be ${rule.loop}`)
    if (def.frameWidth !== 64 || def.frameHeight !== 64) errors.push(`${name} frame size should be 64x64`)
    if (!def.file.endsWith('.png')) errors.push(`${name} file should be a PNG`)
  }
  return errors
}

export interface EnvironmentManifestFile {
  tileWidth: number
  tileHeight: number
  columns: number
  atlas: string
  assets: Array<{
    key: string
    file: string
    width: number
    height: number
    kind: EnvironmentKind
    atlasIndex?: number
  }>
}

export function collectibleTexturesAvailable(available: Set<string>): boolean {
  return Object.keys(COLLECTIBLE_ASSETS).every((key) => available.has(collectibleTextureKey(key)))
}

export interface CollectibleManifestFile {
  assets: Array<{ id: string; file: string; width: number; height: number; group: string }>
}

export function validateCollectibleManifest(manifest: CollectibleManifestFile): string[] {
  const errors: string[] = []
  if (manifest.assets.length !== Object.keys(COLLECTIBLE_ASSETS).length) {
    errors.push('collectible asset count mismatch')
  }
  const seen = new Set<string>()
  for (const asset of manifest.assets) {
    if (seen.has(asset.id)) errors.push(`duplicate collectible asset: ${asset.id}`)
    seen.add(asset.id)
    const expected = COLLECTIBLE_ASSETS[asset.id]
    if (!expected) {
      errors.push(`unknown collectible asset: ${asset.id}`)
      continue
    }
    if (asset.file !== `${asset.id}.png`) errors.push(`${asset.id} filename mismatch`)
    if (asset.width !== expected.width || asset.height !== expected.height) {
      errors.push(`${asset.id} dimensions mismatch`)
    }
  }
  for (const key of Object.keys(COLLECTIBLE_ASSETS)) {
    if (!seen.has(key)) errors.push(`missing collectible asset: ${key}`)
  }
  return errors
}

export interface ArenaManifestFile {
  tileSize: number
  assets: Array<{
    key: string
    file: string
    width: number
    height: number
    category: ArenaCategory
  }>
}

export function validateArenaManifest(manifest: ArenaManifestFile): string[] {
  const errors: string[] = []
  if (manifest.tileSize !== 32) errors.push('arena tileSize should be 32')
  if (manifest.assets.length !== Object.keys(ARENA_ASSETS).length) {
    errors.push('arena asset count mismatch')
  }
  const seen = new Set<string>()
  for (const asset of manifest.assets) {
    if (seen.has(asset.key)) errors.push(`duplicate arena asset: ${asset.key}`)
    seen.add(asset.key)
    const expected = ARENA_ASSETS[asset.key]
    if (!expected) {
      errors.push(`unknown arena asset: ${asset.key}`)
      continue
    }
    if (asset.file !== `${asset.key}.png`) errors.push(`${asset.key} filename mismatch`)
    if (asset.width !== expected.width || asset.height !== expected.height) {
      errors.push(`${asset.key} dimensions mismatch`)
    }
    if (asset.category !== expected.category) errors.push(`${asset.key} category mismatch`)
    if (expected.category === 'tile' && (asset.width !== 32 || asset.height !== 32)) {
      errors.push(`${asset.key} must be a 32x32 modular tile`)
    }
  }
  for (const key of Object.keys(ARENA_ASSETS)) {
    if (!seen.has(key)) errors.push(`missing arena asset: ${key}`)
  }
  return errors
}

export interface RooftopManifestFile {
  tileSize: number
  assets: Array<{
    key: string
    file: string
    width: number
    height: number
    category: RooftopCategory
  }>
}

export function validateRooftopManifest(manifest: RooftopManifestFile): string[] {
  const errors: string[] = []
  if (manifest.tileSize !== 32) errors.push('rooftop tileSize should be 32')
  if (manifest.assets.length !== Object.keys(ROOFTOP_ASSETS).length) {
    errors.push('rooftop asset count mismatch')
  }
  const seen = new Set<string>()
  for (const asset of manifest.assets) {
    if (seen.has(asset.key)) errors.push(`duplicate rooftop asset: ${asset.key}`)
    seen.add(asset.key)
    const expected = ROOFTOP_ASSETS[asset.key]
    if (!expected) {
      errors.push(`unknown rooftop asset: ${asset.key}`)
      continue
    }
    if (asset.file !== `${asset.key}.png`) errors.push(`${asset.key} filename mismatch`)
    if (asset.width !== expected.width || asset.height !== expected.height) {
      errors.push(`${asset.key} dimensions mismatch`)
    }
    if (asset.category !== expected.category) errors.push(`${asset.key} category mismatch`)
    if (expected.category === 'tile' && (asset.width !== 32 || asset.height !== 32)) {
      errors.push(`${asset.key} must be a 32x32 modular tile`)
    }
  }
  for (const key of Object.keys(ROOFTOP_ASSETS)) {
    if (!seen.has(key)) errors.push(`missing rooftop asset: ${key}`)
  }
  return errors
}

export interface InteriorManifestFile {
  tileSize: number
  assets: Array<{
    key: string
    file: string
    width: number
    height: number
    category: InteriorCategory
  }>
}

export function validateInteriorManifest(manifest: InteriorManifestFile): string[] {
  const errors: string[] = []
  if (manifest.tileSize !== 32) errors.push('interior tileSize should be 32')
  if (manifest.assets.length !== Object.keys(INTERIOR_ASSETS).length) {
    errors.push('interior asset count mismatch')
  }
  const seen = new Set<string>()
  for (const asset of manifest.assets) {
    if (seen.has(asset.key)) errors.push(`duplicate interior asset: ${asset.key}`)
    seen.add(asset.key)
    const expected = INTERIOR_ASSETS[asset.key]
    if (!expected) {
      errors.push(`unknown interior asset: ${asset.key}`)
      continue
    }
    if (asset.file !== `${asset.key}.png`) errors.push(`${asset.key} filename mismatch`)
    if (asset.width !== expected.width || asset.height !== expected.height) {
      errors.push(`${asset.key} dimensions mismatch`)
    }
    if (asset.category !== expected.category) errors.push(`${asset.key} category mismatch`)
  }
  for (const key of Object.keys(INTERIOR_ASSETS)) {
    if (!seen.has(key)) errors.push(`missing interior asset: ${key}`)
  }
  return errors
}

export interface BackgroundManifestFile {
  version: number
  assets: Array<{
    file: string
    width: number
    height: number
    kind: BackgroundKind
    scrollFactor: number
  }>
}

export function validateBackgroundManifest(manifest: BackgroundManifestFile): string[] {
  const errors: string[] = []
  if (manifest.version !== 1) errors.push('background manifest version should be 1')
  if (manifest.assets.length !== Object.keys(BACKGROUND_ASSETS).length) {
    errors.push('background asset count mismatch')
  }
  const byFile = new Map(manifest.assets.map((asset) => [asset.file, asset]))
  for (const def of Object.values(BACKGROUND_ASSETS)) {
    const asset = byFile.get(def.file)
    if (!asset) {
      errors.push(`missing background asset: ${def.file}`)
      continue
    }
    if (asset.width !== def.width || asset.height !== def.height) {
      errors.push(`${def.file} dimensions mismatch`)
    }
    if (asset.kind !== def.kind) errors.push(`${def.file} kind mismatch`)
    if (asset.scrollFactor !== def.scrollFactor) errors.push(`${def.file} scrollFactor mismatch`)
  }
  return errors
}

export function validateEnvironmentManifest(manifest: EnvironmentManifestFile): string[] {
  const errors: string[] = []
  if (manifest.tileWidth !== 32 || manifest.tileHeight !== 32) errors.push('environment tile size must be 32x32')
  if (manifest.columns !== 8) errors.push('environment atlas must have 8 columns')
  if (manifest.atlas !== 'tileset.png') errors.push('environment atlas filename mismatch')
  if (manifest.assets.length !== Object.keys(ENVIRONMENT_ASSETS).length) {
    errors.push('environment asset count mismatch')
  }

  const seen = new Set<string>()
  for (const asset of manifest.assets) {
    if (seen.has(asset.key)) errors.push(`duplicate environment asset: ${asset.key}`)
    seen.add(asset.key)
    const expected = ENVIRONMENT_ASSETS[asset.key]
    if (!expected) {
      errors.push(`unknown environment asset: ${asset.key}`)
      continue
    }
    if (asset.file !== `${asset.key}.png`) errors.push(`${asset.key} filename mismatch`)
    if (asset.width !== expected.width || asset.height !== expected.height) {
      errors.push(`${asset.key} dimensions mismatch`)
    }
    if (asset.kind !== expected.kind) errors.push(`${asset.key} kind mismatch`)
    if (expected.atlasIndex !== undefined && asset.atlasIndex !== expected.atlasIndex) {
      errors.push(`${asset.key} atlasIndex mismatch`)
    }
  }
  for (const key of Object.keys(ENVIRONMENT_ASSETS)) {
    if (!seen.has(key)) errors.push(`missing environment asset: ${key}`)
  }
  return errors
}
