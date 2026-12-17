# Level Design — Gina's Taco Crisis

## 1. Design principles

1. **Readable before clever.** A player should understand a hazard in under one second — silhouette, colour, and motion do the teaching before text does.
2. **One new idea per room.** Every room introduces at most one new mechanic or one new joke. Never both at once.
3. **Comedy is physical.** Gags come from animation, timing, and interaction (a cat slipping on a taco shell, a sign falling at the wrong moment), not from dialogue walls.
4. **Failure is a punchline, not a punishment.** Deaths are short, funny, and cheap; respawn is immediate and near the mistake.
5. **Secrets reward curiosity.** Hidden tulips are placed just off the obvious path, visible with a second look, never behind blind luck.
6. **Fair geometry.** No unavoidable damage, no invisible walls, no enemy spawns on top of the player after respawn.

## 2. Universal layout grammar

Each level is a chain of **rooms** authored as named regions in Tiled. A room has:

| Element | Rule |
|---|---|
| Entry marker | Named `spawn` or `checkpoint` object |
| Teaching beat | Safe space showing the new idea without threat |
| Test beat | Same idea with mild pressure |
| Twist beat | Idea combined with one previously learned idea |
| Exit marker | Door / gate / transition object with target room id |

Difficulty ramps **within** a level via density (more hazards, tighter timing), never via hidden information.

### Tilemap contract

| Layer name | Purpose |
|---|---|
| `bg_far` | Parallax silhouettes (no collision) |
| `bg_near` | Mid-ground decor (no collision) |
| `solids` | Solid tile collision |
| `oneway` | One-way platforms / thin ledges |
| `hazards` | Damage tiles (hot sauce, spikes, falling signs) |
| `objects` | Tiled object layer — all entity placements |
| `decor` | Foreground decorations, non-colliding |
| `foreground` | Occlusion strips in front of the player |

### Object types (Tiled custom properties)

| Type | Required properties | Optional properties |
|---|---|---|
| `spawn` | `id`, `facing` | — |
| `checkpoint` | `id`, `order` | `messageId` |
| `taco` | `id` | `value` (default 1) |
| `tulip` | `id`, `secretId` | `costumeUnlock` |
| `enemy_cat` | `id`, `variant` | `patrolRange`, `facing`, `alertRadius` |
| `moving_platform` | `id`, `pathId` | `speed`, `loop`, `oneWay`, `phase` |
| `npc_vaisakh` | `id`, `lineSet` | `cooldownMs` |
| `forbidden_button` | `id`, `gagId` | `cooldownMs` |
| `secret_area` | `id` | `unlockCostume`, `revealId` |
| `boss_trigger` | `bossId` | `arenaId` |
| `death_zone` | `reasonId` | — |
| `camera_marker` | `zoom` | `boundsId`, `lookAhead` |

All ids are stable strings (`l1_room03_taco_02`), never array indices. Saving depends on them.

## 3. MVP level — The Great Taco Robbery

**Role:** the entire MVP. It must feel finished on its own, not like a demo slice.

**Targets:** 4–6 minutes first run, ~8 minutes for 100% collection. 12 tacos, 2 hidden tulips (one optional), 1 secret nook, 3 checkpoints, 4 enemy cats, 1 minimal capstone boss-lite. Level 1 is completable without collecting any secrets.

**Palette per room:** lilac-based town with cream shopfronts, dark-purple night accents, pastel-green tulips, taco-shell gold highlights.

### Room map

| # | Room id | Name | Size (tiles) | Teaches | Beats |
|---|---|---|---|---|---|
| 1 | `l1_01` | Crime Scene | 48×18 | Run/jump, camera | Empty taco-shop window, overturned sign, first taco arc. Gina's idle tail flick. |
| 2 | `l1_02` | Taco Alley | 60×18 | Jump buffering, first collectibles | Vaisakh introduction (terrible advice about "the security of a cardboard box"), first tulip tucked behind a bin. |
| 3 | `l1_03` | Laundromat Rooftops | 64×20 | Moving platforms, first enemy | Laundry lines sway; cat sentry dozes and overreacts when landed on. Checkpoint A at exit. |
| 4 | `l1_04` | Shop Interior | 56×22 | Dash, verticality | Dash through a collapsing taco-sign gap; false wall hides tulip #2 and a secret nook; shelves wobble. |
| 5 | `l1_05` | Getaway Lane | 72×18 | Combined movement + 2 enemies | Moving delivery vans, forbidden button first appearance (tease), checkpoint B. |
| 6 | `l1_06` | Rooftop Showdown | 48×20 | Capstone encounter | Getaway Cat boss-lite: three telegraphed attacks, ridiculous reactions, comedic defeat. No secrets in the arena. |

### Checkpoints

- `cp_alley_end` after room 2 — respawn on safe pavement.
- `cp_rooftops_end` after room 3 — respawn beside the laundry line.
- `cp_arena_entry` at room 6 — respawn outside boss arena with boss reset.

Respawn restores tacos collected since the checkpoint? **No** — collected tacos persist; only enemies and moving platforms reset. This avoids punishing exploration.

### Hidden tulips (MVP)

| id | Location | Discovery cue |
|---|---|---|
| `l1_tulip_alley` | Behind stacked taco crates in room 2 | A single pastel-green petal sticks out |
| `l1_tulip_shop` | Behind false pantry wall in room 4 | Shelf rattles when dashed into |

Both tulips are tracked in the save. The cosmetic **"Taco Bandit"** costume unlock ships post-MVP; tulips have no gameplay effect in the MVP.

### Comedy set pieces (MVP)

| id | Trigger | gag | Timing |
|---|---|---|---|
| `gag_box_advice` | Approach Vaisakh in room 2 | He earnestly recommends hiding in a cardboard box; box immediately falls apart | 1.4 s |
| `gag_sign_drop` | First dash in room 4 | "FREE TACOS" sign collapses the instant Gina looks at it | 0.8 s delayed |
| `gag_cat_slip` | Enemy alert in room 3 | Cat slips on a discarded shell, windmills, resets angrily | 1.1 s |
| `gag_forbidden` | Forbidden button pressed in room 5 | A crowd of cats pours from a manhole, stares, leaves | 2.2 s, cooldown 8 s |
| `gag_boss_intro` | Boss arena entry | Getaway Cat trips over its own cape before attacking | 1.6 s |
| `gag_death_*` | Each death | Rotating silly line + 0.9 s ragdoll-ish flop animation | ≤ 1.2 s to respawn |

None of these gate progress; all are skippable by moving on.

### Boss-lite: Getaway Cat

- Arena: room 6, 48×20 tiles, no environmental hazards.
- Health: 4 hits. Telegraph every attack ≥ 0.5 s with a colour flash and pose.
- Attacks: (1) taco-shell toss in an arc, (2) charge across floor with a visible skid, (3) fake-out that stops mid-charge and shrugs.
- Defeat: cape tangles, cats carry it off-screen, taco sack drops.
- No phases, no screen-wide instant kill, no RNG.

### Exit criteria for the MVP level

- A new player finishes without external instructions in ≤ 8 minutes.
- All 12 tacos and 2 tulips are reachable with the shipped moveset, and the level is completable without them.
- No death is caused by a hazard the player could not see.
- Frame rate stays ≥ 60 FPS on the reference desktop browser and ≥ 30 FPS on the reference mid-range phone.
- Every gag fires at most once per visit (no annoying repetition).

## 4. Expansion levels (post-MVP outlines)

| # | Name | New idea | Signature set piece | Comedy hook |
|---|---|---|---|---|
| 2 | Tulip Trouble | Garden hazards, bounce pads | Ridiculous trap lattice of watering cans and pulley daisies | Trap signs that politely warn then fail |
| 3 | Cat Mafia Headquarters | Stealth-ish patrols, lockers | Elevator shaft with absurd corporate cat paperwork | Boss-lite "Accountant Cat" stamps things angrily |
| 4 | Hot Sauce Disaster | Timed hazards, conveyor belts | Factory conveyor with rising sauce and bouncing tacos | Safety poster that is actively wrong |
| 5 | The Final Taco | Multi-phase boss | Giant taco boss with dramatically unfair-looking but fair patterns | Boss takes itself far too seriously |

Each expansion level repeats the room grammar: teach → test → twist → capstone, and adds exactly one new mechanic.

## 5. Anti-patterns to reject

- Hidden platforms that cannot be seen before jumping onto them.
- Combat that requires memorising untelegraphed attacks.
- Long cutscenes that interrupt movement.
- Jokes that require reading a paragraph to land.
- Reusing the same room silhouette with only recoloured tiles.
- Checkpoints placed after a hard segment instead of before it.
