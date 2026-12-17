import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { LEVEL_1 } from '../data/LevelData'
import { CreatedEntities } from './EntityFactory'
import {
  decorForOutdoorRooms,
  movingPlatformVisualX,
  pickTile,
  tilesForRoom,
} from '../state/EnvironmentTileState'

export class EnvironmentRenderer {
  private readonly scene: Phaser.Scene
  private readonly entities: CreatedEntities
  private readonly objects: Phaser.GameObjects.GameObject[] = []
  private readonly movingVisuals: Array<Phaser.GameObjects.TileSprite | null> = []

  constructor(scene: Phaser.Scene, entities: CreatedEntities) {
    this.scene = scene
    this.entities = entities
  }

  create(): void {
    const env = GameConfig.environment
    const groundDefs = LEVEL_1.entities.filter((item) => item.type === 'ground')
    const platformDefs = LEVEL_1.entities.filter((item) => item.type === 'platform')
    // Parallel arrays are an implicit contract with EntityFactory; fail loudly
    // instead of silently desyncing visuals from collision if it ever changes.
    if (groundDefs.length !== this.entities.grounds.length || platformDefs.length !== this.entities.platforms.length) {
      console.warn('[EnvironmentRenderer] entity/visual count mismatch; using graybox')
      return
    }

    groundDefs.forEach((def, index) => {
      const tiles = tilesForRoom(def.room)
      const height = def.height ?? 24
      const width = def.width ?? 32
      const topHeight = Math.min(env.groundTopHeight, height)
      const fillHeight = height - topHeight
      const top = this.addTile(
        def.x,
        def.y - height / 2 + topHeight / 2,
        width,
        topHeight,
        pickTile(tiles.top, index),
        env.depthGround,
      )
      const fillKey = pickTile(tiles.fill, index)
      const fill =
        fillHeight > 0 && fillKey
          ? this.addTile(def.x, def.y + topHeight / 2, width, fillHeight, fillKey, env.depthGround)
          : null
      if (!top) return
      this.entities.grounds[index].setVisible(false)
      // Fill the band the missing fill texture would have covered so the
      // graybox does not peek out from under a drawn top row.
      if (!fill && fillHeight > 0) {
        this.objects.push(
          this.scene.add
            .rectangle(def.x, def.y + topHeight / 2, width, fillHeight, GameConfig.palette.pastelGreen)
            .setDepth(env.depthGround),
        )
      }
    })

    platformDefs.forEach((def, index) => {
      const visual = this.addTile(
        def.x,
        def.y,
        def.width ?? 96,
        def.height ?? 12,
        pickTile(tilesForRoom(def.room).platform, index),
        env.depthPlatform,
      )
      if (visual) this.entities.platforms[index].setVisible(false)
    })

    for (const platform of this.entities.movingPlatforms) {
      const visual = this.addTile(
        platform.gameObject.x,
        platform.gameObject.y,
        platform.gameObject.width,
        platform.gameObject.height,
        pickTile(tilesForRoom(platform.room).platform, this.movingVisuals.length + 3),
        env.depthMovingPlatform,
      )
      if (visual) platform.gameObject.setVisible(false)
      this.movingVisuals.push(visual)
    }

    for (const placement of decorForOutdoorRooms()) {
      if (!this.scene.textures.exists(placement.key)) {
        console.warn(`[EnvironmentRenderer] ${placement.key} unavailable; skipped decoration`)
        continue
      }
      this.objects.push(
        this.scene.add.image(placement.x, placement.y, placement.key).setDepth(env.depthDecor),
      )
    }
  }

  update(): void {
    this.entities.movingPlatforms.forEach((platform, index) => {
      const visual = this.movingVisuals[index]
      if (!visual) return
      visual.x = movingPlatformVisualX(platform.gameObject.x)
      visual.y = platform.gameObject.y
    })
  }

  destroy(): void {
    for (const object of this.objects) object.destroy()
    this.objects.length = 0
    for (const visual of this.movingVisuals) visual?.destroy()
    this.movingVisuals.length = 0
    for (const rectangle of this.entities.grounds) rectangle.setVisible(true)
    for (const rectangle of this.entities.platforms) rectangle.setVisible(true)
    for (const platform of this.entities.movingPlatforms) platform.gameObject.setVisible(true)
  }

  get objectCount(): number {
    return this.objects.length + this.movingVisuals.length
  }

  private addTile(
    x: number,
    y: number,
    width: number,
    height: number,
    key: string,
    depth: number,
  ): Phaser.GameObjects.TileSprite | null {
    if (!key || !this.scene.textures.exists(key)) {
      console.warn(`[EnvironmentRenderer] ${key || 'tile'} unavailable; using graybox`)
      return null
    }
    const tile = this.scene.add.tileSprite(x, y, width, height, key).setDepth(depth)
    this.objects.push(tile)
    return tile
  }
}
