# Game Design — Gina's Taco Crisis

## 1. Vision

A small black cat in a lilac hoodie has had her favourite tacos stolen by a criminal cat gang. She chases them through increasingly ridiculous places to get them back.

The primary goal is **to make the player laugh while giving them genuinely enjoyable movement**. Comedy and gameplay are one system: the joke happens because the world reacts to what the player does, not because a paragraph of text was inserted.

**Emotional target:** warm, chaotic, slightly absurd, never mean-spirited. The player should feel clever for finding a secret and amused by how the world misbehaves.

## 2. Design pillars

1. **Movement first.** If running, jumping, and dashing are not satisfying with rectangles on screen, art will not save them.
2. **Physical comedy.** Gags come from animation, timing, reactions and environmental interaction. Text supports; it does not carry the joke.
3. **Readable chaos.** The screen can be busy, but the next thing the player must react to is always visually obvious.
4. **Fair punishment.** Deaths are quick, funny and near where the mistake happened. Never blame the player for something they could not see.
5. **Curiosity pays.** Hidden tulips and secret areas reward a second look, not blind luck.
6. **Small and finished.** One polished level beats five rough ones.

## 3. Core loop

```
Menu → Level 1 → run/jump/dash → collect tacos → find secrets
     → overcome enemy/hazard → checkpoint → capstone encounter → results
     → progress saved to LocalStorage
```

Failure loop: `mistake → funny death animation (≤ 0.9 s) → respawn at last checkpoint → retry immediately`.

## 4. Core gameplay systems

### Movement and feel

| Parameter | Target | Purpose |
|---|---|---|
| Internal resolution | 480×270, 16:9, `Scale.FIT` | Crisp pixels, cheap to render, letterboxed on mobile |
| Tile size | 32 px | 15×8.4 tiles visible |
| Run speed | 200 px/s | Responsive but readable |
| Ground acceleration | 2400 px/s² | Fast start without teleporting |
| Ground friction | 3000 px/s² | Snappy stop |
| Jump velocity | −520 px/s | ~2.5 tile jump |
| Gravity | 1800 px/s² | Snappy arc |
| Max fall speed | 700 px/s | Predictable landings |
| Coyote time | 100 ms | Forgive late jumps |
| Jump buffer | 120 ms | Forgive early jumps |
| Variable jump | release cuts upward velocity | Tap vs hold control |
| Dash speed | 520 px/s | Distinct from run |
| Dash duration | 140 ms | Short, punchy |
| Dash cooldown | 600 ms | Visible via HUD ring |

All movement is **delta-time based**, never frame-counted, so tuning holds at 30 Hz on mobile. These values live only in `src/config/GameConfig.ts`.

### Abilities and interaction

- **Run / jump / variable jump** — the foundation; must feel good before anything else exists.
- **Dash** — horizontal burst, usable in air, one charge with cooldown; cancels cleanly into jump.
- **Taco collectibles** — primary score/progress item; persist across deaths.
- **Hidden tulips** — 2 in the MVP, one of them optional; tracked in save, cosmetic reward ships post-MVP.
- **Moving platforms** — predictable paths, visible motion before the player commits.
- **Enemies** — one MVP type (sentry cat) with exaggerated overreaction; defeat by dash/jump.
- **Checkpoints** — restore position and reset enemies/platforms, but keep collected tacos.
- **Capstone encounter** — a minimal, fully telegraphed "boss-lite" at the end of Level 1.
- **Controls** — keyboard on desktop; on-screen virtual pad on touch devices, in the same input abstraction.

### Comedy mechanics

| Mechanic | MVP? | Notes |
|---|---|---|
| Vaisakh, useless NPC with terrible advice | Yes | One gag in Level 1 |
| Forbidden button summoning a cat crowd | Yes | One restrained gag, cooldown, skippable |
| Exaggerated enemy reactions | Yes | Sentry slip/flail on alert |
| Funny death animations and messages | Yes | Rotating short lines, ≤ 1.2 s to respawn |
| Ridiculous boss attacks | Yes, minimal | Three telegraphed patterns in capstone |
| Unexpected environmental interactions | Partly | Sign collapse + shelf wobble in MVP |
| Secret costumes and Easter eggs | Post-MVP | Tulips are tracked now; costume ships later |

Comedy rules: gags are **event-driven** through a typed event bus and a `ComedyDirector`; each gag has an id, cooldown, and "once per visit" flag; gags never block movement or gate progress; no forced romance; no joke that requires reading a long string.

## 5. Cast

| Character | Role | Design note |
|---|---|---|
| Gina | Player | Small black cat, lilac hoodie, expressive tail and ears; no dialogue |
| Criminal cat gang | Antagonists | Silly, overconfident, physically inept |
| Vaisakh | Useless NPC | Deadpan advice that is obviously wrong; never romantic |
| Getaway Cat | Capstone boss-lite | Trips over own cape; three telegraphed attacks |
| Giant taco boss | Final level, post-MVP | Dramatic, self-important, absurd patterns |

## 6. Audio direction

- Original or properly licensed music; no paid APIs and no third-party tracks without a licence record.
- Music and SFX on **independent volume buses**, persisted in LocalStorage.
- Distinct sounds for jump, land, dash, taco, tulip, enemy hit, enemy defeat, death, checkpoint, button, cat crowd, UI.
- Cartoon, punchy, short SFX; music supports comedy timing rather than drowning it.
- Autoplay policy: audio unlocks on the first user gesture at the start screen; silent graceful fallback.

## 7. MVP definition

**MVP = Level 1 only, complete and polished.** It must stand alone as a finished experience.

**In scope:** input abstraction (keyboard + touch), player movement feel (coyote/buffer/dash), camera and collision, collectible tacos, 2 hidden tulips, 1 secret nook, one moving-platform type, one enemy type, 3 checkpoints, respawn and funny deaths, HUD, settings (music/SFX volumes), versioned save, Vaisakh gag, forbidden-button gag, original or placeholder-final audio, minimal capstone boss-lite, 480×270 scaling, 60 FPS desktop / ≥30 FPS mid-range phone.

**Out of scope for MVP:** levels 2–5, additional enemy variants, multi-phase bosses, secret costumes, Easter-egg hunt depth, localization, cloud saves, analytics, online features, backend, paid services.

**Explicit:** Level 1 is completable without collecting any tulips. Secrets are optional.

## 8. Success criteria

- A new player finishes Level 1 without external instructions in ≤ 8 minutes.
- Movement feel is approved on both keyboard and touch before content production starts (Gate A).
- No death caused by an unseen hazard.
- Save round-trip verified: quit and resume keeps tacos, tulips, checkpoint and settings.
- 5-person informal playtest: at least 4 report the movement as "fun" and at least 3 laugh at a specific gag without prompting.
- Performance target met on reference desktop and mid-range phone.

## 9. Non-goals

No romance subplot, no emoji-based sprites, no gradient-heavy backgrounds, no generic AI-looking art, no endless procedural generation, no monetization, no network dependency at initial release.
