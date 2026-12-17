# Art Direction — Gina's Taco Crisis

## 1. Visual north star

Detailed, handcrafted 2D pixel art. Cute but chaotic. Soft pastel-led, warm and balanced, dark-purple-outlined. Every frame should look like someone spent time on it — deliberate pixels, limited palette, expressive animation.

The reference feeling: a Saturday-morning cartoon drawn in pixels, where the props are as characterful as the cast.

**Approved pastel direction (Phase 4C.2):** the project owner approved a softer, balanced pastel look. Lilac is an accent, not the dominant colour everywhere. Warm beige, dusty pink, muted lavender and natural greens carry the scenery, with soft peach and lavender sunset tones in the sky. Avoid excessive saturation, contrast, bloom and clutter. Characters, collectibles, hazards and platforms must stay clearly distinguishable from backgrounds. Existing character and terrain artwork is not recoloured in this phase.

## 2. Palette (locked)

| Role | Hex | Usage |
|---|---|---|
| Lilac (primary) | `#C8A2C8` | Gina's hoodie, key UI, signage |
| Pale lavender | `#E4D7F2` | Sky far layer, highlights |
| Deep lavender | `#7A5C8F` | Mid shadows, secondary props |
| Cream | `#FFF4DC` | Tile grout, labels, UI panels |
| Dark purple | `#2E1F3A` | Outlines, night sky, text |
| Pastel green | `#A8D8B9` | Tulips, safe markers, secrets |
| Taco shell | `#E8B865` | Tacos, shop signage |
| Lettuce | `#9FD07A` | Filling, garden detail |
| Chili red | `#D96A6A` | Hazard accents, danger telegraph |
| Ink outline | `#1A1220` | 1 px outlines |

Rules: maximum three shades per hue; dithered transitions only; **no gradients**; no anti-aliasing in exports; all pixels on the grid. New colours require an explicit amendment to this table.

### Scenery palette amendment (Phase 4C.2, approved)

These tones apply to backgrounds and buildings only; gameplay palette rows above are unchanged.

| Role | Hex | Usage |
|---|---|---|
| Warm beige | `#E8D8C4` | Shopfront walls, pavement warmth |
| Dusty pink | `#E2B4B8` | Distant rooftops, awning accents |
| Muted lavender | `#B9A7C9` | Skyline silhouettes, shading |
| Natural green | `#8FB89A` | Planter foliage, park hints |
| Soft peach | `#F6D2B4` | Sunset horizon |
| Sunset lavender | `#D9C3E8` | Sky gradient bands (dithered) |

## 3. Pixel and framing rules

- Logical frame **480×270** at 16:9, integer-scaled with `Scale.FIT`, `pixelArt: true`, `roundPixels: true`.
- Tile size 32 px → 15×8.4 tiles visible.
- Sprites are authored at 1× then exported at integer multiples only.
- Player sprite 24×32, body 18×28 anchored at the feet.
- 1 px ink outlines on characters; props use darker-shade outlines rather than pure black where possible.
- Camera: deadzone + gentle look-ahead, smoothed; no rotation, no zoom gimmicks during normal play.

## 4. Character direction

**Gina.** Small black cat, oversized lilac hoodie, cream ear tips, expressive tail. Idle tail flick; run has alternating ear bounce; jump stretches vertically; dash flattens with a lilac trail; death is a comic flop with the hoodie pooling around her. No dialogue — personality is in posture and timing.

**Vaisakh.** Distinct silhouette (rounder, lower, holding a clipboard). Deadpan stance; "advice" animation is a small confident shrug followed by an embarrassed freeze. Never written as a romantic interest.

**Criminal cats.** Silly, overconfident, chunky. Sentry cat's alert pose is deliberately too dramatic; its slip animation is the joke. Defeat is a flail-and-poof, not gore.

**Getaway Cat (MVP capstone).** Oversized cape, tiny hat, enormous confidence. Every telegraph is readable: colour flash + pose hold ≥ 0.5 s. Its trip animation sells the joke before the fight begins.

## 5. Environments

**Level 1 — The Great Taco Robbery.** Lilac dusk town, cream shopfronts, taco-shell gold signage, dark-purple rooftops, pastel-green tulip pots. Rooms: crime scene, alley, laundromat rooftops, taco shop interior, getaway lane, rooftop arena. Each room has a unique silhouette and prop vocabulary; never just a recoloured copy.

**Post-MVP:** Tulip Trouble (pastel-green garden, ridiculous traps), Cat Mafia HQ (dark-purple offices, paper props), Hot Sauce Disaster (chili-red factory, conveyors), The Final Taco (dramatic golden arena).

Foreground decor must never hide hazards. Parallax layers use simple silhouettes, not detailed art, to protect performance.

## 6. Animation principles

- Exaggerate anticipation and follow-through; hold the punch pose 2–3 frames.
- Squash/stretch on landing and dash; never distort the head so far it loses readability.
- Idle loops on all interactive props (signs sway, tulips bob) to make the world feel alive.
- Frame budgets: idle 6@8 fps, run 8@12, dash 4@14, jump/fall 2@6, death 6@10. Full inventory in `ASSET_REQUIREMENTS.md`.
- One new gag per interaction category; gags must animate clearly without text.

## 7. UI art

- 9-slice cream panels with dark-purple 1 px borders and lilac accents.
- Taco counter, tulip icon, dash cooldown ring, key/touch prompts.
- Pixel font (SIL OFL) at integer sizes; no emoji glyphs anywhere.
- HUD is minimal: it must not cover the play space at 480×270.

## 8. Avoid list

Generic AI-generated aesthetics, emoji sprites, excessive gradients, glow filters, realistic shading, romance cues, text-heavy jokes, visual noise that competes with hazards.

## 9. Placeholder-first policy

Development starts with simple coloured rectangles that obey the exact hitboxes and animation timing. Art replaces placeholders only after **Gate A (feel)** and **Gate B (core loop)** pass. This prevents expensive art being redone because movement changed.

## 10. Pipeline and handoff

LibreSprite or Piskel sources in `art/sprites/`, Tiled maps in `maps/tiled/`, audio masters in `audio/source/`. Export scripts produce `public/assets/...` with the naming convention in `ASSET_REQUIREMENTS.md`; `AssetManifest.ts` is the only place runtime paths live. Every third-party asset gets an entry in `docs/ASSET_LEDGER.md`; originals are marked "original". No paid art licence is required.
