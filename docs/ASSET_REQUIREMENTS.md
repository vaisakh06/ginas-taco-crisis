# Asset Requirements — Gina's Taco Crisis

All assets are **handcrafted and original** or come from clearly licensed open sources. No AI-generated art, no emoji sprites, no copyrighted material without a recorded permission.

## 1. Toolchain (free / open-source only)

| Purpose | Tool | Notes |
|---|---|---|
| Pixel art & animation | LibreSprite or Piskel | Both free/open-source; keep editable sources in `art/sprites/` |
| Tilemaps & object layers | Tiled | Maps saved as JSON in `maps/tiled/` |
| Audio editing | Audacity | Source WAV/FLAC kept in `audio/source/` |
| Music composition | LMMS | Original tracks only; export OGG |
| SFX generation | SFXR-compatible open tool | Generated sounds are original; export WAV then OGG |
| Fonts | SIL OFL fonts | License text committed beside font files |

Nothing here requires a paid subscription or a hosted API.

## 2. Directory layout

```
art/sprites/           # editable sources (LibreSprite/Piskel, not shipped)
maps/tiled/            # editable maps (not shipped)
audio/source/          # WAV/FLAC masters (not shipped)
public/assets/
  images/              # exported PNG atlases + tilesets + JSON metadata
  audio/music/         # OGG loops
  audio/sfx/           # OGG one-shots
  fonts/               # WOFF2 + OFL.txt
```

Runtime assets are referenced through `src/config/AssetManifest.ts` only. Never hard-code a path in a scene or entity.

## 3. Palette contract (locked)

| Role | Hex | Usage |
|---|---|---|
| Lilac (primary) | `#C8A2C8` | Hoodie, key UI accents, signage |
| Pale lavender | `#E4D7F2` | Highlights, sky far layer |
| Deep lavender | `#7A5C8F` | Mid shadows, secondary props |
| Cream | `#FFF4DC` | Tile grout, labels, UI panels |
| Dark purple | `#2E1F3A` | Outlines, night sky, text |
| Pastel green | `#A8D8B9` | Tulips, safe markers, secrets |
| Taco shell | `#E8B865` | Tacos, shop signage |
| Lettuce | `#9FD07A` | Taco filling, garden detail |
| Chili red | `#D96A6A` | Hazard accents, danger telegraph |
| Ink outline | `#1A1220` | 1 px outlines |

Rules: max **three shades per hue**, dithered transitions only, no gradients, no anti-aliasing in exported sprites, all pixels on the grid. Any new colour needs an explicit palette amendment.

## 4. Sprite specifications

Logical frame 480×270; tile size 32 px. Player sprite 24×32 with an 18×28 collision body centred at the feet.

| Asset id | Canvas / frame | Frames (animation @ fps) | Notes |
|---|---|---|---|
| `player_lilac` | 24×32 cells, atlas ≤ 2048² | idle 6@8, run 8@12, jump 2@6, fall 2@6, dash 4@14, hurt 2@10, death 6@10 | Tail and hoodie hem must animate independently of body |
| `player_costume_bandit` | same geometry | same frame counts | Post-MVP cosmetic unlock; do not produce for MVP |
| `enemy_cat_sentry` | 32×24 | idle 4@6, patrol 6@8, alert 3@10, slip 5@12, defeat 4@10 | Exaggerated squash/stretch |
| `enemy_cat_clerk` | 32×24 | idle 4@6, flail 5@12, defeat 4@10 | Post-MVP |
| `taco_collectible` | 16×16 | spin/bob 6@8 | Gold shell, green lettuce, red accent |
| `tulip_hidden` | 16×24 | sway 4@6 | Slightly glowing on discovery |
| `moving_platform` | 64×16 | 2-frame wobble | One-way flag from Tiled |
| `checkpoint` | 16×32 | idle 4@6, activate 5@10 | Lilac flag with cream trim |
| `npc_vaisakh` | 24×32 | idle 4@6, advise 4@8, embarrassed 4@8 | Distinct silhouette, no romance |
| `forbidden_button` | 24×16 | idle 2, pressed 3@12 | Oversized, obviously suspicious |
| `boss_getaway_cat` | 96×80 | idle 4@6, telegraph 3@8, charge 4@12, trip 5@10, defeat 6@8 | Three attacks only |
| `ui_atlas` | 9-slice panels + icons | static | Taco counter, tulip icon, dash ring, key prompts |

Phase 4C.5 supplied arena assets (`public/assets/arena/`): 42 PNGs (11 modular 32×32 tiles for stone, royal carpet/diamond, gold ledges and walls, plus 31 props including the throne arch, pillars, banners, braziers, treasure, crates, fences, lamps and greenery) described by `manifest.json`. All 42 match their declared dimensions and are non-empty with clean transparency; modular tiles are not seamless (100% edge mismatch). Non-palette colours reported; files not modified.

Phase 4C.4 supplied rooftop assets (`public/assets/rooftop/`): 43 PNGs (16 modular 32×32 tiles for shingles, flat concrete, brick and parapets, plus 27 props including water towers, roof access, chimneys, vents, laundry lines, railings, planters, benches and a sleeping cat) described by `manifest.json`. All 43 match their declared dimensions and are non-empty with clean transparency; modular tiles are not seamless (100% edge mismatch). Non-palette colours reported; files not modified.

Phase 4C.3 supplied interior assets (`public/assets/interior/`): 42 PNGs (16 modular 32×32 tiles for walls, wall details, floors and ledges, plus 26 props such as counter, stove, fridge, shelves, menu, posters, booth, plants and lamps) described by `manifest.json`. All 42 match their declared dimensions and are non-empty with clean transparency; modular tiles are not seamless (100% edge mismatch). Non-palette colours reported; files not modified.

Phase 4C.2 supplied background assets (`public/assets/backgrounds/`): sky 480×270 (RGB, fully opaque), four skyline/cloud layers 405 px wide with clean transparency and 97–100% horizontal edge mismatch (not seamless), and seven buildings (74–90 px tall) with transparent backgrounds. All 12 match the manifest dimensions and are non-empty; mirror-repeat is used for the non-seamless layers. Non-palette colours reported; files not modified.

Phase 4C.1 supplied environment assets (`public/assets/environment/`): 50 PNGs (terrain tiles, platform art, props) plus a 256×160 combined atlas, described by `manifest.json`. All 50 images match their declared dimensions and are non-empty; the atlas uses 32×32 cells with 8 columns and 33 occupied cells. Tiles are **not seamless** (neighbouring edges mismatch ~100%), are fully opaque, and use many non-palette colours; the artwork was reported, not modified.

Phase 4B.3 supplied boss sheets (`public/assets/sprites/boss/`): idle 4, warning 3, toss 4, charge 6, fakeout 4, recovery 4, defeat 6, all 64×64 with feet row 57. All 31 frames are non-empty with no partial alpha or clipping, and the manifest is consistent. The artwork uses non-palette colours and is broadly symmetric/front-facing with no left/right variants — reported without modifying the supplied files.

Phase 4B.2 supplied Vaisakh sheets (`public/assets/sprites/vaisakh/`): idle 4 frames, talk 6, think 4, shrug 3, happy 4, all 48×48. All 21 frames are non-empty with no partial alpha and the manifest is consistent. Feet rows vary 40–42 (manifest declares 41), `think` frame 3 touches the right edge, and the artwork uses non-palette colours — all reported without modifying the supplied files.

Phase 4B.1 supplied sentry sheets (`public/assets/sprites/sentry/`): idle 4 frames, patrol 6, alert 3, defeat 4, all 48×48 with feet row 41. All 17 frames are non-empty and unclipped, and the manifest is consistent. The artwork uses many colours outside the locked palette; this was reported and the supplied files were not modified.

Props for Level 1: shop window, awning, crate stack, bin, laundry line + sheets, delivery van, "FREE TACOS" sign, manhole, taco-shell litter. All authored on the 32 px grid with the locked palette.

## 5. Tilemap asset requirements

- Tileset `tileset_town.png`: 32 px cells, ≤ 64 tiles for MVP, exported with margins/spacing 0.
- Tiled JSON must include: named layers from `docs/LEVEL_DESIGN.md`, object layer `objects`, and custom properties exactly matching the object-type table.
- No embedded external image paths; the tileset image is referenced via `AssetManifest.ts`.
- Collision geometry must be tile-aligned; one-way platforms live only on `oneway`.

## 6. Audio inventory

| id | Type | Length | Format | Notes |
|---|---|---|---|---|
| `music_town` | Music loop | 60–90 s | OGG 128 kbps | Lilac, playful, loop point documented in `audio/source/loops.txt` |
| `music_finale_sting` | Music sting | 4–8 s | OGG | Boss entry only |
| `sfx_jump` | One-shot | ≤ 0.2 s | OGG | Distinct from land |
| `sfx_land` | One-shot | ≤ 0.15 s | OGG | Soft thud |
| `sfx_dash` | One-shot | ≤ 0.3 s | OGG | Whoosh |
| `sfx_taco` | One-shot | ≤ 0.3 s | OGG | Bright chime |
| `sfx_tulip` | One-shot | ≤ 0.4 s | OGG | Secret sparkle |
| `sfx_enemy_hit` | One-shot | ≤ 0.25 s | OGG | Cartoon bonk |
| `sfx_enemy_defeat` | One-shot | ≤ 0.5 s | OGG | Flail + poof |
| `sfx_death` | One-shot | ≤ 0.6 s | OGG | Comedic wobble |
| `sfx_checkpoint` | One-shot | ≤ 0.5 s | OGG | Rising chirp |
| `sfx_button` | One-shot | ≤ 0.3 s | OGG | Absurdly dramatic click |
| `sfx_catcrowd` | One-shot | ≤ 1.5 s | OGG | Many tiny meows, layered |
| `sfx_ui` | One-shot | ≤ 0.15 s | OGG | Menu blip |

Defaults: music 0.6, SFX 0.8, both persisted in LocalStorage and adjustable independently. No copyrighted samples, no paid libraries.

## 7. Fonts

- UI/heading: **Silkscreen** (SIL OFL 1.1) or equivalent OFL pixel font, committed as WOFF2 with `OFL.txt`.
- Body text: system UI stack; no webfont download at runtime.
- Do not rely on emoji glyphs for any in-game icon.

## 8. Naming convention

`<category>-<subject>-<variant>-<w>x<h>.<ext>` — e.g. `player-lilac-dash-24x32.png`, `tileset-town-32x32.png`, `sfx-taco.ogg`. Asset ids in `AssetManifest.ts` use dot notation: `player.lilac`, `sfx.taco`.

## 9. Acceptance checklist per asset

- [ ] Pixel grid aligned; exported at integer scale; no anti-aliasing.
- [ ] Uses only the locked palette (or an approved amendment).
- [ ] Pivot/anchor documented (player anchored at feet).
- [ ] Frame counts and fps match this document.
- [ ] Source file committed (`art/sprites`, `audio/source`, `maps/tiled`).
- [ ] Licence/attribution recorded in `docs/ASSET_LEDGER.md` (create when first third-party asset is added; originals marked "original").
- [ ] Registered in `AssetManifest.ts` and loaded by `PreloadScene`.
- [ ] Renders correctly at 1× and 2× integer scaling.

## 10. Budgets

- Initial download target ≤ 8 MB total (excluding engine bundle).
- Any single atlas ≤ 2048×2048.
- No more than 4 music tracks at release.
- Asset load must complete without blocking the main menu past 3 s on a normal connection.
