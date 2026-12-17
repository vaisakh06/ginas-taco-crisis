import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { cssColor } from '../utils/color'

export class CameraSystem {
  private readonly camera: Phaser.Cameras.Scene2D.Camera

  constructor(scene: Phaser.Scene, worldWidth: number, worldHeight: number) {
    this.camera = scene.cameras.main
    this.camera.setBackgroundColor(cssColor(GameConfig.palette.deepLavender))
    this.camera.setBounds(0, 0, worldWidth, worldHeight)
  }

  follow(target: Phaser.GameObjects.GameObject): void {
    this.camera.startFollow(target, true, 0.12, 0.12)
    this.camera.setDeadzone(80, 60)
  }
}
