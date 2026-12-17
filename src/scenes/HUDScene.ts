import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { eventBus } from '../systems/EventBus'
import { RunState } from '../state/RunState'
import { cssColor } from '../utils/color'

export class HUDScene extends Phaser.Scene {
  private runState!: RunState
  private readonly unsubscribers: Array<() => void> = []
  private counters!: Phaser.GameObjects.Text
  private deathsText!: Phaser.GameObjects.Text
  private dashBar!: Phaser.GameObjects.Rectangle
  private notification!: Phaser.GameObjects.Text
  private dashReadyAt = 0
  private notificationUntil = 0

  constructor() {
    super(GameConfig.sceneKeys.hud)
  }

  init(data: { runState: RunState }): void {
    this.runState = data.runState
  }

  create(): void {
    this.add
      .rectangle(8, 6, 230, 44, GameConfig.palette.cream, 0.86)
      .setOrigin(0)
      .setStrokeStyle(1, GameConfig.palette.lilac)
      .setScrollFactor(0)
      .setDepth(500)

    if (this.textures.exists('collectible-taco-idle-0')) {
      this.add.image(22, 17, 'collectible-taco-idle-0').setScale(0.5).setDepth(501)
    } else {
      this.add.rectangle(22, 17, 10, 7, GameConfig.palette.tacoShell).setDepth(501)
    }
    if (this.textures.exists('collectible-tulip-idle-0')) {
      this.add.image(22, 34, 'collectible-tulip-idle-0').setScale(0.5).setDepth(501)
    } else {
      this.add.rectangle(22, 34, 8, 10, GameConfig.palette.pastelGreen).setDepth(501)
    }

    this.counters = this.add
      .text(38, 12, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: cssColor(GameConfig.palette.darkPurple),
      })
      .setDepth(501)
    this.deathsText = this.add
      .text(38, 29, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: cssColor(GameConfig.palette.darkPurple),
      })
      .setDepth(501)

    this.add
      .text(150, 13, 'DASH', {
        fontFamily: 'monospace',
        fontSize: '7px',
        color: cssColor(GameConfig.palette.darkPurple),
      })
      .setDepth(501)

    this.add
      .rectangle(150, 27, 60, 4, GameConfig.palette.darkPurple)
      .setOrigin(0, 0.5)
      .setDepth(501)
    this.dashBar = this.add
      .rectangle(150, 27, 60, 4, GameConfig.palette.lilac)
      .setOrigin(0, 0.5)
      .setDepth(502)

    this.notification = this.add
      .text(GameConfig.view.width / 2, 58, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        align: 'center',
        color: cssColor(GameConfig.palette.cream),
        stroke: cssColor(GameConfig.palette.darkPurple),
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(502)

    this.unsubscribers.push(
      eventBus.on('run:dash', ({ readyAt }) => {
        this.dashReadyAt = readyAt
      }),
      eventBus.on('hud:notify', ({ text, tone }) => this.notify(text, tone)),
      eventBus.on('run:death', ({ message }) => this.notify(message, 'bad')),
      eventBus.on('run:checkpoint', () => this.notify('Checkpoint. Obviously.', 'info')),
      eventBus.on('run:complete', () => this.notify('TACO SECURED!', 'good')),
    )

    this.notify('Recover the tacos. Try not to fall.', 'info')

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const unsubscribe of this.unsubscribers) unsubscribe()
      this.unsubscribers.length = 0
    })
  }

  update(time: number): void {
    this.counters.setText(
      `TACOS ${this.runState.tacos.size}/${this.runState.totalTacos}   TULIPS ${this.runState.tulips.size}/${this.runState.totalTulips}`,
    )
    this.deathsText.setText(`DEATHS ${this.runState.deaths}`)

    const remaining = Math.max(0, this.dashReadyAt - time)
    const progress = 1 - Math.min(1, remaining / GameConfig.physics.dashCooldownMs)
    this.dashBar.width = 60 * progress
    this.dashBar.setFillStyle(progress >= 1 ? GameConfig.palette.pastelGreen : GameConfig.palette.lilac)

    if (time > this.notificationUntil) this.notification.setText('')
  }

  private notify(text: string, tone: 'info' | 'good' | 'bad'): void {
    this.notification.setColor(
      tone === 'good'
        ? cssColor(GameConfig.palette.pastelGreen)
        : tone === 'bad'
          ? cssColor(GameConfig.palette.chiliRed)
          : cssColor(GameConfig.palette.cream),
    )
    this.notification.setText(text)
    this.notificationUntil = this.time.now + 1600
  }
}
