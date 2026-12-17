import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { collectibleTextureKey } from '../config/AssetManifest'
import { playEffect } from '../systems/Effects'
import { playSfx } from '../systems/AudioSystem'

export class Checkpoint {
  private active = false
  private readonly scene: Phaser.Scene
  private readonly visual: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle

  constructor(
    readonly id: string,
    readonly x: number,
    readonly y: number,
    scene: Phaser.Scene,
  ) {
    this.scene = scene
    const inactive = collectibleTextureKey('checkpoint-inactive')
    const active = collectibleTextureKey('checkpoint-active')

    if (scene.textures.exists(inactive) && scene.textures.exists(active)) {
      this.visual = scene.add
        .image(x, y + GameConfig.visual.checkpointFeetOffsetY, inactive)
        .setOrigin(0.5, 1)
        .setScale(GameConfig.visual.collectibleScale)
    } else {
      // Original graybox fallback.
      this.visual = scene.add
        .rectangle(x + 5, y - 8, 10, 8, GameConfig.palette.deepLavender)
        .setStrokeStyle(1, GameConfig.palette.cream)
      scene.add.rectangle(x, y + 2, 3, 28, GameConfig.palette.cream)
    }
  }

  activate(): boolean {
    if (this.active) return false
    this.active = true
    if (this.visual instanceof Phaser.GameObjects.Image) {
      this.visual.setTexture(collectibleTextureKey('checkpoint-active'))
    } else {
      this.visual.setFillStyle(GameConfig.palette.lilac)
    }
    playEffect(this.scene, 'checkpoint', this.x, this.y - 8)
    playSfx('checkpoint')
    return true
  }
}
