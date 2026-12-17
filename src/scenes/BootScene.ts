import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'

export class BootScene extends Phaser.Scene {
  constructor() {
    super(GameConfig.sceneKeys.boot)
  }

  create(): void {
    this.scene.start(GameConfig.sceneKeys.preload)
  }
}
