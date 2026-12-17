import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { rooftopTextureKey } from '../config/AssetManifest'
import {
  LATER_ROOFTOP_ROOM,
  PRIMARY_ROOFTOP_ROOM,
  ROOFTOP_PLACEMENTS,
  rooftopGrounds,
  rooftopPlatforms,
} from '../state/RooftopState'

const SHINGLE_TILES = ['shingle-1', 'shingle-2', 'shingle-3', 'shingle-4']
const FLAT_TILES = ['flat-1', 'flat-2', 'flat-3', 'flat-4']
const PARAPET_TILES = ['parapet-1', 'parapet-2', 'parapet-3', 'parapet-4']

export class RooftopRenderer {
  private readonly scene: Phaser.Scene
  private readonly objects: Phaser.GameObjects.GameObject[] = []
  private created = false

  constructor(scene: Phaser.Scene) {
    this.scene = scene
  }

  create(): void {
    // Idempotent: a second create() must not duplicate scenery.
    if (this.created) return
    this.created = true
    const config = GameConfig.rooftop
    const topBand = config.topBandHeight

    for (const room of [PRIMARY_ROOFTOP_ROOM, LATER_ROOFTOP_ROOM]) {
      rooftopGrounds(room).forEach((segment, index) => {
        const topKey = this.texture(room === PRIMARY_ROOFTOP_ROOM ? FLAT_TILES : SHINGLE_TILES, index)
        if (topKey) {
          this.addTile(
            segment.x - segment.width / 2,
            segment.y - segment.height / 2,
            segment.width,
            topBand,
            topKey,
            config.surfaceDepth,
          )
        }
        const fillHeight = segment.height - topBand
        const fillKey = this.texture(SHINGLE_TILES, index + 2)
        if (fillKey && fillHeight > 0) {
          this.addTile(
            segment.x - segment.width / 2,
            segment.y - segment.height / 2 + topBand,
            segment.width,
            fillHeight,
            fillKey,
            config.surfaceDepth,
          )
        }
      })

      if (room !== PRIMARY_ROOFTOP_ROOM) continue
      rooftopPlatforms(room).forEach((platform, index) => {
        const key = this.texture(PARAPET_TILES, index)
        if (!key) return
        this.addTile(
          platform.x - platform.width / 2,
          platform.y - platform.height / 2,
          platform.width,
          platform.height,
          key,
          config.ledgeDepth,
        )
      })
    }

    for (const placement of ROOFTOP_PLACEMENTS) {
      const key = rooftopTextureKey(placement.key)
      if (!this.scene.textures.exists(key)) {
        console.warn(`[RooftopRenderer] ${key} unavailable; skipping placement`)
        continue
      }
      // Floor props sit on their base; wall props hang from their top edge.
      const originY = placement.anchor === 'wall' ? 0 : 1
      this.objects.push(
        this.scene.add
          .image(placement.x, placement.y, key)
          .setOrigin(0.5, originY)
          .setDepth(config.propDepth),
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
      const key = keys[(index + offset) % keys.length]
      const textureKey = rooftopTextureKey(key)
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
