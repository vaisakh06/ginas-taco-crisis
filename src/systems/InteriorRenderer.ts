import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { interiorTextureKey } from '../config/AssetManifest'
import {
  INTERIOR_EDGE_STRIPS_PER_SIDE,
  INTERIOR_PLACEMENTS,
  INTERIOR_WALL_DETAIL_POSITIONS,
  floorSegments,
  pickInteriorTile,
  shopBounds,
  shopPlatforms,
} from '../state/InteriorState'

const WALL_TILES = ['wall-1', 'wall-2', 'wall-3']
const FLOOR_TILES = ['floor-1', 'floor-2', 'floor-3', 'floor-4', 'floor-5']
const LEDGE_TILES = ['ledge-1', 'ledge-2', 'ledge-3']

export class InteriorRenderer {
  private readonly scene: Phaser.Scene
  private readonly objects: Phaser.GameObjects.GameObject[] = []

  constructor(scene: Phaser.Scene) {
    this.scene = scene
  }

  create(): void {
    const bounds = shopBounds()
    const interior = GameConfig.interior
    const stripWidth = interior.edgeFadeWidth / INTERIOR_EDGE_STRIPS_PER_SIDE

    const wallAsset = this.firstAvailable(WALL_TILES)
    if (wallAsset) {
      const wallKey = interiorTextureKey(wallAsset)
      const inset = interior.edgeFadeWidth
      this.addTile(bounds.startX + inset, 0, bounds.width - inset * 2, interior.wallBottomY, wallKey, interior.wallDepth)

      // Stepped alpha strips soften the room boundary instead of a hard cut.
      for (let step = 0; step < INTERIOR_EDGE_STRIPS_PER_SIDE; step += 1) {
        const alpha = ((step + 1) / INTERIOR_EDGE_STRIPS_PER_SIDE) * 0.8
        this.addTile(
          bounds.startX + step * stripWidth,
          0,
          stripWidth,
          interior.wallBottomY,
          wallKey,
          interior.wallDepth + 1,
        ).setAlpha(alpha)
        this.addTile(
          bounds.endX - (step + 1) * stripWidth,
          0,
          stripWidth,
          interior.wallBottomY,
          wallKey,
          interior.wallDepth + 1,
        ).setAlpha(alpha)
      }

      for (const position of INTERIOR_WALL_DETAIL_POSITIONS) {
        const detailAsset = this.firstAvailable(['wall-detail-2', 'wall-detail-1'])
        if (detailAsset) this.addImage(detailAsset, position.x, position.y, interior.wallDepth + 1)
      }
    } else {
      console.warn('[InteriorRenderer] wall textures unavailable; keeping outdoor background')
    }

    const floorTiles = this.available(FLOOR_TILES)
    floorSegments().forEach((segment, index) => {
      const assetKey = pickInteriorTile(floorTiles, index)
      if (!assetKey) return
      const key = interiorTextureKey(assetKey)
      this.addTile(
        segment.x - segment.width / 2,
        interior.floorTopY,
        segment.width,
        interior.floorHeight,
        key,
        interior.floorDepth,
      )
    })

    const ledgeTiles = this.available(LEDGE_TILES)
    shopPlatforms().forEach((platform, index) => {
      const assetKey = pickInteriorTile(ledgeTiles, index)
      if (!assetKey) return
      const key = interiorTextureKey(assetKey)
      this.addTile(
        platform.x - platform.width / 2,
        platform.y - platform.height / 2,
        platform.width,
        platform.height,
        key,
        interior.ledgeDepth,
      )
    })

    for (const placement of INTERIOR_PLACEMENTS) {
      const key = interiorTextureKey(placement.key)
      if (!this.scene.textures.exists(key)) {
        console.warn(`[InteriorRenderer] ${key} unavailable; skipping placement`)
        continue
      }
      this.objects.push(
        this.scene.add
          .image(placement.x, placement.y, key)
          .setOrigin(0.5, 1)
          .setDepth(interior.propDepth),
      )
    }
  }

  destroy(): void {
    for (const object of this.objects) object.destroy()
    this.objects.length = 0
  }

  get objectCount(): number {
    return this.objects.length
  }

  private available(keys: string[]): string[] {
    return keys.filter((key) => this.scene.textures.exists(interiorTextureKey(key)))
  }

  private firstAvailable(keys: string[]): string | null {
    return this.available(keys)[0] ?? null
  }

  private addImage(assetKey: string, x: number, y: number, depth: number): Phaser.GameObjects.Image {
    const image = this.scene.add.image(x, y, interiorTextureKey(assetKey)).setDepth(depth)
    this.objects.push(image)
    return image
  }

  private addTile(
    x: number,
    y: number,
    width: number,
    height: number,
    textureKey: string,
    depth: number,
  ): Phaser.GameObjects.TileSprite {
    const tile = this.scene.add.tileSprite(x, y, width, height, textureKey).setOrigin(0, 0).setDepth(depth)
    this.objects.push(tile)
    return tile
  }
}
