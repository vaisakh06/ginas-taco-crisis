# Architecture — Gina's Taco Crisis

## 1. Stack and constraints

- **Phaser 3.x** (pin an exact minor/patch in `package.json`; no major upgrades mid-MVP), **TypeScript** (`strict: true`), **Vite**, plain HTML/CSS.
- Static output only; no backend, no paid API, no runtime network dependency.
- Persistence: LocalStorage under namespace `ginas-taco-crisis.v1`, versioned with forward migration.
- Internal resolution **480×270**, `Scale.FIT`, `pixelArt: true`, `roundPixels: true`.

## 2. Runtime configuration

```ts
// src/config/GameConfig.ts — the ONLY place gameplay tuning constants live
export const GameConfig = {
  view: { width: 480, height: 270, tile: 32 },
  fps: { target: 60, forceSetTimeOut: false },
  physics: {
    gravity: 1800, maxFall: 700,
    runSpeed: 200, groundAccel: 2400, groundFriction: 3000,
    jumpVelocity: -520, jumpCutMultiplier: 0.45,
    coyoteMs: 100, jumpBufferMs: 120,
    dashSpeed: 520, dashMs: 140, dashCooldownMs: 600,
  },
  save: { key: 'ginas-taco-crisis.v1', version: 1 },
} as const;
```

All movement uses **delta time**, never frame counts, so behaviour is stable at 30 Hz on mobile. `fps.target` is a target, not a guarantee; code must remain framerate-independent.

## 3. Directory layout

```
index.html
src/
  main.ts
  scenes/            Boot, Preload, MainMenu, LevelSelect, LevelScene(base),
                     Level1Scene, HUD, TouchControls, Pause, GameOver,
                     LevelComplete, Settings, Credits
  entities/          Player, EnemyBase, EnemyCatSentry, TacoCollectible,
                     TulipSecret, MovingPlatform, Checkpoint, VaisakhNPC,
                     ForbiddenButton, BossBase, BossGetawayCat
  systems/           InputSystem, PhysicsSystem, CameraSystem, AudioSystem,
                     SaveSystem, ComedyDirector, EntityFactory, DebugSystem,
                     EventBus
  config/            GameConfig, AssetManifest, Palette, LevelRegistry
  data/              types for LevelData, SaveData, GagDefinition, ObjectTypes
  state/             RunState (per-run gameplay authority)
  utils/             maths, timers, guards
tests/               Vitest unit tests for pure logic
art/sprites/         editable art sources (LibreSprite/Piskel, not shipped)
maps/tiled/          editable maps (not shipped)
audio/source/        WAV/FLAC masters (not shipped)
scripts/             asset export/copy scripts
public/assets/       generated runtime assets
docs/                this documentation
```

## 4. Scene graph

| Scene | Mode | Responsibility |
|---|---|---|
| `BootScene` | sole | Sets pixel/scale config, registers event bus, loads settings |
| `PreloadScene` | sole | Loads manifest assets, shows progress; unlocks audio on first gesture |
| `MainMenuScene` | sole | Start, level select, settings, credits |
| `LevelSelectScene` | sole | Level 1 enabled; 2–5 locked until shipped |
| `LevelScene` | active | Data-driven Level 1 from `LevelData.ts`; owns `RunState`, entities, physics, camera, enemies, boss, checkpoints and respawn |
| `Level1Scene` | active | Thin data subclass: points at map id and level config |
| `HUDScene` | parallel | **Read-only** view of `RunState`; never owns gameplay state |
| `TouchControlsScene` | parallel | Transparent virtual pad; feeds `InputSystem` only |
| `PauseScene` | overlay | Pause, resume, settings, quit |
| `GameOverScene` | overlay | Funny failure line, retry |
| `LevelCompleteScene` | sole | Results, tacos/tulips, save flush, next |
| `SettingsScene` | overlay | Independent music/SFX volume, control hints |
| `CreditsScene` | sole | Asset/licence attribution |

Touch controls are a **Phaser parallel scene**, not a DOM overlay, so there is exactly one input authority and one coordinate system. `InputSystem` merges keyboard and virtual-pad state into a single per-frame `InputSnapshot`.

## 5. Core systems

### InputSystem
Single source of truth. Produces `InputSnapshot { left, right, jumpPressed, jumpHeld, dashPressed, pausePressed, restartPressed, resetPressed }`. Keyboard and touch both write into it; entities never read Phaser keys directly. `R` restarts the run, `Delete` explicitly resets saved progress. Built first.

### PhysicsSystem
Thin wrapper over Arcade physics. Owns collision categories, one-way platforms, hazard checks, and stable reset helpers. No physics code in entities beyond setting velocity.

### CameraSystem
Deadzone, look-ahead in movement direction, smoothing, bounds clamping. No zoom during normal play.

### RunState and event bus
`LevelScene` owns a single `RunState` object:

```ts
interface RunState {
  levelId: string;
  checkpointId: string;
  checkpointX: number;
  checkpointY: number;
  tacos: Set<string>;      // stable ids collected this level
  tulips: Set<string>;
  deaths: number;
  elapsedMs: number;
  completed: boolean;
}
```

`RunState` is owned by the active gameplay scene. All mutations go through guarded methods (`collectTaco`, `collectTulip`, `activateCheckpoint`, `die`, `complete`) so duplicate events cannot fire. `HUDScene` is read-only and receives the instance via `scene.launch` data; it listens to the typed `EventBus` (`run:taco`, `run:tulip`, `run:dash`, `run:checkpoint`, `run:death`, `run:complete`, `hud:notify`) and removes every listener on `SHUTDOWN`. Serialization happens on level events only — never per frame.

### ComedyDirector
Event-driven, decoupled from entities:

```ts
interface GagDefinition {
  id: string;
  trigger: 'enemy-hit' | 'death' | 'button' | 'checkpoint' | 'npc' | 'room-enter' | 'boss-intro' | 'secret';
  cooldownMs: number;
  oncePerVisit: boolean;
  oncePerRun?: boolean;
  text: string;
  tone?: 'info' | 'good' | 'bad';
}
```

`ComedyDirector` receives explicit `trigger()` calls from the level scene, checks cooldown/once flags, emits `hud:notify` through the typed bus, and returns the fired gag. Entities never implement jokes. `resetVisit()` is called at checkpoints; `resetRun()` clears all flags. Reduced-motion preferences are respected for camera shake and particles.

### EntityFactory
Maps level-data object types to entity classes in one table. `validateLevel()` checks required counts, stable ids, room references, patrol bounds and moving-platform endpoints; unknown types and invalid configs are warned at startup instead of silently breaking the level. No external level editor is required to run the game.

### AudioSystem
Two sound groups (music, SFX) with independent `setVolume()`, persisted in settings. First user gesture unlocks WebAudio; silent fallback if blocked.

### SaveSystem
Versioned schema, `migrate()` chain, try/catch with fallback to a fresh save (with a warning, never silent deletion). One authority (`RunState`) writes to it on level events. No cloud sync.

### DebugSystem
Optional FPS/state overlay and object-layer validation; disabled in production build.

## 6. Level data contract

Levels are Tiled JSON maps loaded by `LevelScene`. Layers and object types are defined in `docs/LEVEL_DESIGN.md`. `LevelRegistry` maps level ids to map keys and scene subclasses. Entity placement is data, not code.

## 7. Collision and respawn

- Arcade physics with tile-aligned `solids` and `oneway` layers; `hazards` checked as overlap zones.
- Arcade **world** bounds are extended to the gameplay area with the bottom edge open so pits stay lethal; camera bounds are configured separately.
- Checkpoint stores position + id. Respawn resets enemies and moving platforms to initial state, restores position, keeps tacos/tulips, and clears transient gags.
- Invulnerability window ~600 ms after respawn to prevent chain deaths.

## 8. Performance budget

- 60 FPS desktop target, ≥30 FPS mid-range phone.
- No dynamic lights (Arcade), minimal particles, pre-rendered static layers.
- Atlases ≤ 2048², initial asset payload ≤ 8 MB, ≤ 4 music tracks.
- Profile early on a real device with the debug FPS overlay.

## 9. Build and asset pipeline

- `scripts/export-art.mjs` exports PNG/atlas from LibreSprite/Piskel sources into `public/assets/images/` (manual export for now; no paid licence required).
- `scripts/copy-maps.mjs` copies Tiled JSON into `public/assets/maps/` and validates referenced image paths.
- `npm run assets:build` runs both; Vite serves/copies `public/` verbatim.
- `AssetManifest.ts` is the only place runtime asset paths exist; `PreloadScene` loads from it.

## 10. Testing strategy

- `tests/verify.mts` via `npm test` (Node type-strip, no test dependency) covers save migration/validation, `RunState`, listener cleanup, enemy patrol/contact, boss telegraph/hit/reset, gag cooldowns and once flags, level validation, completion summary, and sandbox/Level 1 save separation.
- No E2E/visual automation in MVP; manual playtest checklists in `DEVELOPMENT_ROADMAP.md`.
- Startup object-layer validation warning for unknown Tiled types.

## 11. Decision log

Architectural decisions are recorded as short ADR-style entries as they are made. Pending approvals are listed in `DEVELOPMENT_ROADMAP.md`.

- **ADR-001 (Phase 2):** `EventBus` is a small typed singleton with `on()` returning an unsubscribe function. Reason: gameplay and HUD need typed, decoupled communication without a new dependency. Consequence: every subscribing scene must unsubscribe on `SHUTDOWN`; `clear()` exists only for full teardown.
- **ADR-002 (Phase 2):** `RunState` owns all per-run state and is the only emitter of `run:*` events. Reason: one authority prevents HUD/gameplay divergence and duplicate events. Consequence: restore-from-save is silent (`restore()` emits nothing).
- **ADR-003 (Phase 2):** `PhysicsSystem` and `CameraSystem` stay thin helpers (static rectangle creation, colliders, world-fall check; camera bounds/follow/deadzone). Reason: avoid overengineering while removing duplicated Phaser boilerplate. Consequence: entity-level physics still uses Arcade bodies directly.
- **ADR-004 (Phase 2):** Save schema v1 stores settings plus per-level taco/tulip ids, deaths, checkpoint id, completion and best time; corrupted raw data is copied to `<key>.corrupt` before falling back to defaults. Reason: recover safely without silent deletion. Consequence: no cloud sync and no per-frame writes; writes occur only on collect/checkpoint/death/completion/reset.
- **ADR-005 (Phase 3):** Level 1 layout lives in TypeScript data (`LevelData.ts`) with stable string ids, not a required external Tiled install. Reason: zero-setup static build and testable validation. Consequence: visual map authoring can be layered on later without changing runtime contracts.
- **ADR-006 (Phase 3):** Enemy, boss and gag state machines are pure modules in `src/state/` and `src/systems/comedy/`; Phaser entities only render them. Reason: testable in `npm test` without browser or new dependencies. Consequence: visual code stays thin and gameplay rules are verifiable.
- **ADR-007 (Phase 3):** `SandboxScene` is preserved and keeps level id `core_loop_sandbox`, while Level 1 uses `l1_taco_robbery`. Reason: dev testing must not contaminate the real level's save. Consequence: separate progress entries verified by regression test.
- **ADR-008 (Phase 3):** The boss is a real `boss` entity in level data, created by `EntityFactory`; enemy contact requires both horizontal and vertical proximity. Reason: a data-declared capstone must actually spawn and be fightable, and platform-adjacent enemies must not deal unfair damage. Consequence: both are covered by regression checks.
- **ADR-009 (Phase 3):** Per-level reset deletes only that level's save entry, and completion time starts at zero on replay while `bestTimeMs` remains the record. Reason: dev-sandbox reset must not erase Level 1 progress, and reported times must be per-run.
- **ADR-010 (Phase 3 patch):** Stepping ledges bring every ordinary collectible inside the `75 px` jump ceiling and `116 px` no-dash horizontal reach; `l1_secret_ledge` gives the secret nook a deliberate entrance. Collection and interaction radii live in `GameConfig.interaction`, and detection uses `Collectible.logicalX/logicalY` instead of the bobbing visual container. Reason: remove frame-perfect requirements and float-dependent collection while preserving ids and physics. Consequence: geometry and radius checks are covered by `npm test`; runtime reachability still needs a browser playtest.
- **ADR-011 (Phase 4A):** Gina's sprite sheets are visual-only `Phaser.Sprite` objects driven by `Player`; the existing 18×28 rectangle remains the Arcade body. `AssetManifest.ts` is the single source of runtime paths and uses `import.meta.env.BASE_URL` for subdirectory-safe deployment. Reason: art must never alter collision geometry or movement, and assets must work on static subpath hosting. Consequence: sprite scale and feet origin are configurable in `GameConfig.visual`; missing textures fall back to the rectangle placeholder. Supplied sheets have empty frames beyond 0 — reported, not edited.
- **ADR-012 (checkpoint fix):** `planRunStart()` distinguishes fresh starts, unfinished resumes and completed-run replays before any save data is applied. A completed record is treated as a finished run: replay resets checkpoint, deaths and collectibles while preserving `bestTimeMs`; `persist()` always writes the current `completed` flag. Reason: a stale `cp_arena_entry` from a completed run leaked into new playthroughs and persisted because the flag was never cleared. Consequence: checkpoint persistence remains active for genuinely unfinished saves; sandbox and Level 1 records stay separate.
- **ADR-013 (Phase 4B.1):** Sentry sprites are visual-only, mirroring Gina's integration; the 28×24 rectangle represents collision and `EnemyState` still owns patrol, contact and defeat rules. `SentryAnimationState` is pure and tested; defeat changes gameplay state immediately while a scene-scoped timer defers only the visual hide. Reason: art must not alter enemy behaviour or lifecycle. Consequence: alert animation is registered but unwired because `EnemyState.alerted` is a persistent patrol-turn marker, not a transient detection event; no new enemy AI was introduced.
- **ADR-014 (Phase 4B.2):** Vaisakh's sprite is visual-only; position, 30 px interaction radius, prompt placement, dialogue text and ComedyDirector cooldown rules are unchanged. `VaisakhAnimationState` maps dialogue indices to reactions deterministically and a single scene timer returns the sprite to idle. Reason: art must not change NPC behaviour or dialogue. Consequence: the placeholder tween is used only without sprites; reaction timers are cancelled on shutdown, restart and respawn so interactions cannot accumulate listeners.
- **ADR-015 (Phase 4B.3):** Getaway Cat sprites are visual-only over the unchanged 80×64 rectangle. `BossAnimationState` maps `BossState` phases to animations but never drives timing, hazards or damage; `LevelScene` keeps updating the boss visually after defeat so the 750 ms defeat animation fits inside the 900 ms victory transition. Reason: state must remain authoritative and the finishing animation must be visible without delaying persistence or duplicating completion. Consequence: health bars and placeholder fallback remain; flip is derived from player side because the supplied art has no left/right sheets.
- **ADR-016 (Phase 4C.1):** `EnvironmentRenderer` draws terrain as visual-only `TileSprite`s over the existing colliders; `EnvironmentTileState` holds room-specific tile sets and deterministic selection. Ground tops use grass/brick rows with soil fill, platforms use wood/wall art cropped to their real height, decorations are non-collidable and behind all entities. Reason: art must not change geometry, and partial tiles must be cropped rather than stretched. Consequence: colliders are hidden only when both top and fill visuals exist; otherwise the graybox stays visible. Supplied tiles are not seamless, which is a visual quality limitation, not a functional one.
- **ADR-017 (Phase 4C.2):** `ParallaxRenderer` draws the sky as a fixed camera-relative image and repeating skyline layers as four mirrored copies whose offset is `wrapOffset(camera.scrollX, scrollFactor, 2 × width)`; buildings are deterministic world-space images behind terrain. Reason: supplied layers are 405 px wide and not seamless, so direct tiling would show seams, and the sun must never repeat. Consequence: no layer uses both camera scroll factor and manual offset; coverage is guaranteed because four copies (1620 px) exceed the 480 px viewport for any wrapped offset. Buildings use scroll factor 1 rather than the manifest's suggested 0.8 so they stay in their rooms. All scenery is non-collidable with depths below terrain.
- **ADR-018 (Phase 4C.3):** `InteriorRenderer` draws Shop Interior scenery (wall, floors, ledges, furniture) as visual-only objects confined to room `l1_04`, above outdoor parallax but below terrain, with `InteriorState` holding the deterministic placements and validation. Reason: the shop interior must replace outdoor scenery only inside its bounds without changing collision or other rooms. Consequence: wall edges use half-alpha strips instead of a hard cut; floor strips follow each ground segment so pits stay visible; props render behind all entities, which protects the mobile enemy. Interior textures are prefixed `interior-` to avoid colliding with environment prop keys.
- **ADR-019 (Phase 4C.4):** `RooftopRenderer` overlays rooftop surface art on existing ground and platform footprints in rooms `l1_03`/`l1_05` and places deterministic non-collidable props in four themed areas; `RooftopState` owns validation. Reason: rooftop scenery must not create walkable-looking geometry or alter collision, and the asset pack differs enough from environment tiles to warrant its own renderer. Consequence: rooftop textures are prefixed `rooftop-`; the sleeping cat is purely decorative; surface overlays only cover already-collidable footprints, so pits stay visible.
- **ADR-020 (Phase 4C.5):** `ArenaRenderer` draws royal stone surfaces, a gold boundary trim and a carpet band over the existing `l1_06` ground, plus deterministic non-collidable props; the throne arch and drape use a deeper backdrop depth. `ArenaState` owns bounds, four composition areas, validation and readability ordering. Reason: the arena must read as a royal headquarters without touching boss mechanics or hiding combat telegraphs. Consequence: arena textures are prefixed `arena-`; every prop renders behind entities, and no animated or damaging scenery is added.
