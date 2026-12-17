# AGENTS.md — Gina's Taco Crisis

Instructions for any agent or contributor working in this repository. Read the docs in `docs/` before changing anything.

## 1. Project identity

An original browser-based 2D comedy platformer. A small black cat in a lilac hoodie chases a criminal cat gang to recover her stolen tacos. The goal is **laughter plus genuinely enjoyable gameplay**.

Stack: Phaser 3 (pinned), TypeScript (strict), Vite, HTML/CSS, LocalStorage. Static hosting only. Free/open-source tools; no backend, no paid API, no network dependency at initial release.

## 2. Current phase — FINAL UI + AUDIO IMPLEMENTED (Gate C NOT passed)

Phases 1–3 are complete and approved, including the corrective reachability patch. Phase 4A integrated Gina's original sprite sheets as visual-only animations; the 18×28 collision body and all physics constants are unchanged. Gate C is NOT passed: other art and all audio are not integrated. Do not implement Levels 2–5. Known asset defect: only frame 0 of each provided Gina sheet has artwork; reported, not modified. A stale-checkpoint replay bug was fixed via `planRunStart()`; completed records no longer act as resume points. Phase 4B.1 integrated the sentry cat sprites as visual-only animations; the 28×24 enemy rectangle and all enemy behaviour are unchanged. Sentry artwork uses non-palette colours (reported, not modified). Phase 4B.2 integrated Vaisakh's sprites as visual-only animations; position, interaction radius, dialogue and ComedyDirector rules are unchanged. Vaisakh artwork uses non-palette colours with minor feet/edge anomalies (reported, not modified). Phase 4B.3 integrated the Getaway Cat sprites as visual-only animations; BossState still owns all timing, damage and health, and the 80×64 body is unchanged. Boss artwork is non-palette and broadly symmetric (reported, not modified). Phase 4C.1 integrated modular environment tiles through a visual-only `EnvironmentRenderer`; all collision geometry is unchanged. Environment tiles are non-palette, fully opaque and not seamless (reported, not modified). Phase 4C.2 added parallax background layers and decorative buildings via a visual-only `ParallaxRenderer`; background layers are not seamless and use mirror repetition (reported, not modified). Phase 4C.3 added Shop Interior scenery via a visual-only `InteriorRenderer` confined to room l1_04; collision geometry is unchanged. Interior modular tiles are not seamless (reported, not modified). Phase 4C.4 added rooftop surfaces and props via a visual-only `RooftopRenderer` in rooms l1_03/l1_05; collision geometry is unchanged and the sleeping cat is purely decorative. Rooftop modular tiles are not seamless (reported, not modified). Phase 4C.5 added royal arena scenery via a visual-only `ArenaRenderer` confined to room l1_06; boss mechanics and collision geometry are unchanged. Arena modular tiles are not seamless (reported, not modified).

## 3. Non-negotiables

- Handcrafted pixel art; primary lilac `#C8A2C8`; locked palette in `docs/ART_DIRECTION.md`.
- No AI-generated art, no emoji sprites, no gradients, no generic AI aesthetic.
- No forced romance. Comedy is physical: animation, timing, interaction.
- No copyrighted assets without a recorded licence entry.
- No unnecessary dependencies. No backend. No paid services.
- Free/open-source toolchain only: LibreSprite or Piskel for pixel art, Tiled, Audacity/LMMS; no paid Aseprite licence required.
- Move/jump/dash feel comes before art. Gate A and Gate B must pass first.

## 4. Source of truth

| Document | Authority for |
|---|---|
| `docs/GAME_DESIGN.md` | Vision, pillars, gameplay, MVP scope, success criteria |
| `docs/ART_DIRECTION.md` | Palette, characters, animation, visual rules |
| `docs/ARCHITECTURE.md` | Systems, scene graph, data contracts, config location |
| `docs/LEVEL_DESIGN.md` | Room grammar, Level 1 layout, Tiled object types |
| `docs/ASSET_REQUIREMENTS.md` | Asset inventory, naming, formats, budgets |
| `docs/DEVELOPMENT_ROADMAP.md` | Phases, gates, risks, assumptions |

If docs conflict, stop and ask rather than guessing.

## 5. Architecture reminders

- Internal resolution **480×270**, `Scale.FIT`, `pixelArt: true`, `roundPixels: true`.
- All tuning constants live in `src/config/GameConfig.ts`. Never scatter magic numbers.
- Movement is delta-time based; never frame-count.
- `InputSystem` is the single input authority (keyboard + touch → `InputSnapshot`). Entities never read raw keys. `InputSnapshot` also carries `restartPressed` (R), `resetPressed` (Delete) and `interactPressed` (E / touch USE).
- `LevelScene` (and `SandboxScene`) own their `RunState`; `HUDScene` is read-only via `EventBus`. No gameplay state in HUD.
- Level 1 layout lives in `src/data/LevelData.ts`; `EntityFactory` creates entities from stable-string ids. Unknown types and invalid configs are warned at startup.
- `ComedyDirector` owns gag cooldowns and once-per-visit/run flags; entities call `trigger()` but never implement jokes directly.
- Gags go through `ComedyDirector` + `GagDefinition`, never hard-coded in entities.
- `EntityFactory` maps Tiled object types to classes; unknown types warn at startup.
- `AssetManifest.ts` is the only place runtime asset paths live; `PreloadScene` loads from it.
- Save: `ginas-taco-crisis.v1`, versioned, forward migration, fallback to fresh save with warning; corrupted raw data is preserved under `.corrupt`; no silent deletion, no cloud sync, no per-frame writes.
- Audio: two independent volume buses, gesture unlock, silent fallback.

## 6. Conventions (once code exists)

- TypeScript `strict: true`; no `any` without a comment explaining why.
- `PascalCase` classes/scenes, `camelCase` functions/variables, `SCREAMING_SNAKE` config constants.
- One class per file; filenames match exported class.
- Pure logic in `src/utils/` or `src/state/` with Vitest tests.
- Entity placement is data (Tiled object layer), not hard-coded coordinates.
- Stable string ids (`l1_room03_taco_02`), never array indices — saves depend on them.
- Comment **why**, not what. No commented-out code.

## 7. Workflow rules

1. Read the relevant docs first.
2. Make the smallest change that satisfies the task; do not refactor unrelated code.
3. Respect the current phase and gates: never jump ahead to content before Gate A/B pass.
4. After any change, run the checks in `DEVELOPMENT_ROADMAP.md` Definition of Done.
5. If a change affects tuning, save schema, asset names, or level data, update the corresponding doc in the same change.
6. Install only the explicitly approved Phase 1 pins: phaser@3.90.0, vite@7.3.8, typescript@5.9.3. Do not add other packages without approval.
7. Do not touch assets, save files, or player data unless the task requires it; back up before any destructive operation.

## 8. Do / Don't

**Do:** prototype with rectangles first; profile on a real phone early; keep gags skippable and once-per-visit; telegraph every attack ≥0.5 s; place checkpoints before hard segments; keep tacos on death; use integer scaling only.

**Don't:** add levels 2–5 before Gate D; hard-code input in entities; put gameplay state in HUD; add hidden hazards; write long joke text; use emoji art; add gradients or glow; enable cloud features; delete save data silently.

## 9. Verification expectations

- `npm run typecheck` (or equivalent) passes with strict TS.
- Pure-logic checks for `RunState`, save migration/validation, and gag cooldowns (currently a Node type-strip harness; no Vitest dependency has been approved).
- Manual checklist in `DEVELOPMENT_ROADMAP.md` section 7 for every playable increment.
- 60 FPS desktop, ≥30 FPS mid-range phone, no console errors.

## 10. Approvals and decisions

Pending approvals are listed in `docs/DEVELOPMENT_ROADMAP.md` section 6. Architectural decisions are recorded in `docs/ARCHITECTURE.md` as short ADR-style entries. If an assumption is unapproved, flag it instead of acting on it silently.
