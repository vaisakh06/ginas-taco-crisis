import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { EntityDef } from '../data/LevelData'
import { cssColor } from '../utils/color'
import { prefersReducedMotion } from '../utils/motion'
import { withinRadius } from '../utils/interactions'

export class ForbiddenButton {
  readonly x: number
  readonly y: number
  readonly warning = 'DO NOT PRESS. Seriously.'
  private readonly gameObject: Phaser.GameObjects.Rectangle
  private readonly prompt: Phaser.GameObjects.Text

  constructor(scene: Phaser.Scene, def: EntityDef) {
    this.x = def.x
    this.y = def.y
    this.gameObject = scene.add
      .rectangle(def.x, def.y, 24, 16, GameConfig.palette.chiliRed)
      .setStrokeStyle(1, GameConfig.palette.ink)
    scene.add
      .text(def.x, def.y - 18, this.warning, {
        fontFamily: 'monospace',
        fontSize: '6px',
        color: cssColor(GameConfig.palette.cream),
      })
      .setOrigin(0.5)

    this.prompt = scene.add
      .text(def.x, def.y - 30, '[E/USE] press?', {
        fontFamily: 'monospace',
        fontSize: '6px',
        color: cssColor(GameConfig.palette.cream),
        stroke: cssColor(GameConfig.palette.darkPurple),
        strokeThickness: 1,
      })
      .setOrigin(0.5)
      .setVisible(false)
  }

  isNear(x: number, y: number): boolean {
    return withinRadius(this.x - x, this.y - y, GameConfig.interaction.buttonRadius)
  }

  setPromptVisible(visible: boolean): void {
    this.prompt.setVisible(visible)
  }

  press(scene: Phaser.Scene): void {
    if (prefersReducedMotion()) return
    scene.tweens.killTweensOf(this.gameObject)
    scene.tweens.add({
      targets: this.gameObject,
      scaleY: 0.4,
      duration: 90,
      yoyo: true,
    })
  }
}
