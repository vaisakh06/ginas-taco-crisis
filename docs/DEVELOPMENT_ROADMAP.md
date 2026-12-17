# Development Roadmap — Gina's Taco Crisis

## 1. Guiding rule

Finish **one** level before building the rest. The MVP is Level 1, complete and polished. Every phase ends with a gate; do not move past a failed gate.

## 2. Phases and gates

### Phase 0 — Planning
**Status:** complete and approved.
**Exit:** docs reviewed, assumptions approved, no code written.

### Phase 1 — Scaffold + input abstraction
**Status:** complete; Gate A playtested and approved by the project owner.
Tasks: Vite + TS + Phaser pinned; strict tsconfig; folder structure; `GameConfig`, `AssetManifest`, `Palette`; `EventBus`; `InputSystem` merging keyboard + virtual pad; `TouchControlsScene`; placeholder rectangles; `BootScene`, `PreloadScene`, `MainMenuScene`; asset export/copy scripts.
**Gate A — Feel:** run/jump/variable-jump/dash/coyote/buffer tested on **keyboard and touch** with rectangles only. If it is not fun, tune before any art.

### Phase 2 — Core loop
**Status:** complete; Gate B playtested and approved by project owner (14 checks).
Tasks: `Player` entity, thin `PhysicsSystem`/`CameraSystem`, `RunState`, typed `EventBus`, `HUDScene`, procedural taco/tulip collectibles, checkpoints, pit death/respawn, versioned `SaveSystem`, core-loop sandbox with completion trigger. Tilemaps, enemies and moving platforms are intentionally deferred.
**Gate B — Loop:** collect → checkpoint → die → respawn → quit → resume works end-to-end with placeholder art. Save migration gate passes.

Gate B checks (manual, in browser):
- [ ] Collect a taco and a tulip; HUD counters update; notification appears once.
- [ ] Re-collect the same item after respawn; no duplicate event or message.
- [ ] Activate a checkpoint; fall into a pit; respawn at that checkpoint with a funny message and quick flop.
- [ ] Tacos/tulips collected before death remain collected after respawn.
- [ ] Press R: run restarts with restored progress and HUD still correct.
- [ ] Quit to menu and re-enter: tacos, tulips, deaths, checkpoint and best time are restored from LocalStorage.
- [ ] Press Delete: saved progress resets explicitly.
- [ ] Dash bar drains and refills; no HUD obstruction; 480×270 letterboxing intact.
- [ ] Browser console has no errors; keyboard and touch controls still work.

### Phase 3 — World content (Level 1 graybox)
**Status:** graybox implemented; targeted reachability/interactions patch applied; Gate C NOT passed (final art/audio not integrated).
Tasks completed: six-room data-driven Level 1 with stable ids, validation and `EntityFactory`; three checkpoints, 12 tacos, 2 tulips, secret nook; one moving-platform type; one enemy type; `ComedyDirector` with cooldown/once flags; Vaisakh and forbidden-button gags; capstone boss-lite; completion screen; `tests/verify.mts` with `npm test` (78 checks).
**Gate C — Vertical slice:** first 30 seconds of Level 1 fully arted and audiod; establishes the visual/audio bar. NOT attempted in this phase.

Phase 3 manual playtest checklist:
- [ ] PLAY launches Level 1; DEV SANDBOX still works and its save is separate.
- [ ] All six room labels appear in order; 12 tacos and 2 tulips are reachable.
- [ ] Moving platforms carry the player and reset after death.
- [ ] Enemy patrols, can be stomped, hurts only outside respawn invulnerability, resets after death.
- [ ] Vaisakh (E/USE) gives short advice; repeated talks rotate lines without spam.
- [ ] Forbidden button warning is visible; press triggers harmless confetti/shake/notifications; no save damage.
- [ ] Boss telegraphs all three attacks ≥0.5 s; hits land only during recovery; 4 hits win; reset after death.
- [ ] Completion screen shows tacos, tulips, deaths and time; replay and menu work.
- [ ] No browser console errors; keyboard and touch interaction both work.

Targeted corrective-patch checks (manual, not yet performed):
- [ ] Tacos 04, 07, 09, 11 and both tulips reachable without dash or frame-perfect jumps.
- [ ] Secret nook reachable via the small pastel ledge; petals/question mark are visible clues; exit is safe.
- [ ] Collecting a bobbing collectible feels consistent at float extremes.
- [ ] E/USE prompt appears only near Vaisakh and the forbidden button; Vaisakh returns to normal size.
- [ ] Forbidden button still respects cooldown and reduced motion.

### Phase 4A — Gina player sprite integration
**Status:** implemented; Gate C still NOT passed (other art and audio pending).
Tasks completed: `AssetManifest.ts` registers five Gina sheets with `BASE_URL`-relative paths; `PreloadScene` loads them with placeholder fallback and creates animations; `Player` uses a visual-only sprite with the original 18×28 collision body, configurable scale, feet-origin alignment and facing flip; shared `PlayerAnimationState` selects death/dash/jump/fall/run/idle.
Known asset defect: only frame 0 of each provided sheet has opaque pixels; later frames are empty. Artwork was not modified. `npm test` = 145 checks (includes checkpoint regression scenarios).

Phase 4A manual playtest checklist:
- [ ] Gina appears in Level 1 and the dev sandbox; idle/run/jump/fall/dash states are visible.
- [ ] Facing flip works left/right; feet stay aligned with platforms.
- [ ] Death placeholder flop still plays; respawn restores the sprite.
- [ ] Collision feels identical to graybox; no size change at tiles or slopes.
- [ ] Assets load when the build is served from a subdirectory.
- [ ] Browser console has no errors, including when sprites are missing.

### Phase 4B.1 — Criminal Cat Sentry sprite integration
**Status:** implemented; Gate C still NOT passed (other art and audio pending).
Tasks completed: four sentry sheets registered in `AssetManifest`, loaded by `PreloadScene` with `BASE_URL`-relative paths and placeholder fallback; unique `sentry-*` texture/animation keys; `EnemyCatSentry` uses a visual-only sprite over the unchanged 28×24 rectangle; pure `SentryAnimationState` selects defeat > alert > patrol > idle; defeat gameplay state changes immediately while the defeat animation finishes before the visual hides; enemy timers cleaned up on shutdown/restart/respawn.
Asset audit: all 17 frames non-empty, feet row 41, no clipping, manifest consistent; artwork uses non-palette colours (reported, not modified). Alert animation registered but unwired (no new enemy AI). `npm test` = 186 checks.

Phase 4B.1 manual playtest checklist:
- [ ] Sentry cats appear with idle/patrol animations; flip with patrol direction; feet aligned.
- [ ] Stomping immediately defeats the enemy and disables harmful contact; defeat animation plays out before the sprite disappears.
- [ ] Patrol speed/bounds and contact damage feel unchanged.
- [ ] Respawn and level restart reset enemies and their visuals correctly.
- [ ] Missing sprite files fall back to placeholder rectangles with no console error.
- [ ] Assets load when the build is served from a subdirectory.

### Phase 4B.2 — Vaisakh NPC sprite integration
**Status:** implemented; Gate C still NOT passed (other art and audio pending).
Tasks completed: five Vaisakh sheets registered in `AssetManifest` and loaded by `PreloadScene` with `BASE_URL`-relative paths and placeholder fallback; unique `vaisakh-*` keys and once-only animations; `VaisakhNPC` uses a visual-only sprite over the unchanged position/interaction placeholder; pure `VaisakhAnimationState` maps dialogue lines to think/shrug/talk/happy reactions and returns to idle via one cancellable scene timer; NPC faces Gina during interaction; reaction cleanup on shutdown/restart/respawn; dialogue text and ComedyDirector cooldowns unchanged.
Asset audit: all 21 frames non-empty with no partial alpha; manifest consistent; feet rows vary 40–42 and `think` frame 3 touches the right edge; non-palette colours — all reported, artwork not modified. `npm test` = 236 checks.

Phase 4B.2 manual playtest checklist:
- [ ] Vaisakh appears with idle animation; feet on ground; contextual `[E/USE] talk` prompt visible only in range.
- [ ] Each of the five dialogue lines plays its mapped reaction, then returns to idle.
- [ ] Sprite faces Gina when she approaches from either side.
- [ ] Rapid repeated interactions do not stack animations/timers; dialogue cooldown still applies.
- [ ] Respawn, level restart and scene shutdown clean up reactions with no console errors.
- [ ] Missing sprite files fall back to the placeholder rectangle without console errors.

### Phase 4B.3 — Getaway Cat boss sprite integration
**Status:** implemented; Gate C still NOT passed (environment art and audio pending).
Tasks completed: seven boss sheets registered in `AssetManifest` and loaded by `PreloadScene` with `BASE_URL` paths and placeholder fallback; unique `boss-*` keys and once-only animations; `BossGetawayCat` uses a visual-only sprite over the unchanged 80×64 rectangle with configurable scale/origin/feet offset; pure `BossAnimationState` maps `BossState` phases to warning/toss/charge/fakeout/recovery/defeat animations without driving timing or damage; defeat animation plays before the existing 900 ms completion transition; visuals cleaned up on restart/respawn/shutdown; attack patterns, health and difficulty unchanged.
Asset audit: all 31 frames non-empty with no partial alpha, feet row 57, no clipping, manifest consistent; non-palette colours and broadly symmetric/front-facing art reported without modification. `npm test` = 307 checks.

Phase 4B.3 manual playtest checklist:
- [ ] Boss appears larger than Gina with feet on the arena ground; health bars still visible.
- [ ] Telegraph shows warning animation before each attack; timing/dodge windows unchanged.
- [ ] Taco toss, charge and fake-out each show their mapped animation; no extra projectiles or damage from artwork.
- [ ] Recovery animation clearly shows vulnerability; hits still only count during recovery.
- [ ] Final hit plays the full defeat animation before the completion screen; completion awarded once.
- [ ] Dying mid-fight resets boss health/animation correctly.
- [ ] Missing sprite files fall back to the placeholder rectangle without console errors.

### Phase 4C.1 — Modular environment tileset integration
**Status:** implemented; Gate C still NOT passed.
Tasks completed: 50 environment images + atlas registered in `AssetManifest` and loaded by `PreloadScene`; `validateEnvironmentManifest()` checks the supplied manifest; `EnvironmentTileState` defines six room tile treatments, deterministic tile picks, partial-tile coverage and non-collidable decorations; `EnvironmentRenderer` replaces visible graybox surfaces with visual-only `TileSprite`s and syncs moving-platform visuals. Collision geometry, collectible positions and level data are unchanged.
Asset audit: 50/50 images match declared dimensions and are non-empty; atlas is 256×160 (8 columns × 5 rows, first 33 cells occupied). Tiles are **not seamless** (edge mismatch ~100%) and fully opaque; non-palette colours. Reported, artwork not modified. `npm test` = 390 checks.

Phase 4C.1 manual playtest checklist:
- [ ] Ground shows grass/brick tops with soil fill; pits remain clearly visible and lethal.
- [ ] Platforms show wooden/rooftop/wall art at their exact edges; no stretched tiles or misleading ledges.
- [ ] Moving platforms stay visually aligned with their physics body while carrying the player.
- [ ] Decorations appear in the intended rooms, never in front of characters, collectibles, prompts, checkpoints or boss telegraphs.
- [ ] Decorative tulips are visually distinct from collectible tulips.
- [ ] Restarting the level leaves no duplicate environment objects; graybox returns if an asset is missing.
- [ ] Assets load when the build is served from a subdirectory; console has no errors.

### Phase 4C.2 — Pastel city buildings and parallax backgrounds
**Status:** implemented; Gate C still NOT passed.
Tasks completed: 12 background images registered in `AssetManifest` and loaded by `PreloadScene`; `validateBackgroundManifest()` checks the supplied manifest; `ParallaxState` defines layer factors, mirror-wrap math and deterministic building placements; `ParallaxRenderer` draws a fixed sky, four mirror-repeated skyline layers (clouds 0.1, far city 0.2, mid city 0.45, near scenery 0.8) and non-collidable buildings behind terrain. `ART_DIRECTION.md` records the approved softer pastel direction. No collision geometry or gameplay configuration changed.
Asset audit: 12/12 files match manifest dimensions and are non-empty; sky is fully opaque 480×270; layers and buildings have clean transparency. Skyline/cloud layers are **not seamless** (97–100% edge mismatch), so mirror repetition is used. Non-palette colours. Reported, artwork not modified. `npm test` = 431 checks.

Phase 4C.2 manual playtest checklist:
- [ ] Soft pastel skyline visible; lilac reads as an accent; no saturated purple overlay or bloom.
- [ ] No obvious seams while walking; layers never gap, including fast dash, respawn and restart.
- [ ] The sun appears once and stays put.
- [ ] Buildings appear in the intended rooms, sit behind terrain, and never cover characters, collectibles, prompts, checkpoints or boss warnings.
- [ ] Gina, tacos, tulips, platforms, pits and boss telegraphs remain clearly readable against the backgrounds.
- [ ] Restart leaves no duplicate background objects; missing textures leave the game playable.
- [ ] Assets load from a subdirectory build; console has no errors.

### Phase 4C.3 — Taco Shop Interior integration
**Status:** implemented; Gate C still NOT passed.
Tasks completed: 42 interior assets registered in `AssetManifest` with `interior-` texture keys and loaded by `PreloadScene`; `validateInteriorManifest()` checks the supplied manifest; `InteriorState` defines shop bounds, four areas (dining, serving, storage, kitchen), deterministic non-collidable placements, depth ordering and object counts; `InteriorRenderer` draws a cream wall, per-ground wooden floors, ledge overlays and furniture confined to room `l1_04`, with half-alpha edge fades. Collision geometry, collectibles and other rooms are unchanged.
Asset audit: 42/42 images match manifest dimensions and are non-empty; modular tiles are 32×32 but **not seamless** (100% edge mismatch); non-palette colours. Reported, artwork not modified. `npm test` = 503 checks.

Phase 4C.3 manual playtest checklist:
- [ ] Inside the Shop Interior, outdoor skyline is covered by the interior wall; other rooms look unchanged.
- [ ] Transition at the room edges is softened, not a hard full-screen cut.
- [ ] Wooden floors follow the ground segments; pits remain visible and lethal.
- [ ] Furniture appears in dining/serving/storage/kitchen areas and never in front of Gina, tacos, tulips, platforms, prompts or the enemy.
- [ ] Decorative pots/tulips are distinguishable from collectible tulips.
- [ ] Platforms keep their exact collision edges under the ledge art.
- [ ] Restart leaves no duplicate interior objects; missing textures keep the game playable.
- [ ] Subdirectory build loads interior assets; console has no errors.

### Phase 4C.4 — Rooftop scenery and decorations
**Status:** implemented; Gate C still NOT passed.
Tasks completed: 43 rooftop assets registered in `AssetManifest` with `rooftop-` texture keys and loaded by `PreloadScene`; `validateRooftopManifest()` checks the supplied manifest; `RooftopState` defines rooftop rooms, four themed areas (laundry, utility, garden, relaxation), deterministic non-collidable placements, containment and overlap helpers; `RooftopRenderer` overlays shingle/flat/brick surfaces on existing rooftop ground and parapet art on existing platforms, plus props in `l1_03` and selected props in `l1_05`. Collision geometry, collectibles, shop interior and parallax are unchanged.
Asset audit: 43/43 images match manifest dimensions and are non-empty; 16 modular tiles are 32×32 but **not seamless** (100% edge mismatch); non-palette colours. Reported, artwork not modified. `npm test` = 569 checks.

Phase 4C.4 manual playtest checklist:
- [ ] Rooftop surfaces show shingle/flat/brick art on existing ground and platforms; pits remain visible and lethal.
- [ ] Laundry, utility, garden and relaxation areas are visually distinct; the sleeping cat is inert.
- [ ] No duplicate water tower/bench/plant occupies the same space; props never cover Gina, enemies, tacos, tulips, checkpoints or prompts.
- [ ] Decorative tulips are distinguishable from collectible tulips.
- [ ] Getaway Lane shows only its selected rooftop decorations; Rooftop Showdown is unchanged.
- [ ] Shop interior and parallax backgrounds still render correctly; moving platforms stay aligned.
- [ ] Restart leaves no duplicate rooftop objects; missing textures keep the game playable.
- [ ] Subdirectory build loads rooftop assets; console has no errors.

### Phase 4C.5 — Final boss arena: The Royal Taco Kingdom
**Status:** implemented; Gate C still NOT passed.
Tasks completed: 42 arena assets registered in `AssetManifest` with `arena-` texture keys and loaded by `PreloadScene`; `validateArenaManifest()` checks the supplied manifest; `ArenaState` defines `l1_06` bounds, four composition areas (royal entrance, throne backdrop, taco treasure storage, royal boundaries), deterministic non-collidable placements, containment/readability validation; `ArenaRenderer` overlays royal stone surfaces, a gold trim and carpet on the existing ground and places the throne as a background centerpiece with banners, pillars, braziers, treasure and greenery. Boss state, timings, level geometry and other rooms are unchanged.
Asset audit: 42/42 images match manifest dimensions and are non-empty; 11 modular tiles are 32×32 but **not seamless** (100% edge mismatch); non-palette colours. Reported, artwork not modified. `npm test` = 640 checks.

Phase 4C.5 manual playtest checklist:
- [ ] Royal stone floor, gold trim and arena props appear only in Rooftop Showdown; sunset skyline unchanged.
- [ ] Boss fight is mechanically identical: same telegraphs, projectiles, charge, recovery windows, 4 hits and victory delay.
- [ ] Gina, Getaway Cat, health bars, attack warnings, shells, charge and recovery stay fully visible; throne never reads as a platform.
- [ ] Decorative tacos are distinguishable from collectibles and boss shells.
- [ ] Parallax, rooftop scenery (rooms 3/5) and shop interior still render correctly.
- [ ] Death/respawn/restart reset the arena visuals without duplicates; camera behaviour unchanged.
- [ ] Missing textures leave the game playable; subdirectory build loads arena assets; console clean.

### Phase 4 — Art + audio integration
Tasks: export real sprites/tilesets via scripts; integrate QFX/SFX; independent volume settings; audio gesture unlock; UI art; parallax layers; animation polish.
**Effort:** largest phase; pixel animation is the long pole.

### Phase 5 — MVP polish
Tasks: full Level 1 playthrough; difficulty pass; performance profiling; 5-person playtest; bug fix; static-host build check.
**Gate D — MVP:** Level 1 finishable ≤ 8 min unaided, ≥60 FPS desktop / ≥30 FPS mid-range phone, save round-trip verified, playtest targets met.

### Phase 6 — Expansion (post-MVP)
Only after Gate D: Level 2 Tulip Trouble, Level 3 Cat Mafia HQ, Level 4 Hot Sauce Disaster, Level 5 The Final Taco; additional enemies; multi-phase boss; secret costumes; remaining Easter eggs; further mobile tuning. Add a settings/save migration gate before each new level ships.

## 3. Implementation sequence (dependency order)

1. Input abstraction (keyboard + touch unified)
2. Player movement and feel → **Gate A**
3. Camera + collision + checkpoints/respawn
4. Collectibles + HUD + save → **Gate B**
5. Moving platforms + one enemy + comedy director
6. Level 1 graybox + capstone → **Gate C**
7. Art/audio integration
8. Level 1 polish → **Gate D**
9. Expansion levels

## 4. Definition of Done (per feature)

- TS strict compiles; no `any` without justification.
- Pure logic has a Vitest test where applicable.
- Asset registered in `AssetManifest.ts`; licence recorded.
- Works at 480×270 with keyboard and touch.
- No console errors; meets frame budget.
- Documented if it changes tuning constants or save schema.

## 5. Risk register

| Risk | Mitigation |
|---|---|
| Pixel-art production is slow | Placeholder-first; vertical slice at Gate C; cap MVP prop count |
| Movement feels bad on touch | Gate A on both devices; deadzone + adjustable pad position |
| Scene state bugs | `RunState` single authority; HUD read-only; event bus |
| Save corruption / schema drift | Versioned schema, migrate chain, fallback fresh save with warning |
| Tiled object names drift from code | `EntityFactory` map + startup validation warning |
| Audio autoplay block | Gesture unlock; silent fallback |
| Performance on phones | Fixed resolution, no dynamic lights, capped particles, early profiling |
| Comedy scope creep | Gag backlog outside MVP; one gag per interaction category |
| Gags hard-coded into entities | `ComedyDirector` contract; gags registered as data |

## 6. Assumptions requiring approval

1. Internal resolution **480×270**, 16:9 letterboxed, one build for desktop and mobile with a touch overlay scene.
2. **Phaser 3.x** pinned; no Phaser 4 in MVP.
3. Free toolchain: LibreSprite or Piskel (replaces Aseprite), Tiled, Audacity, LMMS, OFL font. No paid licence required.
4. Art and audio are produced by the team; code uses placeholders until Gate C.
5. Save namespace `ginas-taco-crisis.v1`, version 1, forward migration only, no cloud sync.
6. No localization in MVP; minimal text, comedy is animation/timing based.
7. Level 1 is completable without secrets; 2 tulips, one optional; costume unlock post-MVP.
8. Capstone "boss-lite" has three telegraphed attacks and no phases in MVP.

## 7. Manual playtest checklist

- [ ] Move, jump, hold-jump, tap-jump, dash, air-dash on keyboard and touch.
- [ ] Late jump off ledge (coyote) and early jump before landing (buffer).
- [ ] Collect all tacos; find both tulips and the secret nook.
- [ ] Die intentionally at each hazard; line/animation is funny and respawn is fast.
- [ ] Checkpoint resets enemies but keeps tacos.
- [ ] Forbidden button and Vaisakh gags fire once per visit with cooldown.
- [ ] Capstone attacks are all telegraphed and dodgeable.
- [ ] Quit and resume: progress and volumes restored.
- [ ] 480×270 letterboxing correct on desktop and phone.
