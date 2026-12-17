import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { addButton, drawPanel } from '../ui/UiKit'

export class PauseScene extends Phaser.Scene {
  constructor() {
    super(GameConfig.sceneKeys.pause)
  }

  create(): void {
    const { width, height } = GameConfig.view
    const cx = width / 2

    this.add.rectangle(cx, height / 2, width, height, 0x2e1f3a, 0.55)
    drawPanel(this, cx, 132, 220, 168)
    this.add
      .text(cx, 62, 'PAUSED', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#2e1f3a',
      })
      .setOrigin(0.5)

    addButton(this, cx, 96, 'RESUME', () => this.act('resume'))
    addButton(this, cx, 130, 'RESTART', () => this.act('restart'))
    addButton(this, cx, 164, 'SETTINGS', () => {
      this.scene.launch(GameConfig.sceneKeys.settings)
    })
    addButton(this, cx, 198, 'MAIN MENU', () => this.act('menu'))

    this.input.keyboard?.once('keydown-ESC', () => this.act('resume'))
  }

  private act(action: 'resume' | 'restart' | 'menu'): void {
    const level = this.scene.get(GameConfig.sceneKeys.level)
    level.events.emit('game:action', action)
    if (action === 'resume') this.scene.resume(GameConfig.sceneKeys.level)
    this.scene.stop()
  }
}
