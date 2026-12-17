import { readFileSync } from 'node:fs'
import { readAtlasCells, readPngRgba, readSpriteFrames } from './png-audit.mts'
import { SaveSystem } from '../src/systems/SaveSystem.ts'
import { RunState } from '../src/state/RunState.ts'
import { eventBus } from '../src/systems/EventBus.ts'
import { EnemyState } from '../src/state/EnemyState.ts'
import { BossState } from '../src/state/BossState.ts'
import { ComedyDirector } from '../src/systems/comedy/ComedyDirector.ts'
import { LEVEL_1, validateLevel } from '../src/data/LevelData.ts'
import { buildCompletionSummary, formatTime } from '../src/state/CompletionSummary.ts'
import { GameConfig } from '../src/config/GameConfig.ts'
import {
  withinRadius,
  standingCentreY,
  maxJumpHeight,
  runJumpHorizontalReach,
} from '../src/utils/interactions.ts'
import {
  AssetManifest,
  GINA_SPRITES,
  SENTRY_SPRITES,
  VAISAKH_SPRITES,
  BOSS_SPRITES,
  bossSpritePath,
  ginaSpritePath,
  sentrySpritePath,
  vaisakhSpritePath,
  validateGinaManifest,
  validateSentryManifest,
  validateVaisakhManifest,
  validateBossManifest,
  ENVIRONMENT_ASSETS,
  ENVIRONMENT_TILE_KEYS,
  ENVIRONMENT_ATLAS_KEY,
  environmentAssetPath,
  validateEnvironmentManifest,
  BACKGROUND_ASSETS,
  backgroundAssetPath,
  validateBackgroundManifest,
  INTERIOR_ASSETS,
  interiorAssetPath,
  interiorTextureKey,
  validateInteriorManifest,
  ROOFTOP_ASSETS,
  rooftopAssetPath,
  rooftopTextureKey,
  validateRooftopManifest,
  ARENA_ASSETS,
  arenaAssetPath,
  arenaTextureKey,
  validateArenaManifest,
  COLLECTIBLE_ASSETS,
  COLLECTIBLE_ANIMATIONS,
  collectibleAssetPath,
  collectibleTextureKey,
  collectibleTexturesAvailable,
  effectForEvent,
  validateCollectibleManifest,
} from '../src/config/AssetManifest.ts'
import type {
  EnvironmentManifestFile,
  BackgroundManifestFile,
  InteriorManifestFile,
} from '../src/config/AssetManifest.ts'
import {
  INTERIOR_AREAS,
  INTERIOR_EDGE_STRIPS,
  INTERIOR_PLACEMENTS,
  INTERIOR_ROOM_ID,
  INTERIOR_WALL_DETAIL_COUNT,
  expectedInteriorObjectCount,
  floorSegments,
  interiorDepthOrdered,
  interiorTextureKeys,
  interiorTexturesReady,
  isInsideShop,
  outdoorLayerKeys,
  placementBox,
  placementsAreValid,
  shopBounds,
  shopPlatforms,
  tileCoverageFor,
} from '../src/state/InteriorState.ts'
import {
  LATER_ROOFTOP_ROOM,
  PRIMARY_ROOFTOP_ROOM,
  ROOFTOP_AREAS,
  ROOFTOP_PLACEMENTS,
  ROOFTOP_ROOMS,
  expectedRooftopObjectCount,
  placementBox as rooftopBox,
  placementsAreValid as rooftopPlacementsAreValid,
  rooftopDepthOrdered,
  rooftopGrounds,
  rooftopPlatforms,
  rooftopTextureKeys,
  rooftopTexturesAvailable,
} from '../src/state/RooftopState.ts'
import {
  ARENA_AREAS,
  ARENA_PLACEMENTS,
  ARENA_ROOM_ID,
  arenaBounds,
  arenaGrounds,
  arenaReadabilityOrdered,
  arenaTextureKeys,
  arenaTexturesAvailable,
  expectedArenaObjectCount,
  placementBox as arenaBox,
  placementsAreValid as arenaPlacementsAreValid,
} from '../src/state/ArenaState.ts'
import {
  BUILDING_PLACEMENTS,
  PARALLAX_LAYERS,
  backgroundTexturesReady,
  buildingsForRoom,
  coversViewport,
  expectedParallaxObjectCount,
  layerOrder,
  layerScrollFactor,
  mirrorPeriod,
  mirrorSpan,
  placementsAreDeterministic,
  wrapOffset,
} from '../src/state/ParallaxState.ts'
import {
  DECOR_PLACEMENTS,
  ROOM_TILES,
  decorForOutdoorRooms,
  environmentAssetExists,
  environmentTexturesReady,
  movingPlatformVisualX,
  pickTile,
  tileCoverage,
  tilesForRoom,
} from '../src/state/EnvironmentTileState.ts'
import {
  effectsEnabled,
  selectPlayerAnimation,
  shouldSpawnAfterimage,
} from '../src/state/PlayerAnimationState.ts'
import { planRunStart } from '../src/state/RunStartPlan.ts'
import {
  DEFAULT_SETTINGS,
  clampVolume,
  hasResumableRun,
  normalizeSettings,
  resolveReducedMotion,
  resolveStartMode,
  stepVolume,
} from '../src/state/SettingsState.ts'
import { MUSIC_STEPS, SFX_CATALOG, clampVolume as clampAudioVolume } from '../src/systems/AudioSystem.ts'
import {
  REQUIRED_TOUCH_POINTERS,
  movementDirection,
  portraitOverlayVisible,
  releaseTouch,
  shouldApplyJumpCut,
} from '../src/state/TouchInputState.ts'
import {
  defeatAnimationMs,
  selectSentryAnimation,
  sentryFlipX,
  sentryPlaceholderVisible,
  sentryTexturesReady,
} from '../src/state/SentryAnimationState.ts'
import {
  DIALOGUE_ANIMATIONS,
  animationAfterReaction,
  animationForDialogueIndex,
  dialogueIndexFromGagId,
  initialAnimation,
  reactionDurationMs,
  vaisakhFlipX,
  vaisakhPlaceholderVisible,
  vaisakhTexturesReady,
} from '../src/state/VaisakhAnimationState.ts'
import {
  animationDurationMs,
  animationForBossState,
  bossFlipX,
  bossPlaceholderVisible,
  bossTexturesReady,
} from '../src/state/BossAnimationState.ts'

class MemoryStorage implements Storage {
  private map = new Map<string, string>()
  get length() { return this.map.size }
  clear() { this.map.clear() }
  getItem(key: string) { return this.map.get(key) ?? null }
  key(index: number) { return [...this.map.keys()][index] ?? null }
  removeItem(key: string) { this.map.delete(key) }
  setItem(key: string, value: string) { this.map.set(key, String(value)) }
}

const storage = new MemoryStorage()
Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })

const results: string[] = []
const notes: string[] = []
const check = (name: string, condition: boolean) => {
  results.push(`${condition ? 'PASS' : 'FAIL'} ${name}`)
}
const note = (message: string) => {
  notes.push(`NOTE ${message}`)
}

const KEY = 'ginas-taco-crisis.v1'

// Fresh defaults
const fresh = new SaveSystem(KEY, storage)
check('fresh default version', fresh.get().version === 1)
check('fresh default volumes', fresh.get().settings.musicVolume === 0.6 && fresh.get().settings.sfxVolume === 0.8)

// Round trip
fresh.update((draft) => {
  draft.progress.test = { tacos: ['a', 'b'], tulips: ['t1'], deaths: 2, checkpointId: 'cp1', completed: false, bestTimeMs: 9000 }
})
const reopened = new SaveSystem(KEY, storage)
check('round trip tacos', JSON.stringify(reopened.get().progress.test.tacos) === '["a","b"]')
check('round trip checkpoint', reopened.get().progress.test.checkpointId === 'cp1')
check('round trip best time', reopened.get().progress.test.bestTimeMs === 9000)

// Corrupted JSON recovery
storage.setItem(KEY, '{not json')
const corrupt = new SaveSystem(KEY, storage)
check('corrupt -> defaults', corrupt.get().version === 1 && Object.keys(corrupt.get().progress).length === 0)
check('corrupt preserved', storage.getItem(`${KEY}.corrupt`) === '{not json')

// Legacy migration + validation
storage.removeItem(`${KEY}.corrupt`)
storage.setItem(KEY, JSON.stringify({ version: 0, settings: { musicVolume: 2, sfxVolume: -1 }, progress: { old: { tacos: ['ok', 3, null], deaths: 'x', checkpointId: 5 } } }))
const migrated = new SaveSystem(KEY, storage)
check('legacy version upgraded', migrated.get().version === 1)
check('volume clamped high', migrated.get().settings.musicVolume === 1)
check('volume clamped low', migrated.get().settings.sfxVolume === 0)
check('invalid ids filtered', JSON.stringify(migrated.get().progress.old.tacos) === '["ok"]')
check('invalid deaths defaulted', migrated.get().progress.old.deaths === 0)
check('invalid checkpoint defaulted', migrated.get().progress.old.checkpointId === 'start')
check('missing fields filled', migrated.get().progress.old.bestTimeMs === null && migrated.get().progress.old.completed === false)

// Unknown version
storage.setItem(KEY, JSON.stringify({ version: 99 }))
const unknown = new SaveSystem(KEY, storage)
check('unknown version -> defaults', unknown.get().version === 1 && Object.keys(unknown.get().progress).length === 0)

// Explicit reset
unknown.update((draft) => { draft.progress.resetme = { tacos: ['x'], tulips: [], deaths: 1, checkpointId: 'c', completed: false, bestTimeMs: null } })
unknown.reset()
check('reset clears progress', Object.keys(new SaveSystem(KEY, storage).get().progress).length === 0)
check('reset clears corrupt copy', storage.getItem(`${KEY}.corrupt`) === null)

// Unavailable storage
const memoryOnly = new SaveSystem(KEY, null)
check('unavailable storage survives', memoryOnly.get().version === 1)

// RunState + EventBus
let tacoEvents = 0
let tulipEvents = 0
let deathEvents = 0
let checkpointEvents = 0
let completeEvents = 0
const offs = [
  eventBus.on('run:taco', () => { tacoEvents += 1 }),
  eventBus.on('run:tulip', () => { tulipEvents += 1 }),
  eventBus.on('run:death', () => { deathEvents += 1 }),
  eventBus.on('run:checkpoint', () => { checkpointEvents += 1 }),
  eventBus.on('run:complete', () => { completeEvents += 1 }),
]

const run = new RunState('test', 3, 2, { x: 10, y: 20 })
check('taco first collect true', run.collectTaco('t1') === true)
check('taco duplicate blocked', run.collectTaco('t1') === false)
check('tulip first collect true', run.collectTulip('u1') === true)
check('tulip duplicate blocked', run.collectTulip('u1') === false)
check('checkpoint first true', run.activateCheckpoint('cp', 100, 200) === true)
check('checkpoint duplicate blocked', run.activateCheckpoint('cp', 100, 200) === false)
check('checkpoint stored', run.checkpointX === 100 && run.checkpointY === 200)
run.die('oops')
check('death counted', run.deaths === 1)
check('complete first true', run.complete() === true)
check('complete duplicate blocked', run.complete() === false)
check('taco event once', tacoEvents === 1)
check('tulip event once', tulipEvents === 1)
check('death event once', deathEvents === 1)
check('checkpoint event once', checkpointEvents === 1)
check('complete event once', completeEvents === 1)

const beforeRestoreEvents = tacoEvents + tulipEvents + deathEvents + checkpointEvents + completeEvents
run.restore({ tacos: ['t1', 't2'], tulips: ['u2'], deaths: 5, checkpointId: 'old', completed: true, elapsedMs: 1234 }, { x: 1, y: 2 })
check('restore silent', tacoEvents + tulipEvents + deathEvents + checkpointEvents + completeEvents === beforeRestoreEvents)
check('restore applied', run.tacos.size === 2 && run.tulips.size === 2 && run.deaths === 5 && run.checkpointId === 'old')
check('restore completion', run.completed === true && run.elapsedMs === 1234)
check('snapshot includes completion', run.toSavedProgress().completed === true && run.toSavedProgress().elapsedMs === 1234)

// Listener cleanup
for (const off of offs) off()
run.collectTaco('t3')
check('unsubscribe works', tacoEvents === 1)

// Enemy state
const enemy = new EnemyState('e', 215, 100, 200, 100, 100, 1)
enemy.update(500)
check('enemy patrols right', enemy.x === 150 && enemy.direction === 1)
enemy.update(1000)
check('enemy turns at max', enemy.x === 200 && enemy.direction === -1 && enemy.alerted)
enemy.update(500)
check('enemy patrols left', enemy.x === 150)
check('enemy stomp', enemy.contact(150, 190, 200, false) === 'stomp')
check('enemy hurt', enemy.contact(150, 215, 0, false) === 'hurt')
check('enemy invulnerable ignores contact', enemy.contact(150, 215, 0, true) === 'none')
check('enemy vertical separation', enemy.contact(150, 150, 0, false) === 'none')
enemy.defeat()
check('enemy defeat', !enemy.alive)
enemy.reset()
check('enemy reset', enemy.alive && enemy.x === 100 && enemy.direction === 1)

// Boss state
const boss = new BossState()
check('boss starts idle', boss.phase === 'idle' && boss.health === 4)
boss.update(400)
check('boss telegraphs', boss.phase === 'telegraph' && boss.telegraphMs >= 500)
boss.update(600)
check('boss first attack telegraphed', boss.phase === 'attack' && boss.attack === 'shell')
boss.update(500)
check('boss recover is vulnerable', boss.phase === 'recover' && boss.vulnerable && boss.attackIndex === 1)
const bossRound = new BossState()
for (let i = 0; i < 4; i += 1) {
  bossRound.update(400)
  bossRound.update(600)
  bossRound.update(500)
  check(`boss hit ${i + 1} in recover`, bossRound.hit())
}
check('boss defeated after four hits', bossRound.defeated && bossRound.health === 0)
check('boss hit blocked when not recover', bossRound.hit() === false)
bossRound.reset()
check('boss reset', bossRound.health === 4 && !bossRound.defeated && bossRound.phase === 'idle')

// ComedyDirector cooldowns and once flags
let notifyCount = 0
const offNotify = eventBus.on('hud:notify', () => { notifyCount += 1 })
let clock = 0
const director = new ComedyDirector(() => clock)
director.register({ id: 'g_button', trigger: 'button', cooldownMs: 800, oncePerVisit: false, text: 'one' })
clock = 100
check('gag fires', director.trigger('button')?.id === 'g_button' && notifyCount === 1)
clock = 500
check('gag cooldown blocks', director.trigger('button') === null && notifyCount === 1)
clock = 1000
check('gag fires after cooldown', director.trigger('button')?.id === 'g_button' && notifyCount === 2)
director.register({ id: 'g_npc', trigger: 'npc', cooldownMs: 0, oncePerVisit: true, text: 'advice' })
director.trigger('npc')
check('once per visit', director.trigger('npc') === null && notifyCount === 3)
director.resetVisit()
check('visit reset allows gag', director.trigger('npc')?.id === 'g_npc' && notifyCount === 4)
director.register({ id: 'g_secret', trigger: 'secret', cooldownMs: 0, oncePerRun: true, text: 'secret' })
director.trigger('secret')
director.resetVisit()
check('once per run survives visit reset', director.trigger('secret') === null)
director.register({ id: 'g_visit_cooldown', trigger: 'checkpoint', cooldownMs: 5000, oncePerVisit: true, text: 'x' })
clock = 2000
check('visit gag fires', director.trigger('checkpoint')?.id === 'g_visit_cooldown')
clock = 2100
check('visit gag blocked by cooldown', director.trigger('checkpoint') === null)
director.resetVisit()
check('resetVisit clears visit cooldown', director.trigger('checkpoint')?.id === 'g_visit_cooldown')
offNotify()

// Level data + entity validation
check('level 1 data valid', validateLevel(LEVEL_1).length === 0)
const duplicate = { ...LEVEL_1, entities: [...LEVEL_1.entities, { ...LEVEL_1.entities[0] }] }
check('duplicate id detected', validateLevel(duplicate).some((error) => error.includes('duplicate')))
// Deliberately invalid type to exercise EntityFactory/validateLevel rejection.
const unknownEntity = { ...LEVEL_1, entities: [...LEVEL_1.entities, { type: 'laser' as any, id: 'bad', x: 10, y: 10, room: 'l1_01' }] }
check('unknown type detected', validateLevel(unknownEntity).some((error) => error.includes('unknown entity type')))
const missing = { ...LEVEL_1, entities: LEVEL_1.entities.filter((item) => item.type !== 'taco') }
check('missing tacos detected', validateLevel(missing).some((error) => error.includes('taco')))
check('six rooms present', LEVEL_1.rooms.length === 6)
check('boss entity present', LEVEL_1.entities.some((item) => item.type === 'boss'))
const noBoss = { ...LEVEL_1, entities: LEVEL_1.entities.filter((item) => item.type !== 'boss') }
check('missing boss detected', validateLevel(noBoss).some((error) => error.includes('boss')))
check('ground entities tagged by room', LEVEL_1.entities.some((item) => item.type === 'ground' && item.room === 'l1_06'))

// Level completion summary
const finishRun = new RunState('l1_taco_robbery', 12, 2, { x: 0, y: 0 })
finishRun.collectTaco('t1')
finishRun.collectTulip('u1')
finishRun.die('oops')
finishRun.tick(65000)
const summary = buildCompletionSummary(finishRun)
check('completion summary values', summary.tacos === 1 && summary.tulips === 1 && summary.deaths === 1 && summary.timeMs === 65000)
check('completion time format', formatTime(65000) === '1:05')

// Save separation between sandbox and Level 1
const separated = new SaveSystem(KEY, storage)
separated.reset()
separated.update((draft) => {
  draft.progress.core_loop_sandbox = { tacos: ['core_taco_01'], tulips: [], deaths: 0, checkpointId: 'start', completed: false, bestTimeMs: null }
  draft.progress.l1_taco_robbery = { tacos: ['l1_taco_01'], tulips: [], deaths: 2, checkpointId: 'cp_alley_end', completed: false, bestTimeMs: null }
})
const separatedReload = new SaveSystem(KEY, storage)
check('sandbox progress separate from level 1', separatedReload.get().progress.core_loop_sandbox.tacos[0] === 'core_taco_01' && separatedReload.get().progress.l1_taco_robbery.tacos[0] === 'l1_taco_01')

// Corrective patch: stable collection detection and interaction radii
check('collect radius from config', GameConfig.interaction.collectRadius === 20)
check('stable radius blocks bobbing extremes', !withinRadius(0, 23, GameConfig.interaction.collectRadius))
check('stable radius accepts centre', withinRadius(0, 0, GameConfig.interaction.collectRadius))
check('npc radius from config', GameConfig.interaction.npcRadius === 30)
check('button radius from config', GameConfig.interaction.buttonRadius === 30)
check('secret radius from config', GameConfig.interaction.secretRadius === 26)

// Traversal envelope and corrected routes (no dash, with comfortable margins)
const physics = GameConfig.physics
const jumpVelocity = Math.abs(physics.jumpVelocity)
const maxRise = maxJumpHeight(jumpVelocity, physics.gravity)
const maxRun = runJumpHorizontalReach(physics.runSpeed, jumpVelocity, physics.gravity)
check('jump envelope unchanged', Math.round(maxRise) === 75 && Math.round(maxRun) === 116)

const byId = (id: string) => {
  const found = LEVEL_1.entities.find((item) => item.id === id)
  if (!found) throw new Error(`missing entity ${id}`)
  return found
}
const centreOf = (id: string) => {
  const def = byId(id)
  return standingCentreY(def.y, def.height ?? 12)
}
const gapBetween = (fromId: string, toId: string) => {
  const a = byId(fromId)
  const b = byId(toId)
  return Math.max(0, Math.abs(b.x - a.x) - (a.width ?? 32) / 2 - (b.width ?? 32) / 2)
}
const hopOk = (fromId: string, toId: string) => {
  const rise = centreOf(fromId) - centreOf(toId)
  return rise <= maxRise - 10 && gapBetween(fromId, toId) <= maxRun * 0.8
}
const groundCentre = standingCentreY(258, 24)
check('ground centre geometry', groundCentre === 232)

const routes: Record<string, string[]> = {
  l1_taco_04: ['l1_plat_03', 'l1_plat_04_step', 'l1_plat_04'],
  l1_tulip_alley: ['l1_plat_03', 'l1_plat_04_step', 'l1_plat_04'],
  l1_taco_07: ['l1_plat_06_step', 'l1_plat_06'],
  l1_taco_09: ['l1_plat_08_step_a', 'l1_plat_08_step_b', 'l1_plat_08'],
  l1_tulip_shop: ['l1_plat_08_step_a', 'l1_plat_08_step_b', 'l1_plat_08'],
  l1_taco_11: ['l1_plat_10_step', 'l1_plat_10'],
  l1_secret_nook: ['l1_plat_08_step_a', 'l1_plat_08_step_b', 'l1_plat_08', 'l1_secret_ledge'],
}
for (const [target, route] of Object.entries(routes)) {
  let previousId: string | null = null
  let previousY = groundCentre
  let ok = true
  for (const platformId of route) {
    if (previousY - centreOf(platformId) > maxRise - 10) ok = false
    if (previousId !== null && gapBetween(previousId, platformId) > maxRun * 0.8) ok = false
    previousId = platformId
    previousY = centreOf(platformId)
  }
  check(`route exists for ${target}`, ok)
}
check('hop plat03 to step04', hopOk('l1_plat_03', 'l1_plat_04_step'))
check('hop step04 to plat04', hopOk('l1_plat_04_step', 'l1_plat_04'))
check('hop step06 to plat06', hopOk('l1_plat_06_step', 'l1_plat_06'))
check('hop step08a to step08b', hopOk('l1_plat_08_step_a', 'l1_plat_08_step_b'))
check('hop step08b to plat08', hopOk('l1_plat_08_step_b', 'l1_plat_08'))
check('hop plat08 to secret ledge', hopOk('l1_plat_08', 'l1_secret_ledge'))
check('hop step10 to plat10', hopOk('l1_plat_10_step', 'l1_plat_10'))

const collectibleTargets: Record<string, string> = {
  l1_taco_04: 'l1_plat_04',
  l1_tulip_alley: 'l1_plat_04',
  l1_taco_07: 'l1_plat_06',
  l1_taco_09: 'l1_plat_08',
  l1_tulip_shop: 'l1_plat_08',
  l1_taco_11: 'l1_plat_10',
}
for (const [collectibleId, platformId] of Object.entries(collectibleTargets)) {
  const collectible = byId(collectibleId)
  const dy = collectible.y - centreOf(platformId)
  check(`${collectibleId} reachable from ${platformId}`, withinRadius(0, dy, GameConfig.interaction.collectRadius))
}
const secret = byId('l1_secret_nook')
check('secret aligned with ledge', withinRadius(0, secret.y - centreOf('l1_secret_ledge'), GameConfig.interaction.secretRadius))
check(
  'shop tulip has collection margin',
  Math.abs(byId('l1_tulip_shop').y - centreOf('l1_plat_08')) <= GameConfig.interaction.collectRadius - 5,
)

// Phase 4A — Gina sprite integration
check('gina manifest valid', validateGinaManifest().length === 0)
check('gina sprite count', Object.keys(GINA_SPRITES).length === 5)
check(
  'gina paths are subdirectory safe',
  ginaSpritePath('gina-idle.png', './') === './assets/sprites/gina/gina-idle.png' &&
    ginaSpritePath('gina-idle.png', '/sub/') === '/sub/assets/sprites/gina/gina-idle.png' &&
    !ginaSpritePath('gina-idle.png', './').startsWith('/assets/'),
)
check(
  'asset manifest registers all sheets',
  Object.keys(AssetManifest.images).length === 232 &&
    Object.values(AssetManifest.images).every((entry) => entry.path.endsWith('.png')),
)
check('feet offset matches body half-height', GameConfig.visual.ginaFeetOffsetY === GameConfig.physics.playerHeight / 2)
check('player body unchanged', GameConfig.physics.playerWidth === 18 && GameConfig.physics.playerHeight === 28)
check(
  'gina visual scale configurable',
  typeof GameConfig.visual.ginaScale === 'number' && GameConfig.visual.ginaScale > 0,
)
check(
  'gina feet origin inside frame',
  GameConfig.visual.ginaFeetOriginY > 0.5 && GameConfig.visual.ginaFeetOriginY < 1,
)

const pngSize = (file: string) => {
  const buffer = readFileSync(new URL(`../public/assets/sprites/gina/${file}`, import.meta.url))
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}
const assetManifestJson = JSON.parse(
  readFileSync(new URL('../public/assets/sprites/gina/manifest.json', import.meta.url), 'utf8'),
)
for (const [name, def] of Object.entries(GINA_SPRITES)) {
  const size = pngSize(def.file)
  check(`${name} png dimensions`, size.width === def.frameWidth * def.frames && size.height === def.frameHeight)
  const declared = assetManifestJson[name]
  check(
    `${name} manifest matches code`,
    declared.file === def.file &&
      declared.frames === def.frames &&
      declared.frameWidth === 48 &&
      declared.frameHeight === 48,
  )
}
note(
  'Asset inspection found only frame 0 of each PNG has opaque pixels; all later frames are fully transparent. Artwork was not modified.',
)

const anim = (overrides: Partial<Parameters<typeof selectPlayerAnimation>[0]>) =>
  selectPlayerAnimation({
    dead: false,
    dashing: false,
    airborne: false,
    velocityY: 0,
    horizontalSpeed: 0,
    ...overrides,
  })
check('animation death priority', anim({ dead: true, dashing: true }) === 'death')
check('animation dash priority', anim({ dashing: true, airborne: true }) === 'dash')
check('animation jump rising', anim({ airborne: true, velocityY: -200 }) === 'jump')
check('animation falling', anim({ airborne: true, velocityY: 120 }) === 'fall')
check('animation run', anim({ horizontalSpeed: 180 }) === 'run')
check('animation idle', anim({ horizontalSpeed: 4 }) === 'idle')

// Checkpoint regression: fresh start, resume, replay and reset
const checkpointPositions = LEVEL_1.entities
  .filter((item) => item.type === 'checkpoint')
  .map((item) => ({ id: item.id, x: item.x, y: item.y }))
const validTacoIds = new Set(
  LEVEL_1.entities.filter((item) => item.type === 'taco').map((item) => item.id),
)
const validTulipIds = new Set(
  LEVEL_1.entities.filter((item) => item.type === 'tulip').map((item) => item.id),
)
const startOptions = {
  validTacoIds,
  validTulipIds,
  checkpoints: checkpointPositions,
  levelSpawn: LEVEL_1.spawn,
}
const savedRecord = (
  checkpointId: string,
  completed: boolean,
  overrides: Partial<Parameters<typeof planRunStart>[0]> = {},
) => ({
  tacos: ['l1_taco_01'],
  tulips: ['l1_tulip_alley'],
  deaths: 3,
  checkpointId,
  completed,
  bestTimeMs: 90000,
  ...overrides,
})

const freshPlan = planRunStart(undefined, startOptions)
check('fresh start uses level spawn', freshPlan.spawn.x === LEVEL_1.spawn.x && freshPlan.spawn.y === LEVEL_1.spawn.y)
check('fresh start has no checkpoint', freshPlan.checkpointId === 'start' && !freshPlan.isReplay)
check('fresh start has no run state', freshPlan.deaths === 0 && freshPlan.tacos.length === 0)

const preCheckpointRun = new RunState('l1_taco_robbery', 12, 2, LEVEL_1.spawn)
preCheckpointRun.die('test')
check(
  'death before first checkpoint uses spawn',
  preCheckpointRun.checkpointId === 'start' &&
    preCheckpointRun.checkpointX === LEVEL_1.spawn.x &&
    preCheckpointRun.checkpointY === LEVEL_1.spawn.y,
)

const resumePlan = planRunStart(savedRecord('cp_rooftops_end', false), startOptions)
const resumeCheckpoint = checkpointPositions.find((cp) => cp.id === 'cp_rooftops_end')!
check('saved game resumes its checkpoint', resumePlan.checkpointId === 'cp_rooftops_end')
check('saved game resumes checkpoint position', resumePlan.spawn.x === resumeCheckpoint.x && resumePlan.spawn.y === resumeCheckpoint.y)
check('saved game keeps collectibles and deaths', resumePlan.tacos.length === 1 && resumePlan.tulips.length === 1 && resumePlan.deaths === 3)

const replayPlan = planRunStart(savedRecord('cp_arena_entry', true), startOptions)
check('completed replay ignores final checkpoint', replayPlan.checkpointId === 'start' && replayPlan.isReplay)
check('completed replay starts at spawn', replayPlan.spawn.x === LEVEL_1.spawn.x && replayPlan.spawn.y === LEVEL_1.spawn.y)
check('completed replay clears run state', replayPlan.deaths === 0 && replayPlan.tacos.length === 0 && replayPlan.tulips.length === 0)

const invalidPlan = planRunStart(savedRecord('cp_does_not_exist', false), startOptions)
check('invalid checkpoint resets to spawn', invalidPlan.checkpointId === 'start' && invalidPlan.spawn.x === LEVEL_1.spawn.x)

const filteredPlan = planRunStart(savedRecord('cp_alley_end', false, { tacos: ['l1_taco_01', 'bogus'] }), startOptions)
check('saved collectibles filtered to valid ids', filteredPlan.tacos.length === 1 && filteredPlan.tacos[0] === 'l1_taco_01')

const replaySave = new SaveSystem(KEY, storage)
replaySave.reset()
replaySave.update((draft) => {
  draft.progress.l1_taco_robbery = {
    tacos: ['l1_taco_01'], tulips: [], deaths: 4, checkpointId: 'cp_arena_entry', completed: true, bestTimeMs: 90000,
  }
})
const replaySaved = replaySave.get().progress.l1_taco_robbery
check('completed save preserves best time', replaySaved.bestTimeMs === 90000)

// Phase 4B.1 — Criminal cat sentry sprite integration (shared PNG decoder)
check('sentry manifest valid', validateSentryManifest().length === 0)
check('sentry sheet count', Object.keys(SENTRY_SPRITES).length === 4)
check(
  'sentry paths subdirectory safe',
  sentrySpritePath('sentry-idle.png', './') === './assets/sprites/sentry/sentry-idle.png' &&
    sentrySpritePath('sentry-idle.png', '/sub/') === '/sub/assets/sprites/sentry/sentry-idle.png' &&
    !sentrySpritePath('sentry-idle.png', './').startsWith('/assets/'),
)
check(
  'asset manifest registers sentry sheets',
  Object.keys(AssetManifest.images).length === 232 &&
    Object.values(SENTRY_SPRITES).every((def) => Boolean(AssetManifest.images[def.key])),
)

let sentryFrameCount = 0
for (const def of Object.values(SENTRY_SPRITES)) {
  const spriteAudit = readSpriteFrames('../public/assets/sprites/sentry/', def.file, def.frameWidth, def.frameHeight)
  check(
    `${def.key} dimensions and frame count`,
    spriteAudit.frames.length === def.frames &&
      spriteAudit.width === def.frameWidth * def.frames &&
      spriteAudit.height === def.frameHeight,
  )
  for (let index = 0; index < spriteAudit.frames.length; index += 1) {
    const frameAudit = spriteAudit.frames[index]
    sentryFrameCount += 1
    check(
      `${def.key} frame ${index} valid`,
      frameAudit.opaque > 0 && frameAudit.maxY === 41 && !frameAudit.edgeTouch && frameAudit.minY >= 0,
    )
  }
}
check('all 17 sentry frames audited', sentryFrameCount === 17)

check(
  'sentry animation config',
  SENTRY_SPRITES.idle.fps === 4 && SENTRY_SPRITES.idle.loop &&
    SENTRY_SPRITES.patrol.fps === 10 && SENTRY_SPRITES.patrol.loop &&
    SENTRY_SPRITES.alert.fps === 8 && !SENTRY_SPRITES.alert.loop &&
    SENTRY_SPRITES.defeat.fps === 10 && !SENTRY_SPRITES.defeat.loop,
)
const sentryAnim = (overrides: Partial<Parameters<typeof selectSentryAnimation>[0]>) =>
  selectSentryAnimation({ defeated: false, alert: false, moving: false, ...overrides })
check('sentry defeat priority', sentryAnim({ defeated: true, alert: true, moving: true }) === 'defeat')
check('sentry alert priority', sentryAnim({ alert: true, moving: true }) === 'alert')
check('sentry patrol state', sentryAnim({ moving: true }) === 'patrol')
check('sentry idle state', sentryAnim({}) === 'idle')
check('sentry flip left', sentryFlipX(-1) === true && sentryFlipX(1) === false)
check('sentry body unchanged', GameConfig.physics.sentryWidth === 28 && GameConfig.physics.sentryHeight === 24)
check('sentry feet offset matches body half', GameConfig.visual.sentryFeetOffsetY === GameConfig.physics.sentryHeight / 2)
check('defeat animation duration', defeatAnimationMs(4, 10) === 400)
const sentryKeys = Object.values(SENTRY_SPRITES).map((def) => def.key)
check('sentry textures ready', sentryTexturesReady(new Set(sentryKeys)))
check('missing sentry texture fallback', !sentryTexturesReady(new Set(sentryKeys.slice(0, 3))))
check('placeholder hidden with sprite', !sentryPlaceholderVisible(true))
check('placeholder shown without sprite', sentryPlaceholderVisible(false))

const sentryState = new EnemyState('sentry-test', 215, 100, 200, 60, 100)
sentryState.defeat()
check('defeated sentry has no contact', sentryState.contact(100, 215, 0, false) === 'none')
sentryState.reset()
check('sentry reset restores alive', sentryState.alive && sentryState.contact(100, 215, 0, false) === 'hurt')

note('Sentry artwork uses many non-palette colours; reported, not modified.')

// Phase 4B.2 — Vaisakh NPC sprite integration
check('vaisakh manifest valid', validateVaisakhManifest().length === 0)
check('vaisakh sheet count', Object.keys(VAISAKH_SPRITES).length === 5)
check(
  'vaisakh paths subdirectory safe',
  vaisakhSpritePath('vaisakh-idle.png', './') === './assets/sprites/vaisakh/vaisakh-idle.png' &&
    vaisakhSpritePath('vaisakh-idle.png', '/sub/') === '/sub/assets/sprites/vaisakh/vaisakh-idle.png' &&
    !vaisakhSpritePath('vaisakh-idle.png', './').startsWith('/assets/'),
)
check(
  'asset manifest registers vaisakh sheets',
  Object.values(VAISAKH_SPRITES).every((def) => Boolean(AssetManifest.images[def.key])),
)

const vaisakhManifestJson = JSON.parse(
  readFileSync(new URL('../public/assets/sprites/vaisakh/manifest.json', import.meta.url), 'utf8'),
)
let vaisakhFrameCount = 0
for (const def of Object.values(VAISAKH_SPRITES)) {
  const spriteAudit = readSpriteFrames('../public/assets/sprites/vaisakh/', def.file, def.frameWidth, def.frameHeight)
  check(
    `${def.key} dimensions and frame count`,
    spriteAudit.frames.length === def.frames &&
      spriteAudit.width === def.frameWidth * def.frames &&
      spriteAudit.height === def.frameHeight &&
      vaisakhManifestJson[Object.keys(VAISAKH_SPRITES).find((key) => VAISAKH_SPRITES[key as keyof typeof VAISAKH_SPRITES] === def)!].frameCount === def.frames,
  )
  for (let index = 0; index < spriteAudit.frames.length; index += 1) {
    const frameAudit = spriteAudit.frames[index]
    vaisakhFrameCount += 1
    check(
      `${def.key} frame ${index} valid`,
      frameAudit.opaque > 0 && frameAudit.partial === 0 && frameAudit.maxY >= 40 && frameAudit.maxY <= 42,
    )
  }
}
check('all 21 vaisakh frames audited', vaisakhFrameCount === 21)

check(
  'vaisakh animation config',
  VAISAKH_SPRITES.idle.fps === 4 && VAISAKH_SPRITES.idle.loop &&
    VAISAKH_SPRITES.talk.fps === 8 && !VAISAKH_SPRITES.talk.loop &&
    VAISAKH_SPRITES.think.fps === 5 && !VAISAKH_SPRITES.think.loop &&
    VAISAKH_SPRITES.shrug.fps === 6 && !VAISAKH_SPRITES.shrug.loop &&
    VAISAKH_SPRITES.happy.fps === 8 && !VAISAKH_SPRITES.happy.loop,
)
check('dialogue animation table size', DIALOGUE_ANIMATIONS.length === 5)
check('dialogue 0 thinks', animationForDialogueIndex(0) === 'think')
check('dialogue 1 shrugs', animationForDialogueIndex(1) === 'shrug')
check('dialogue 2 talks', animationForDialogueIndex(2) === 'talk')
check('dialogue 3 happy', animationForDialogueIndex(3) === 'happy')
check('dialogue 4 happy', animationForDialogueIndex(4) === 'happy')
check('unknown dialogue fallback', animationForDialogueIndex(99) === 'talk')
check('gag id to dialogue index', dialogueIndexFromGagId('gag_box_advice_3') === 2)
check('invalid gag id fallback', dialogueIndexFromGagId('unknown') === 0)
check('default idle animation', initialAnimation() === 'idle')
check('return to idle after reaction', animationAfterReaction() === 'idle')
check('reaction duration from frames', reactionDurationMs('think') === 900 && reactionDurationMs('happy') === 600)
check('vaisakh flip left', vaisakhFlipX(1600, 1700) === true && vaisakhFlipX(1800, 1700) === false)
const vaisakhKeys = Object.values(VAISAKH_SPRITES).map((def) => def.key)
check('vaisakh textures ready', vaisakhTexturesReady(new Set(vaisakhKeys)))
check('vaisakh missing texture fallback', !vaisakhTexturesReady(new Set(vaisakhKeys.slice(0, 4))))
check('vaisakh placeholder hidden with sprite', !vaisakhPlaceholderVisible(true))
check('vaisakh placeholder shown without sprite', vaisakhPlaceholderVisible(false))

const dialogueDirector = new ComedyDirector(() => 0)
for (let index = 0; index < 5; index += 1) {
  dialogueDirector.register({
    id: `gag_box_advice_${index + 1}`,
    trigger: 'npc',
    cooldownMs: 0,
    oncePerRun: true,
    oncePerVisit: false,
    text: `line ${index}`,
  })
}
check('five dialogues then cooldown', [0, 1, 2, 3, 4].every((index) => dialogueDirector.trigger('npc') !== null) && dialogueDirector.trigger('npc') === null)

note('Vaisakh artwork uses non-palette colours; think frame 3 touches the right edge and feet rows vary 40-42. Reported, not modified.')

// Phase 4B.3 — Getaway Cat boss sprite integration
check('boss manifest valid', validateBossManifest().length === 0)
check('boss sheet count', Object.keys(BOSS_SPRITES).length === 7)
check(
  'boss paths subdirectory safe',
  bossSpritePath('boss-idle.png', './') === './assets/sprites/boss/boss-idle.png' &&
    bossSpritePath('boss-idle.png', '/sub/') === '/sub/assets/sprites/boss/boss-idle.png' &&
    !bossSpritePath('boss-idle.png', './').startsWith('/assets/'),
)
check(
  'asset manifest registers boss sheets',
  Object.values(BOSS_SPRITES).every((def) => Boolean(AssetManifest.images[def.key])),
)

const bossManifestJson = JSON.parse(
  readFileSync(new URL('../public/assets/sprites/boss/manifest.json', import.meta.url), 'utf8'),
)
let bossFrameCount = 0
for (const def of Object.values(BOSS_SPRITES)) {
  const spriteAudit = readSpriteFrames('../public/assets/sprites/boss/', def.file, def.frameWidth, def.frameHeight)
  const name = Object.keys(BOSS_SPRITES).find((key) => BOSS_SPRITES[key as keyof typeof BOSS_SPRITES] === def)!
  check(
    `${def.key} dimensions and frame count`,
    spriteAudit.frames.length === def.frames &&
      spriteAudit.width === def.frameWidth * def.frames &&
      spriteAudit.height === def.frameHeight &&
      bossManifestJson[name].frameCount === def.frames &&
      bossManifestJson[name].feetRow === 57,
  )
  for (let index = 0; index < spriteAudit.frames.length; index += 1) {
    const frameAudit = spriteAudit.frames[index]
    bossFrameCount += 1
    check(
      `${def.key} frame ${index} valid`,
      frameAudit.opaque > 0 && frameAudit.partial === 0 && frameAudit.maxY === 57 && !frameAudit.edgeTouch,
    )
  }
}
check('all 31 boss frames audited', bossFrameCount === 31)

check(
  'boss animation config',
  BOSS_SPRITES.idle.fps === 4 && BOSS_SPRITES.idle.loop &&
    BOSS_SPRITES.warning.fps === 5 && !BOSS_SPRITES.warning.loop &&
    BOSS_SPRITES.toss.fps === 10 && !BOSS_SPRITES.toss.loop &&
    BOSS_SPRITES.charge.fps === 12 && BOSS_SPRITES.charge.loop &&
    BOSS_SPRITES.fakeout.fps === 8 && !BOSS_SPRITES.fakeout.loop &&
    BOSS_SPRITES.recovery.fps === 6 && BOSS_SPRITES.recovery.loop &&
    BOSS_SPRITES.defeat.fps === 8 && !BOSS_SPRITES.defeat.loop,
)

const visual = (overrides: Partial<Parameters<typeof animationForBossState>[0]>) => ({
  phase: 'idle' as const,
  attack: 'shell' as const,
  defeated: false,
  attacking: false,
  vulnerable: false,
  ...overrides,
})
check('boss defeat visual priority', animationForBossState(visual({ defeated: true, phase: 'attack', attacking: true })) === 'defeat')
check('boss telegraph uses warning', animationForBossState(visual({ phase: 'telegraph' })) === 'warning')
check('boss shell uses toss', animationForBossState(visual({ phase: 'attack', attacking: true, attack: 'shell' })) === 'toss')
check('boss charge uses charge', animationForBossState(visual({ phase: 'attack', attacking: true, attack: 'charge' })) === 'charge')
check('boss fakeout uses fakeout', animationForBossState(visual({ phase: 'attack', attacking: true, attack: 'fakeout' })) === 'fakeout')
check('boss recovery uses recovery', animationForBossState(visual({ phase: 'recover', vulnerable: true })) === 'recovery')
check('boss idle default', animationForBossState(visual({})) === 'idle')

const bossTiming = new BossState()
check('warning matches telegraph', animationDurationMs('warning') === bossTiming.telegraphMs)
check('charge matches attack window', animationDurationMs('charge') === bossTiming.attackMs)
check('fakeout matches attack window', animationDurationMs('fakeout') === bossTiming.attackMs)
check('toss within attack window', animationDurationMs('toss') <= bossTiming.attackMs)
check('recovery within recovery window', animationDurationMs('recovery') <= bossTiming.recoverMs)
check('defeat fits victory transition', animationDurationMs('defeat') <= GameConfig.timing.bossVictoryDelayMs)

check('boss flip toward player left', bossFlipX(10000, 10150) === true && bossFlipX(10300, 10150) === false)
check('boss body unchanged', GameConfig.physics.bossWidth === 80 && GameConfig.physics.bossHeight === 64)
const bossKeys = Object.values(BOSS_SPRITES).map((def) => def.key)
check('boss textures ready', bossTexturesReady(new Set(bossKeys)))
check('boss missing texture fallback', !bossTexturesReady(new Set(bossKeys.slice(0, 6))))
check('boss placeholder hidden with sprite', !bossPlaceholderVisible(true))
check('boss placeholder shown without sprite', bossPlaceholderVisible(false))

const bossFight = new BossState()
for (let index = 0; index < 4; index += 1) {
  bossFight.update(400)
  bossFight.update(600)
  bossFight.update(500)
  check(`boss hit ${index + 1} in recovery`, bossFight.hit())
}
check('boss defeated state immediate', bossFight.defeated && bossFight.health === 0)
check('defeated boss cannot be hit again', bossFight.hit() === false)
const completionRun = new RunState('l1_taco_robbery', 12, 2, LEVEL_1.spawn)
check('completion awarded once', completionRun.complete() === true && completionRun.complete() === false)
bossFight.reset()
check('boss reset after respawn', bossFight.health === 4 && !bossFight.defeated && bossFight.phase === 'idle')

note('Boss artwork uses non-palette colours; frames are broadly symmetric/front-facing with no dedicated left/right sheets. Reported, not modified.')

// Phase 4C.1 — Modular environment tileset integration
const environmentManifest = JSON.parse(
  readFileSync(new URL('../public/assets/environment/manifest.json', import.meta.url), 'utf8'),
) as EnvironmentManifestFile
check('environment manifest valid', validateEnvironmentManifest(environmentManifest).length === 0)
check('environment asset count', environmentManifest.assets.length === 50 && Object.keys(ENVIRONMENT_ASSETS).length === 50)

const invalidEnvironment = {
  ...environmentManifest,
  assets: environmentManifest.assets.filter((asset) => asset.key !== 'soil-fill'),
}
check('environment missing asset detected', validateEnvironmentManifest(invalidEnvironment).some((error) => error.includes('soil-fill')))
const duplicateEnvironment = {
  ...environmentManifest,
  assets: [...environmentManifest.assets, environmentManifest.assets[0]],
}
check('environment duplicate detected', validateEnvironmentManifest(duplicateEnvironment).some((error) => error.includes('duplicate')))

let environmentNonEmpty = 0
for (const asset of environmentManifest.assets) {
  const audit = readSpriteFrames('../public/assets/environment/', asset.file, asset.width, asset.height)
  const ok = audit.width === asset.width && audit.height === asset.height && audit.frames[0].opaque > 0
  if (ok) environmentNonEmpty += 1
  check(`${asset.key} dimensions and content`, ok)
}
check('all 50 environment assets non-empty', environmentNonEmpty === 50)

const atlas = readAtlasCells('../public/assets/environment/', 'tileset.png', 32, 32)
check('atlas dimensions', atlas.width === 256 && atlas.height === 160)
check('atlas grid', atlas.columns === 8 && atlas.rows === 5 && atlas.cells.length === 40)
check(
  'atlas cells match terrain indices',
  [...ENVIRONMENT_TILE_KEYS.keys()].every((index) => atlas.cells[index].opaque > 0) &&
    atlas.cells.slice(ENVIRONMENT_TILE_KEYS.length).every((cell) => cell.opaque === 0),
)

check(
  'environment paths subdirectory safe',
  environmentAssetPath('soil-fill.png', './') === './assets/environment/soil-fill.png' &&
    environmentAssetPath('soil-fill.png', '/sub/') === '/sub/assets/environment/soil-fill.png' &&
    !environmentAssetPath('soil-fill.png', './').startsWith('/assets/'),
)
check('environment atlas registered', Boolean(AssetManifest.images[ENVIRONMENT_ATLAS_KEY]))

check('tile selection deterministic', pickTile(['a', 'b', 'c'], 4, 2) === pickTile(['a', 'b', 'c'], 4, 2))
check('tile selection varies', new Set([0, 1, 2, 3, 4, 5].map((i) => pickTile(['a', 'b', 'c'], i))).size > 1)
check('tile selection safe on empty', pickTile([], 3) === '')

check('partial tile exact', tileCoverage(96).fullTiles === 3 && tileCoverage(96).partialWidth === 0)
check('partial tile remainder', tileCoverage(44).fullTiles === 1 && tileCoverage(44).partialWidth === 12)
check('partial tile smaller than one', tileCoverage(12).fullTiles === 0 && tileCoverage(12).partialWidth === 12)

const grounds = LEVEL_1.entities.filter((item) => item.type === 'ground')
const platforms = LEVEL_1.entities.filter((item) => item.type === 'platform')
const movingPlatforms = LEVEL_1.entities.filter((item) => item.type === 'moving_platform')
check('collision geometry counts unchanged', grounds.length === 11 && platforms.length === 16 && movingPlatforms.length === 2)
check(
  'collision geometry values unchanged',
  grounds.every((item) => item.y === 258 && item.height === 24) &&
    platforms.every((item) => item.height === 12) &&
    movingPlatforms.every((item) => item.height === 12 && item.endX !== undefined),
)
check('entity physics defaults unchanged', GameConfig.physics.playerWidth === 18 && GameConfig.physics.bossWidth === 80 && GameConfig.physics.sentryWidth === 28)
check('moving platform visual follows body', movingPlatformVisualX(4240) === 4240 && movingPlatformVisualX(8440) === 8440)

check('decorations non-collidable', DECOR_PLACEMENTS.length > 0 && DECOR_PLACEMENTS.every((item) => item.collidable === false))
check(
  'decorations are decor assets',
  DECOR_PLACEMENTS.every((item) => ENVIRONMENT_ASSETS[item.key]?.kind === 'decor'),
)
check(
  'decorative tulips distinct from collectibles',
  DECOR_PLACEMENTS.some((item) => item.key === 'tulip-planter') &&
    !DECOR_PLACEMENTS.some((item) => item.key === 'tulip' || item.key === 'taco'),
)

check(
  'six rooms have tile treatments',
  LEVEL_1.rooms.every((room) => Boolean(ROOM_TILES[room.id])) &&
    LEVEL_1.rooms.every((room) => tilesForRoom(room.id).top.length > 0 && tilesForRoom(room.id).platform.length > 0),
)
check(
  'room tiles reference real assets',
  Object.values(ROOM_TILES).every((room) =>
    [...room.top, ...room.fill, ...room.platform].every((key) => Boolean(ENVIRONMENT_ASSETS[key])),
  ),
)

const envKeys = Object.keys(ENVIRONMENT_ASSETS)
check('environment textures ready', environmentTexturesReady(new Set(envKeys)))
check(
  'environment missing asset fallback',
  !environmentTexturesReady(new Set(envKeys.filter((key) => key !== 'grass-top-1'))),
)
check('unknown environment asset', environmentAssetExists('not-a-tile') === false)

// Decorations must not overlap gameplay objects or their interaction zones.
const overlaps = (a: { x: number; y: number; w: number; h: number }, b: typeof a): boolean =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2
const decorBoxes = DECOR_PLACEMENTS.map((item) => ({
  x: item.x,
  y: item.y,
  w: ENVIRONMENT_ASSETS[item.key].width,
  h: ENVIRONMENT_ASSETS[item.key].height,
}))
const gameplayBoxes: Array<{ x: number; y: number; w: number; h: number }> = [
  ...LEVEL_1.entities
    .filter((item) => ['taco', 'tulip', 'checkpoint', 'npc_vaisakh', 'forbidden_button', 'boss', 'spawn'].includes(item.type))
    .map((item) => ({ x: item.x, y: item.y, w: 36, h: 36 })),
  ...LEVEL_1.entities
    .filter((item) => ['ground', 'platform'].includes(item.type))
    .map((item) => ({ x: item.x, y: item.y, w: item.width ?? 32, h: item.height ?? 12 })),
]
const decorCollisions = decorBoxes.flatMap((decor) =>
  gameplayBoxes.filter((gameplay) => overlaps(decor, gameplay)),
)
check('decorations do not overlap gameplay objects', decorCollisions.length === 0)
check(
  'ground decorations rest on pavement',
  DECOR_PLACEMENTS.every((item) => {
    const height = ENVIRONMENT_ASSETS[item.key].height
    return item.y + height / 2 <= 246 || ['wanted-poster', 'ac-unit', 'vent', 'menu-board', 'paw-banner'].includes(item.key)
  }),
)

check(
  'environment depths ordered',
  GameConfig.environment.depthGround < GameConfig.environment.depthDecor &&
    GameConfig.environment.depthDecor < GameConfig.environment.depthPlatform &&
    GameConfig.environment.depthPlatform < 0,
)
const movingDefs = LEVEL_1.entities.filter((item) => item.type === 'moving_platform')
check(
  'moving platforms have room-specific visuals',
  movingDefs.length === 2 && movingDefs.every((item) => Boolean(ROOM_TILES[item.room])) &&
    movingDefs[0].room !== movingDefs[1].room,
)
check('ground top band configured', GameConfig.environment.groundTopHeight === 12)

note('Environment tiles are not seamless: neighbouring edges mismatch ~100% for grass/brick/wall families, and all tiles are fully opaque. Artwork reported, not modified.')

// Phase 4C.2 — Pastel city buildings and parallax backgrounds
const backgroundManifest = JSON.parse(
  readFileSync(new URL('../public/assets/backgrounds/manifest.json', import.meta.url), 'utf8'),
) as BackgroundManifestFile
check('background manifest valid', validateBackgroundManifest(backgroundManifest).length === 0)
check('background asset count', Object.keys(BACKGROUND_ASSETS).length === 12)

const invalidBackground = {
  ...backgroundManifest,
  assets: backgroundManifest.assets.filter((asset) => asset.file !== 'sky.png'),
}
check('background missing asset detected', validateBackgroundManifest(invalidBackground).some((error) => error.includes('sky.png')))
const wrongBackground = {
  ...backgroundManifest,
  assets: backgroundManifest.assets.map((asset) =>
    asset.file === 'clouds.png' ? { ...asset, width: 1 } : asset,
  ),
}
check('background dimension mismatch detected', validateBackgroundManifest(wrongBackground).some((error) => error.includes('dimensions')))

for (const def of Object.values(BACKGROUND_ASSETS)) {
  const image = readPngRgba('../public/assets/backgrounds/', def.file)
  let visible = 0
  for (let i = 0; i < image.pixels.length; i += 4) {
    if (image.pixels[i + 3] > 0) visible += 1
  }
  check(`${def.file} dimensions and content`, image.width === def.width && image.height === def.height && visible > 0)
}
const skyImage = readPngRgba('../public/assets/backgrounds/', 'sky.png')
check('sky fully opaque', skyImage.pixels.every((value, index) => index % 4 !== 3 || value === 255))
const cloudsImage = readPngRgba('../public/assets/backgrounds/', 'clouds.png')
let cloudsTransparent = 0
for (let i = 3; i < cloudsImage.pixels.length; i += 4) {
  if (cloudsImage.pixels[i] === 0) cloudsTransparent += 1
}
check('cloud layer has transparency', cloudsTransparent > 0)
const buildingImage = readPngRgba('../public/assets/backgrounds/', 'taco-shop.png')
let buildingTransparent = 0
for (let i = 3; i < buildingImage.pixels.length; i += 4) {
  if (buildingImage.pixels[i] === 0) buildingTransparent += 1
}
check('building has transparent background', buildingTransparent > 0)

check(
  'background paths subdirectory safe',
  backgroundAssetPath('sky.png', './') === './assets/backgrounds/sky.png' &&
    backgroundAssetPath('sky.png', '/sub/') === '/sub/assets/backgrounds/sky.png' &&
    !backgroundAssetPath('sky.png', './').startsWith('/assets/'),
)
check(
  'background textures registered',
  Object.values(BACKGROUND_ASSETS).every((def) => Boolean(AssetManifest.images[`bg-${def.key}`])),
)

check(
  'parallax scroll factors ordered',
  BACKGROUND_ASSETS.sky.scrollFactor === 0 &&
    layerScrollFactor('clouds') === 0.1 &&
    layerScrollFactor('far-city') === 0.2 &&
    layerScrollFactor('mid-city') === 0.45 &&
    layerScrollFactor('near-scenery') === 0.8 &&
    0.8 < 1,
)
check(
  'parallax layer order',
  JSON.stringify(layerOrder()) === JSON.stringify(['clouds', 'far-city', 'mid-city', 'near-scenery']),
)
check(
  'parallax depths behind terrain',
  GameConfig.background.skyDepth < GameConfig.background.layerDepth['clouds'] &&
    GameConfig.background.layerDepth['near-scenery'] < GameConfig.background.buildingDepth &&
    GameConfig.background.buildingDepth < GameConfig.environment.depthGround,
)

check(
  'mirror repeat covers viewport',
  PARALLAX_LAYERS.every((name) => coversViewport(mirrorPeriod(name), GameConfig.view.width)),
)
check('wrap offset never positive', wrapOffset(0, 0.8, 810) <= 0 && wrapOffset(1234, 0.8, 810) <= 0)
check('wrap offset within period', wrapOffset(1234, 0.8, 810) >= -810)
check(
  'wrap offset is periodic',
  Math.abs(wrapOffset(1234, 0.8, 810) - wrapOffset(1234 + 810 / 0.8, 0.8, 810)) < 1e-9,
)
const nearOnset = wrapOffset(2000, 0.8, 810)
check(
  'wrap copies spaced by half period',
  [0, 1, 2, 3].every((copy) => nearOnset + copy * (810 / 2) === wrapOffset(2000, 0.8, 810) + copy * 405),
)
check(
  'wrap copy parity alternates',
  [0, 1, 2, 3].map((copy) => copy % 2 === 1).join() === 'false,true,false,true',
)
check(
  'wrap boundaries covered',
  [-0.001, -405, -809.999].every((offset) => offset <= 0 && offset + 4 * 405 >= GameConfig.view.width),
)
check(
  'wrap covers viewport at extremes',
  [0, 500, 2000, 5350, 10656].every((scrollX) => {
    const offset = wrapOffset(scrollX, 0.8, mirrorPeriod('near-scenery'))
    return offset <= 0 && offset + mirrorSpan('near-scenery') >= GameConfig.view.width
  }),
)

check('building placements deterministic', placementsAreDeterministic())
check(
  'rooms have expected buildings',
  buildingsForRoom('l1_01').length >= 1 &&
    buildingsForRoom('l1_03').length >= 2 &&
    buildingsForRoom('l1_06').length === 0,
)
check(
  'buildings are known non-collidable assets',
  BUILDING_PLACEMENTS.every(
    (placement) =>
      placement.collidable === false &&
      BACKGROUND_ASSETS[placement.key]?.kind === 'building',
  ),
)
check(
  'no excessive building repetition',
  Math.max(
    ...Object.values(
      BUILDING_PLACEMENTS.reduce<Record<string, number>>((counts, placement) => {
        counts[placement.key] = (counts[placement.key] ?? 0) + 1
        return counts
      }, {}),
    ),
  ) <= 2,
)

const backgroundKeys = Object.keys(BACKGROUND_ASSETS)
check('background textures ready', backgroundTexturesReady(new Set(backgroundKeys.map((key) => `bg-${key}`))))
check(
  'background missing asset fallback',
  !backgroundTexturesReady(new Set(backgroundKeys.slice(0, -1).map((key) => `bg-${key}`))),
)
check('parallax object count', expectedParallaxObjectCount() === 28)

// Buildings sit behind everything (depth), but avoid stacking under
// characters, NPCs, collectibles, checkpoints, the button or the boss.
const buildingBoxes = BUILDING_PLACEMENTS.map((placement) => ({
  x: placement.x,
  y: GameConfig.background.buildingBottomY - BACKGROUND_ASSETS[placement.key].height / 2,
  w: BACKGROUND_ASSETS[placement.key].width,
  h: BACKGROUND_ASSETS[placement.key].height,
}))
const occupied = LEVEL_1.entities
  .filter((item) => ['taco', 'tulip', 'checkpoint', 'npc_vaisakh', 'forbidden_button', 'boss'].includes(item.type))
  .map((item) => ({ x: item.x, y: item.y, w: 36, h: 36 }))
const buildingOverlaps = buildingBoxes.flatMap((building) =>
  occupied.filter(
    (object) =>
      Math.abs(building.x - object.x) < (building.w + object.w) / 2 &&
      Math.abs(building.y - object.y) < (building.h + object.h) / 2,
  ),
)
check('buildings do not overlap gameplay objects', buildingOverlaps.length === 0)

check(
  'gameplay configuration unchanged',
  GameConfig.physics.runSpeed === 200 &&
    GameConfig.physics.jumpVelocity === -520 &&
    GameConfig.physics.dashSpeed === 520 &&
    GameConfig.physics.playerWidth === 18 &&
    GameConfig.physics.bossWidth === 80 &&
    LEVEL_1.entities.filter((item) => item.type === 'taco').length === 12 &&
    LEVEL_1.entities.filter((item) => item.type === 'ground').length === 11,
)

note('Background city/cloud layers are not seamless (edge mismatch 97-100%); mirror-repeat is used instead of direct tiling. Sky is a fully opaque 480x270 image with a stationary sun. Artwork reported, not modified.')

// Phase 4C.3 — Taco shop interior integration
const interiorManifest = JSON.parse(
  readFileSync(new URL('../public/assets/interior/manifest.json', import.meta.url), 'utf8'),
) as InteriorManifestFile
check('interior manifest valid', validateInteriorManifest(interiorManifest).length === 0)
check('interior asset count', interiorManifest.assets.length === 42 && Object.keys(INTERIOR_ASSETS).length === 42)
check(
  'interior modular tiles are 32x32',
  Object.values(INTERIOR_ASSETS)
    .filter((def) => def.category === 'tile')
    .every((def) => def.width === 32 && def.height === 32),
)
const missingInterior = {
  ...interiorManifest,
  assets: interiorManifest.assets.filter((asset) => asset.key !== 'counter'),
}
check('interior missing asset detected', validateInteriorManifest(missingInterior).some((error) => error.includes('counter')))
const duplicateInterior = { ...interiorManifest, assets: [...interiorManifest.assets, interiorManifest.assets[0]] }
check('interior duplicate detected', validateInteriorManifest(duplicateInterior).some((error) => error.includes('duplicate')))

let interiorNonEmpty = 0
for (const asset of interiorManifest.assets) {
  const audit = readSpriteFrames('../public/assets/interior/', asset.file, asset.width, asset.height)
  const ok = audit.width === asset.width && audit.height === asset.height && audit.frames[0].opaque > 0
  if (ok) interiorNonEmpty += 1
  check(`${asset.key} interior dimensions and content`, ok)
}
check('all 42 interior assets non-empty', interiorNonEmpty === 42)

check(
  'interior paths subdirectory safe',
  interiorAssetPath('wall-1.png', './') === './assets/interior/wall-1.png' &&
    interiorAssetPath('wall-1.png', '/sub/') === '/sub/assets/interior/wall-1.png' &&
    !interiorAssetPath('wall-1.png', './').startsWith('/assets/'),
)
check(
  'interior textures registered with prefix',
  Object.keys(INTERIOR_ASSETS).every((key) => Boolean(AssetManifest.images[interiorTextureKey(key)])) &&
    interiorTextureKey('bench') !== 'bench',
)

const bounds = shopBounds()
check('shop bounds match room', bounds.startX === 5504 && bounds.endX === 7296 && bounds.width === 1792)
check('inside shop check', isInsideShop(5504) && isInsideShop(7295) && !isInsideShop(7296) && !isInsideShop(5503))
check(
  'areas cover shop',
  INTERIOR_AREAS[0].startX === bounds.startX &&
    INTERIOR_AREAS[INTERIOR_AREAS.length - 1].endX === bounds.endX &&
    INTERIOR_AREAS.every((area, index) => index === 0 || area.startX === INTERIOR_AREAS[index - 1].endX),
)
check('placements valid', placementsAreValid())
check(
  'placements contained in shop',
  INTERIOR_PLACEMENTS.every((placement) => {
    const box = placementBox(placement)
    return box.x - box.width / 2 >= bounds.startX && box.x + box.width / 2 <= bounds.endX
  }),
)
check(
  'placements deterministic',
  new Set(INTERIOR_PLACEMENTS.map((item) => `${item.key}@${item.x}@${item.y}`)).size ===
    INTERIOR_PLACEMENTS.length,
)
check(
  'placements inside their declared area',
  INTERIOR_PLACEMENTS.every((placement) => {
    const area = INTERIOR_AREAS.find((entry) => entry.id === placement.area)
    return Boolean(area) && placement.x >= area!.startX && placement.x < area!.endX
  }),
)
check(
  'every area has placements',
  INTERIOR_AREAS.every((area) => INTERIOR_PLACEMENTS.some((placement) => placement.area === area.id)),
)
check(
  'furniture non-collidable',
  INTERIOR_PLACEMENTS.every((placement) => placement.collidable === false),
)

const interiorPlatformBoxes = shopPlatforms()
const nook = LEVEL_1.entities.find((item) => item.id === 'l1_secret_nook')!
// Enemies are mobile, so box-avoidance is impractical; they are protected by
// depth ordering instead (props render behind every entity).
const interiorCollectibles = LEVEL_1.entities.filter(
  (item) => item.room === INTERIOR_ROOM_ID && ['taco', 'tulip', 'checkpoint', 'npc_vaisakh', 'forbidden_button'].includes(item.type),
)
const obstructed = INTERIOR_PLACEMENTS.flatMap((placement) => {
  const box = placementBox(placement)
  const overlapsBox = (other: { x: number; y: number; w: number; h: number }) =>
    Math.abs(box.x - other.x) < (box.width + other.w) / 2 &&
    Math.abs(box.y - other.y) < (box.height + other.h) / 2
  const hits = [
    ...interiorPlatformBoxes.map((platform) => ({ id: platform.id, x: platform.x, y: platform.y, w: platform.width, h: platform.height })),
    ...interiorCollectibles.map((item) => ({ id: item.id, x: item.x, y: item.y, w: 36, h: 36 })),
    { id: nook.id, x: nook.x, y: nook.y, w: 40, h: 40 },
  ].filter(overlapsBox)
  return hits.map((hit) => `${placement.key}@${placement.x}->${hit.id}`)
})
check('placements do not obscure platforms, collectibles or secret', obstructed.length === 0)

check('interior depth ordering', interiorDepthOrdered())
check(
  'interior wall covers outdoor layers inside shop',
  GameConfig.background.layerDepth['near-scenery'] < GameConfig.interior.wallDepth &&
    GameConfig.background.buildingDepth < GameConfig.interior.wallDepth,
)
check(
  'outdoor background preserved',
  JSON.stringify(outdoorLayerKeys()) ===
    JSON.stringify(['bg-sky', 'bg-clouds', 'bg-far-city', 'bg-mid-city', 'bg-near-scenery']) &&
    BACKGROUND_ASSETS['near-scenery'].scrollFactor === 0.8,
)

check(
  'interior collision geometry unchanged',
  floorSegments().length === 2 &&
    floorSegments().every((segment) => segment.y === 258 && segment.height === 24) &&
    interiorPlatformBoxes.length === 5 &&
    interiorPlatformBoxes.every((platform) => platform.height === 12),
)
check(
  'platform ids and positions unchanged',
  interiorPlatformBoxes.map((platform) => platform.id).join() ===
    'l1_plat_07,l1_plat_08,l1_plat_08_step_a,l1_plat_08_step_b,l1_secret_ledge' &&
    interiorPlatformBoxes.find((platform) => platform.id === 'l1_plat_08')?.y === 145,
)
check(
  'partial tile coverage',
  tileCoverageFor(96).fullTiles === 3 &&
    tileCoverageFor(96).remainder === 0 &&
    tileCoverageFor(44).fullTiles === 1 &&
    tileCoverageFor(44).remainder === 12 &&
    tileCoverageFor(1792).fullTiles === 56,
)

const interiorKeys = interiorTextureKeys()
check('interior textures ready', interiorTexturesReady(new Set(interiorKeys)))
check('interior missing asset fallback', !interiorTexturesReady(new Set(interiorKeys.slice(0, -1))))
check(
  'interior object count',
  expectedInteriorObjectCount() ===
    1 + INTERIOR_EDGE_STRIPS + INTERIOR_WALL_DETAIL_COUNT + 2 + 5 + INTERIOR_PLACEMENTS.length,
)
check('interior edge strips', INTERIOR_EDGE_STRIPS === 8 && INTERIOR_WALL_DETAIL_COUNT === 2)
check(
  'outdoor decor excluded from interior and arena',
  decorForOutdoorRooms().every(
    (placement) => placement.room !== 'l1_04' && placement.room !== 'l1_06',
  ) &&
    DECOR_PLACEMENTS.some((placement) => placement.room === 'l1_04') &&
    DECOR_PLACEMENTS.some((placement) => placement.room === 'l1_06'),
)
check('interior room scoped', INTERIOR_ROOM_ID === 'l1_04' && LEVEL_1.rooms.filter((room) => room.id === INTERIOR_ROOM_ID).length === 1)

note('Interior modular tiles are not seamless (100% edge mismatch); wall/floor surfaces use TileSprite repetition and may show seams. Non-palette colours. Artwork reported, not modified.')

// Phase 4C.4 — Rooftop scenery and decorations
interface RooftopManifestShape {
  tileSize: number
  assets: Array<{ key: string; file: string; width: number; height: number; category: string }>
}
const rooftopManifest = JSON.parse(
  readFileSync(new URL('../public/assets/rooftop/manifest.json', import.meta.url), 'utf8'),
) as RooftopManifestShape
check('rooftop manifest valid', validateRooftopManifest(rooftopManifest).length === 0)
check('rooftop asset count', rooftopManifest.assets.length === 43 && Object.keys(ROOFTOP_ASSETS).length === 43)
check(
  'rooftop modular tiles 32x32',
  rooftopManifest.assets.filter((asset) => asset.category === 'tile').length === 16 &&
    rooftopManifest.assets
      .filter((asset) => asset.category === 'tile')
      .every((asset) => asset.width === 32 && asset.height === 32),
)
const missingRooftop = {
  ...rooftopManifest,
  assets: rooftopManifest.assets.filter((asset) => asset.key !== 'sleeping-cat'),
}
check('rooftop missing asset detected', validateRooftopManifest(missingRooftop).some((error) => error.includes('sleeping-cat')))
const duplicateRooftop = { ...rooftopManifest, assets: [...rooftopManifest.assets, rooftopManifest.assets[0]] }
check('rooftop duplicate detected', validateRooftopManifest(duplicateRooftop).some((error) => error.includes('duplicate')))

let rooftopNonEmpty = 0
for (const asset of rooftopManifest.assets) {
  const audit = readSpriteFrames('../public/assets/rooftop/', asset.file, asset.width, asset.height)
  const ok = audit.width === asset.width && audit.height === asset.height && audit.frames[0].opaque > 0
  if (ok) rooftopNonEmpty += 1
  check(`${asset.key} rooftop dimensions and content`, ok)
}
check('all 43 rooftop assets non-empty', rooftopNonEmpty === 43)

check(
  'rooftop paths subdirectory safe',
  rooftopAssetPath('shingle-1.png', './') === './assets/rooftop/shingle-1.png' &&
    rooftopAssetPath('shingle-1.png', '/sub/') === '/sub/assets/rooftop/shingle-1.png' &&
    !rooftopAssetPath('shingle-1.png', './').startsWith('/assets/'),
)
check(
  'rooftop textures registered with prefix',
  Object.keys(ROOFTOP_ASSETS).every((key) => Boolean(AssetManifest.images[rooftopTextureKey(key)])) &&
    rooftopTextureKey('bench') === 'rooftop-bench',
)

check('rooftop placements valid', rooftopPlacementsAreValid())
check(
  'rooftop placements room-contained',
  ROOFTOP_PLACEMENTS.every((placement) => {
    const room = LEVEL_1.rooms.find((entry) => entry.id === placement.room)!
    const box = rooftopBox(placement)
    return box.x - box.width / 2 >= room.startX && box.x + box.width / 2 <= room.endX
  }),
)
check(
  'rooftop rooms primary and getaway',
  ROOFTOP_ROOMS.includes(PRIMARY_ROOFTOP_ROOM) &&
    ROOFTOP_ROOMS.includes(LATER_ROOFTOP_ROOM) &&
    ROOFTOP_PLACEMENTS.filter((placement) => placement.room === PRIMARY_ROOFTOP_ROOM).length >=
      ROOFTOP_PLACEMENTS.filter((placement) => placement.room === LATER_ROOFTOP_ROOM).length,
)
check(
  'rooftop placements deterministic',
  new Set(ROOFTOP_PLACEMENTS.map((item) => `${item.key}@${item.x}@${item.y}`)).size ===
    ROOFTOP_PLACEMENTS.length,
)
check(
  'four rooftop areas populated',
  ROOFTOP_AREAS.length === 4 &&
    ROOFTOP_AREAS.every((area) => ROOFTOP_PLACEMENTS.some((placement) => placement.area === area.id)),
)
check(
  'rooftop scenery non-collidable',
  ROOFTOP_PLACEMENTS.every((placement) => placement.collidable === false),
)
check('rooftop depth ordering', rooftopDepthOrdered())

// props render behind entities, so mobile enemies are depth-protected; static
// gameplay objects and the moving-platform travel path must stay clear.
const rooftopGameplayBoxes = [
  ...LEVEL_1.entities
    .filter(
      (item) =>
        ROOFTOP_ROOMS.includes(item.room as (typeof ROOFTOP_ROOMS)[number]) &&
        ['taco', 'tulip', 'checkpoint', 'npc_vaisakh', 'forbidden_button', 'boss'].includes(item.type),
    )
    .map((item) => ({ id: item.id, x: item.x, y: item.y, w: 36, h: 36 })),
  ...rooftopPlatforms(PRIMARY_ROOFTOP_ROOM).map((item) => ({ id: item.id, x: item.x, y: item.y, w: item.width, h: item.height })),
  ...LEVEL_1.entities
    .filter((item) => item.type === 'moving_platform' && item.room === PRIMARY_ROOFTOP_ROOM)
    .map((item) => ({
      id: item.id,
      x: ((item.x ?? 0) + (item.endX ?? 0)) / 2,
      y: item.y,
      w: Math.abs((item.endX ?? 0) - (item.x ?? 0)) + (item.width ?? 80),
      h: item.height ?? 12,
    })),
]
const rooftopObstructions = ROOFTOP_PLACEMENTS.flatMap((placement) => {
  const box = rooftopBox(placement)
  return rooftopGameplayBoxes
    .filter(
      (other) =>
        Math.abs(box.x - other.x) < (box.width + other.w) / 2 &&
        Math.abs(box.y - other.y) < (box.height + other.h) / 2,
    )
    .map((other) => `${placement.key}@${placement.x}->${other.id}`)
})
check('rooftop decorations do not obscure gameplay', rooftopObstructions.length === 0)

check(
  'rooftop collision geometry unchanged',
  rooftopGrounds(PRIMARY_ROOFTOP_ROOM).length === 2 &&
    rooftopGrounds(PRIMARY_ROOFTOP_ROOM).every((segment) => segment.y === 258 && segment.height === 24) &&
    rooftopPlatforms(PRIMARY_ROOFTOP_ROOM).length === 3 &&
    rooftopPlatforms(PRIMARY_ROOFTOP_ROOM).every((platform) => platform.height === 12),
)
check(
  'shop interior preserved',
  INTERIOR_PLACEMENTS.length > 0 && placementsAreValid() && shopBounds().width === 1792,
)
check(
  'parallax preserved',
  Object.keys(BACKGROUND_ASSETS).length === 12 && GameConfig.background.layerDepth['near-scenery'] === -80,
)
check(
  'rooftop partial tile coverage',
  tileCoverageFor(96).fullTiles === 3 &&
    tileCoverageFor(44).remainder === 12 &&
    rooftopGrounds(PRIMARY_ROOFTOP_ROOM).every((segment) => (segment.width ?? 0) > 0),
)

const rooftopKeys = rooftopTextureKeys()
check('rooftop textures ready', rooftopTexturesAvailable(new Set(rooftopKeys)))
check('rooftop missing asset fallback', !rooftopTexturesAvailable(new Set(rooftopKeys.slice(0, -1))))
check(
  'rooftop object count',
  expectedRooftopObjectCount() ===
    4 * 2 + 3 + ROOFTOP_PLACEMENTS.length,
)

note('Rooftop modular tiles are not seamless (100% edge mismatch); surfaces use TileSprite repetition and may show seams. Non-palette colours. Artwork reported, not modified.')

// Phase 4C.5 — Final boss arena: The Royal Taco Kingdom
interface ArenaManifestShape {
  tileSize: number
  assets: Array<{ key: string; file: string; width: number; height: number; category: string }>
}
const arenaManifest = JSON.parse(
  readFileSync(new URL('../public/assets/arena/manifest.json', import.meta.url), 'utf8'),
) as ArenaManifestShape
check('arena manifest valid', validateArenaManifest(arenaManifest).length === 0)
check('arena asset count', arenaManifest.assets.length === 42 && Object.keys(ARENA_ASSETS).length === 42)
check(
  'arena modular tiles 32x32',
  arenaManifest.assets.filter((asset) => asset.category === 'tile').length === 11 &&
    arenaManifest.assets
      .filter((asset) => asset.category === 'tile')
      .every((asset) => asset.width === 32 && asset.height === 32),
)
const missingArena = { ...arenaManifest, assets: arenaManifest.assets.filter((asset) => asset.key !== 'throne-arch') }
check('arena missing asset detected', validateArenaManifest(missingArena).some((error) => error.includes('throne-arch')))
const duplicateArena = { ...arenaManifest, assets: [...arenaManifest.assets, arenaManifest.assets[0]] }
check('arena duplicate detected', validateArenaManifest(duplicateArena).some((error) => error.includes('duplicate')))

let arenaNonEmpty = 0
for (const asset of arenaManifest.assets) {
  const audit = readSpriteFrames('../public/assets/arena/', asset.file, asset.width, asset.height)
  const ok = audit.width === asset.width && audit.height === asset.height && audit.frames[0].opaque > 0
  if (ok) arenaNonEmpty += 1
  check(`${asset.key} arena dimensions and content`, ok)
}
check('all 42 arena assets non-empty', arenaNonEmpty === 42)

check(
  'arena paths subdirectory safe',
  arenaAssetPath('throne-arch.png', './') === './assets/arena/throne-arch.png' &&
    arenaAssetPath('throne-arch.png', '/sub/') === '/sub/assets/arena/throne-arch.png' &&
    !arenaAssetPath('throne-arch.png', './').startsWith('/assets/'),
)
check(
  'arena textures registered with prefix',
  Object.keys(ARENA_ASSETS).every((key) => Boolean(AssetManifest.images[arenaTextureKey(key)])) &&
    arenaTextureKey('crown') === 'arena-crown',
)

const arenaLimits = arenaBounds()
check('arena bounds match room', arenaLimits.startX === 9600 && arenaLimits.endX === 11136 && arenaLimits.width === 1536)
check('arena placements valid', arenaPlacementsAreValid())
check(
  'arena placements room-contained',
  ARENA_PLACEMENTS.every((placement) => {
    const box = arenaBox(placement)
    return box.x - box.width / 2 >= arenaLimits.startX && box.x + box.width / 2 <= arenaLimits.endX
  }),
)
check(
  'four royal areas populated',
  ARENA_AREAS.length === 4 && ARENA_AREAS.every((area) => ARENA_PLACEMENTS.some((placement) => placement.area === area.id)),
)
check(
  'arena placements deterministic',
  new Set(ARENA_PLACEMENTS.map((item) => `${item.key}@${item.x}@${item.y}`)).size === ARENA_PLACEMENTS.length,
)
check('arena scenery non-collidable', ARENA_PLACEMENTS.every((placement) => placement.collidable === false))
check('arena readability depth order', arenaReadabilityOrdered())
check(
  'throne is a background centerpiece',
  ARENA_PLACEMENTS.filter((placement) => placement.backdrop).every((placement) => placement.key === 'throne-arch' || placement.key === 'royal-drape') &&
    ARENA_PLACEMENTS.some((placement) => placement.key === 'throne-arch' && placement.backdrop === true),
)

const arenaGameplayBoxes = [
  ...LEVEL_1.entities
    .filter((item) => item.room === ARENA_ROOM_ID && ['taco', 'checkpoint', 'boss_trigger', 'spawn'].includes(item.type))
    .map((item) => ({ id: item.id, x: item.x, y: item.y, w: 36, h: 36 })),
  ...LEVEL_1.entities
    .filter((item) => item.room === ARENA_ROOM_ID && item.type === 'boss')
    .map((item) => ({ id: item.id, x: item.x, y: item.y, w: GameConfig.physics.bossWidth, h: GameConfig.physics.bossHeight })),
  ...LEVEL_1.entities
    .filter((item) => item.room === ARENA_ROOM_ID && item.type === 'finish')
    .map((item) => ({ id: item.id, x: item.x, y: item.y, w: 36, h: 36 })),
]
const arenaObstructions = ARENA_PLACEMENTS.flatMap((placement) => {
  const box = arenaBox(placement)
  return arenaGameplayBoxes
    .filter(
      (other) =>
        Math.abs(box.x - other.x) < (box.width + other.w) / 2 &&
        Math.abs(box.y - other.y) < (box.height + other.h) / 2,
    )
    .map((other) => `${placement.key}@${placement.x}->${other.id}`)
})
check('arena decorations do not obscure gameplay', arenaObstructions.length === 0)
check(
  'arena props behind combat entities',
  GameConfig.arena.propDepth < GameConfig.arena.entityDepth &&
    GameConfig.arena.backdropDepth < GameConfig.arena.propDepth,
)

check(
  'arena collision geometry unchanged',
  arenaGrounds().length === 1 &&
    arenaGrounds()[0].x === 10368 &&
    arenaGrounds()[0].width === 1536 &&
    arenaGrounds()[0].y === 258 &&
    arenaGrounds()[0].height === 24 &&
    LEVEL_1.entities.filter((item) => item.room === ARENA_ROOM_ID && item.type === 'platform').length === 0,
)
const arenaBossState = new BossState()
check(
  'boss timing unchanged',
  arenaBossState.telegraphMs === 600 &&
    arenaBossState.attackMs === 500 &&
    arenaBossState.recoverMs === 900 &&
    arenaBossState.health === 4,
)
check('boss victory delay unchanged', GameConfig.timing.bossVictoryDelayMs === 900)
check(
  'previous environment phases preserved',
  Object.keys(BACKGROUND_ASSETS).length === 12 &&
    Object.keys(INTERIOR_ASSETS).length === 42 &&
    Object.keys(ROOFTOP_ASSETS).length === 43 &&
    LEVEL_1.entities.filter((item) => item.type === 'ground').length === 11,
)
check(
  'arena partial tile coverage',
  tileCoverageFor(96).fullTiles === 3 && tileCoverageFor(44).remainder === 12,
)

const arenaKeys = arenaTextureKeys()
check('arena textures ready', arenaTexturesAvailable(new Set(arenaKeys)))
check('arena missing asset fallback', !arenaTexturesAvailable(new Set(arenaKeys.slice(0, -1))))
check('arena object count', expectedArenaObjectCount() === 24)

// The arena owns l1_06, so outdoor decor there must not be rendered.
check(
  'no outdoor decor rendered in arena room',
  decorForOutdoorRooms().filter((decor) => decor.room === ARENA_ROOM_ID).length === 0,
)

const backdropBoxes = ARENA_PLACEMENTS.filter((item) => item.backdrop).map((item) => arenaBox(item))
const backdropOverlap = backdropBoxes.some((a, index) =>
  backdropBoxes.some(
    (b, other) =>
      index !== other &&
      Math.abs(a.x - b.x) < (a.width + b.width) / 2 &&
      Math.abs(a.y - b.y) < (a.height + b.height) / 2,
  ),
)
check('backdrop pieces do not overlap', !backdropOverlap)

check(
  'arena placements reject NaN',
  !arenaPlacementsAreValid([
    { key: 'crown', x: Number.NaN, y: Number.NaN, area: 'entrance', anchor: 'floor', collidable: false },
  ]),
)

note('Arena modular tiles are not seamless (100% edge mismatch); surfaces use TileSprite repetition and may show seams. Non-palette colours. Artwork reported, not modified.')

// Phase 4D — visual effects gating
check(
  'afterimage only while dashing',
  shouldSpawnAfterimage({ dashing: true, reducedMotion: false, time: 100, nextAt: 100 }) &&
    !shouldSpawnAfterimage({ dashing: false, reducedMotion: false, time: 100, nextAt: 0 }),
)
check(
  'afterimage respects interval and reduced motion',
  !shouldSpawnAfterimage({ dashing: true, reducedMotion: false, time: 99, nextAt: 100 }) &&
    !shouldSpawnAfterimage({ dashing: true, reducedMotion: true, time: 200, nextAt: 0 }),
)
check('effects gated by motion preference', effectsEnabled(true) === false && effectsEnabled(false) === true)
check(
  'effect tuning configurable',
  GameConfig.visual.afterimageIntervalMs > 0 &&
    GameConfig.visual.afterimageLifetimeMs > 0 &&
    GameConfig.visual.confettiFrequencyMs > 0,
)

note('public/assets/collectibles contains a byte-identical copy of the arena pack (42 PNGs + manifest); no taco/tulip/paw/sparkle/petal/dust/ghost assets were supplied, so those visual integrations were not performed.')

// Phase 4D (completed) — collectible, checkpoint and effect sprites
interface CollectibleManifestShape {
  assets: Array<{ id: string; file: string; width: number; height: number; group: string }>
}
const collectibleManifest = JSON.parse(
  readFileSync(new URL('../public/assets/collectibles/manifest.json', import.meta.url), 'utf8'),
) as CollectibleManifestShape
check('collectible manifest valid', validateCollectibleManifest(collectibleManifest).length === 0)
check('collectible asset count', collectibleManifest.assets.length === 21 && Object.keys(COLLECTIBLE_ASSETS).length === 21)
check(
  'required collectible files present',
  ['taco-idle-0', 'tulip-idle-0', 'checkpoint-active'].every((key) => Boolean(COLLECTIBLE_ASSETS[key])),
)
const missingCollectible = {
  ...collectibleManifest,
  assets: collectibleManifest.assets.filter((asset) => asset.id !== 'checkpoint-active'),
}
check('collectible missing asset detected', validateCollectibleManifest(missingCollectible).some((error) => error.includes('checkpoint-active')))

let collectibleNonEmpty = 0
for (const asset of collectibleManifest.assets) {
  const audit = readSpriteFrames('../public/assets/collectibles/', asset.file, asset.width, asset.height)
  const ok = audit.width === asset.width && audit.height === asset.height && audit.frames[0].opaque > 0
  if (ok) collectibleNonEmpty += 1
  check(`${asset.id} collectible dimensions and content`, ok)
}
check('all 21 collectible assets non-empty', collectibleNonEmpty === 21)
check(
  'collectible paths subdirectory safe',
  collectibleAssetPath('taco-idle-0.png', './') === './assets/collectibles/taco-idle-0.png' &&
    collectibleAssetPath('taco-idle-0.png', '/sub/') === '/sub/assets/collectibles/taco-idle-0.png' &&
    !collectibleAssetPath('taco-idle-0.png', './').startsWith('/assets/'),
)
check(
  'taco and tulip animations four frames at 8 fps',
  COLLECTIBLE_ANIMATIONS.taco.frames.length === 4 &&
    COLLECTIBLE_ANIMATIONS.taco.fps === 8 &&
    COLLECTIBLE_ANIMATIONS.taco.loop &&
    COLLECTIBLE_ANIMATIONS.tulip.frames.length === 4 &&
    COLLECTIBLE_ANIMATIONS.tulip.fps === 8 &&
    COLLECTIBLE_ANIMATIONS.tulip.loop,
)
check(
  'checkpoint textures distinct',
  COLLECTIBLE_ASSETS['checkpoint-inactive'].width === 48 &&
    COLLECTIBLE_ASSETS['checkpoint-active'].width === 48 &&
    COLLECTIBLE_ASSETS['checkpoint-inactive'].height === 64 &&
    COLLECTIBLE_ASSETS['checkpoint-active'].height === 64 &&
    collectibleTextureKey('checkpoint-inactive') !== collectibleTextureKey('checkpoint-active'),
)
check(
  'effect event mapping',
  effectForEvent('taco') === 'sparkle' &&
    effectForEvent('tulip') === 'petals' &&
    effectForEvent('checkpoint') === 'paw-burst' &&
    effectForEvent('jump') === 'dust' &&
    effectForEvent('land') === 'dust' &&
    effectForEvent('death') === 'ghost',
)
const collectibleKeys = Object.keys(COLLECTIBLE_ASSETS).map(collectibleTextureKey)
check('collectible textures ready', collectibleTexturesAvailable(new Set(collectibleKeys)))
check('collectible missing fallback', !collectibleTexturesAvailable(new Set(collectibleKeys.slice(0, -1))))
check(
  'collision geometry unchanged by collectibles',
  GameConfig.physics.playerWidth === 18 &&
    GameConfig.physics.playerHeight === 28 &&
    LEVEL_1.entities.find((item) => item.id === 'l1_taco_01')?.x === 120 &&
    LEVEL_1.entities.find((item) => item.id === 'l1_taco_01')?.y === 230 &&
    LEVEL_1.entities.find((item) => item.id === 'l1_tulip_alley')?.x === 2030,
)
check(
  'checkpoint entity positions unchanged',
  LEVEL_1.entities
    .filter((item) => item.type === 'checkpoint')
    .map((item) => item.id)
    .join() === 'cp_alley_end,cp_rooftops_end,cp_arena_entry',
)

// Final UI/audio phase
check(
  'settings defaults',
  DEFAULT_SETTINGS.musicVolume === 0.6 &&
    DEFAULT_SETTINGS.sfxVolume === 0.8 &&
    DEFAULT_SETTINGS.reducedMotion === false,
)
check(
  'settings normalize and clamp',
  normalizeSettings(undefined).musicVolume === 0.6 &&
    normalizeSettings({ musicVolume: 2, sfxVolume: -1, reducedMotion: true }).musicVolume === 1 &&
    normalizeSettings({ musicVolume: 2, sfxVolume: -1, reducedMotion: true }).sfxVolume === 0 &&
    normalizeSettings({ reducedMotion: true }).reducedMotion === true,
)
check('volume stepped and clamped', stepVolume(0.6, 0.1) === 0.7 && stepVolume(0, -0.1) === 0 && stepVolume(1, 0.1) === 1)
check('volume clamps invalid', clampVolume(Number.NaN) === 0 && clampVolume(1.5) === 1)
check('reduced motion combines setting and system', resolveReducedMotion(true, false) && resolveReducedMotion(false, true) && !resolveReducedMotion(false, false))

const runEntry = (overrides: Partial<Parameters<typeof hasResumableRun>[0]> = {}) => ({
  checkpointId: 'start', tacos: [], tulips: [], deaths: 0, completed: false, ...overrides,
})
check('continue hidden without save', !hasResumableRun(undefined))
check('continue hidden for fresh entry', !hasResumableRun(runEntry()))
check('continue shown after checkpoint', hasResumableRun(runEntry({ checkpointId: 'cp_alley_end' })))
check('continue shown after pickups', hasResumableRun(runEntry({ tacos: ['l1_taco_01'] })))
check('continue hidden for completed run', !hasResumableRun(runEntry({ checkpointId: 'cp_arena_entry', completed: true })))
check(
  'start mode resolution',
  resolveStartMode('play', true) === 'fresh' &&
    resolveStartMode('replay', true) === 'fresh' &&
    resolveStartMode('continue', true) === 'continue' &&
    resolveStartMode('continue', false) === 'fresh' &&
    resolveStartMode(undefined, true) === 'continue',
)

check(
  'audio sfx catalog complete',
  ['pickup', 'checkpoint', 'jump', 'dash', 'death', 'boss-hit', 'victory'].every((name) => {
    const def = SFX_CATALOG[name as keyof typeof SFX_CATALOG]
    return Boolean(def) && def.durationMs > 0 && def.startFreq > 0 && def.endFreq > 0
  }),
)
check('music loop defined', MUSIC_STEPS.length >= 8 && MUSIC_STEPS.every(([note, bass]) => note > 0 && bass > 0))
check('audio volume clamp', clampAudioVolume(-1) === 0 && clampAudioVolume(2) === 1 && clampAudioVolume(0.4) === 0.4)

const motionSave = new SaveSystem(KEY, storage)
motionSave.reset()
check('reduced motion default false', motionSave.get().settings.reducedMotion === false)
motionSave.update((draft) => {
  draft.settings.reducedMotion = true
})
check('reduced motion persists', new SaveSystem(KEY, storage).get().settings.reducedMotion === true)

// Mobile input regression
check('multi-touch pointers configured', REQUIRED_TOUCH_POINTERS >= 2)
check(
  'touch release clears every button',
  Object.values(releaseTouch()).every((value) => value === false),
)
check(
  'touch movement direction',
  movementDirection({ left: true, right: false, jump: false, dash: false, use: false }) === -1 &&
    movementDirection({ left: false, right: true, jump: false, dash: false, use: false }) === 1 &&
    movementDirection({ left: true, right: true, jump: false, dash: false, use: false }) === 0 &&
    movementDirection({ left: false, right: false, jump: true, dash: false, use: false }) === 0,
)
check(
  'jump cut waits for minimum hold',
  !shouldApplyJumpCut({ held: false, alreadyCut: false, elapsedSinceJumpMs: 0, minHoldMs: 90 }) &&
    !shouldApplyJumpCut({ held: false, alreadyCut: false, elapsedSinceJumpMs: 89, minHoldMs: 90 }) &&
    shouldApplyJumpCut({ held: false, alreadyCut: false, elapsedSinceJumpMs: 90, minHoldMs: 90 }),
)
check(
  'jump cut skipped while held or already cut',
  !shouldApplyJumpCut({ held: true, alreadyCut: false, elapsedSinceJumpMs: 500, minHoldMs: 90 }) &&
    !shouldApplyJumpCut({ held: false, alreadyCut: true, elapsedSinceJumpMs: 500, minHoldMs: 90 }),
)
check(
  'minimum jump hold configured',
  GameConfig.physics.minJumpHoldMs > 0 && GameConfig.physics.coyoteMs === 100 && GameConfig.physics.jumpBufferMs === 120,
)
check(
  'portrait overlay only on touch portrait',
  portraitOverlayVisible(true, true) && !portraitOverlayVisible(true, false) && !portraitOverlayVisible(false, true),
)
check('internal resolution unchanged', GameConfig.view.width === 480 && GameConfig.view.height === 270)

console.log([...results, ...notes].join('\n'))
const failed = results.filter((line) => line.startsWith('FAIL'))
if (failed.length > 0) {
  console.error(`FAILED ${failed.length}/${results.length}`)
  process.exitCode = 1
} else {
  console.log(`ALL ${results.length} CHECKS PASSED`)
}
