import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { SaveSystem } from '../systems/SaveSystem'
import { audio } from '../systems/AudioSystem'
import { hasResumableRun, resolveReducedMotion } from '../state/SettingsState'
import { setReducedMotionOverride, systemPrefersReducedMotion } from '../utils/motion'
import { addButton, addGina, drawBackdrop, drawPanel, UI_COLORS } from '../ui/UiKit'
import { cssColor } from '../utils/color'

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super(GameConfig.sceneKeys.mainMenu)
  }

  create(): void {
    const { width } = GameConfig.view
    const cx = width / 2
    const save = new SaveSystem()
    const settings = save.get().settings

    audio.setVolumes(settings.musicVolume, settings.sfxVolume)
    setReducedMotionOverride(
      resolveReducedMotion(settings.reducedMotion, systemPrefersReducedMotion()) ? true : null,
    )

    const unlock = (): void => {
      audio.unlock()
      audio.startMusic()
      this.input.off('pointerdown', unlock)
      this.input.keyboard?.off('keydown', unlock)
    }
    this.input.on('pointerdown', unlock)
    this.input.keyboard?.on('keydown', unlock)

    drawBackdrop(this)
    drawPanel(this, cx, 62, 320, 58)
    this.add
      .text(cx, 50, "Gina's Taco Crisis", {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: cssColor(UI_COLORS.ink),
      })
      .setOrigin(0.5)
    this.add
      .text(cx, 74, 'A perfectly normal taco emergency.', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: cssColor(GameConfig.palette.deepLavender),
      })
      .setOrigin(0.5)

    addGina(this, 84, 196, 1.2)

    addButton(this, cx, 128, 'PLAY', () => {
      this.scene.start(GameConfig.sceneKeys.level, { mode: 'play' })
    })
    const canContinue = hasResumableRun(save.get().progress[GameConfig.levelId])
    addButton(
      this,
      cx,
      164,
      'CONTINUE',
      () => {
        this.scene.start(GameConfig.sceneKeys.level, { mode: 'continue' })
      },
      168,
      canContinue,
    )
    addButton(this, cx, 200, 'SETTINGS', () => {
      this.scene.launch(GameConfig.sceneKeys.settings)
    })

    if (this.sys.game.device.fullscreen.available) {
      this.add
        .text(width - 6, 6, 'FULLSCREEN', {
          fontFamily: 'monospace',
          fontSize: '7px',
          color: cssColor(GameConfig.palette.cream),
        })
        .setOrigin(1, 0)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          if (this.scale.isFullscreen) this.scale.stopFullscreen()
          else this.scale.startFullscreen()
        })
    }

    // Developer sandbox entry is stripped from production builds.
    if (import.meta.env.DEV) {
      this.add
        .text(width - 6, GameConfig.view.height - 6, 'DEV SANDBOX', {
          fontFamily: 'monospace',
          fontSize: '7px',
          color: cssColor(GameConfig.palette.cream),
        })
        .setOrigin(1, 1)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.scene.start(GameConfig.sceneKeys.sandbox))
    }
  }
}
