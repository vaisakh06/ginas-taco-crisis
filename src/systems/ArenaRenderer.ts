import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { ARENA_ASSETS, arenaTextureKey } from '../config/AssetManifest'
import {
  ARENA_PLACEMENTS,
  arenaBounds,
  arenaGrounds,
  arenaTexturesAvailable,
} from '../state/ArenaState'

const STONE_TILES = ['stone-brick', 'stone-cracked']
const LEDGE_TILES = ['ledge-gold-1', 'ledge-stone', 'ledge-gold-2']

export class ArenaRenderer {
  private readonly scene: Phaser.Scene
  private readonly objects: Phaser.GameObjects.GameObject[] = []
  private created = false

  constructor(scene: Phaser.Scene) {
    this.scene = scene
  }

  create(): void {
    if (this.created) return
    this.created = true
    const config = GameConfig.arena
    const bounds = arenaBounds()

    const available = new Set(
      Object.values(ARENA_ASSETS)
        .map((def) => arenaTextureKey(def.key))
        .filter((key) => this.scene.textures.exists(key)),
    )
    if (!arenaTexturesAvailable(available)) {
      console.warn('[ArenaRenderer] some arena textures unavailable; using fallbacks')
    }

    arenaGrounds().forEach((segment, index) => {
      const left = segment.x - segment.width / 2
      const top = segment.y - segment.height / 2
      const surfaceKey = this.texture(STONE_TILES, index)
      if (surfaceKey) {
        this.addTile(left, top, segment.width, GameConfig.environment.groundTopHeight, surfaceKey, config.surfaceDepth)
      }
      const fillKey = this.texture(STONE_TILES, index + 1)
      const fillHeight = segment.height - GameConfig.environment.groundTopHeight
      if (fillKey && fillHeight > 0) {
        this.addTile(
          left,
          top + GameConfig.environment.groundTopHeight,
          segment.width,
          fillHeight,
          fillKey,
          config.surfaceDepth,
        )
      }
      const carpetKey = this.texture(['royal-carpet'], index)
      if (carpetKey) {
        // Carpet sits on the walkable surface but below props and entities.
        this.addTile(left, top, segment.width, 6, carpetKey, config.carpetDepth)
      }
    })

    // Gold baseboard trim along the whole arena floor.
    const ledgeKey = this.texture(LEDGE_TILES, 0)
    if (ledgeKey) {
      this.addTile(bounds.startX, 240, bounds.width, 6, ledgeKey, config.carpetDepth)
    }

    for (const placement of ARENA_PLACEMENTS) {
      const key = arenaTextureKey(placement.key)
      if (!this.scene.textures.exists(key)) {
        console.warn(`[ArenaRenderer] ${key} unavailable; skipping placement`)
        continue
      }
      const originY = placement.anchor === 'wall' ? 0 : 1
      this.objects.push(
        this.scene.add
          .image(placement.x, placement.y, key)
          .setOrigin(0.5, originY)
          .setDepth(placement.backdrop ? config.backdropDepth : config.propDepth),
      )
    }
  }

  destroy(): void {
    for (const object of this.objects) object.destroy()
    this.objects.length = 0
    this.created = false
  }

  get objectCount(): number {
    return this.objects.length
  }

  private texture(keys: string[], index: number): string | null {
    for (let offset = 0; offset < keys.length; offset += 1) {
      const textureKey = arenaTextureKey(keys[(index + offset) % keys.length])
      if (this.scene.textures.exists(textureKey)) return textureKey
    }
    return null
  }

  private addTile(
    x: number,
    y: number,
    width: number,
    height: number,
    textureKey: string,
    depth: number,
  ): Phaser.GameObjects.TileSprite {
    const tile = this.scene.add
      .tileSprite(x, y, width, height, textureKey)
      .setOrigin(0, 0)
      .setDepth(depth)
    this.objects.push(tile)
    return tile
  }
}
