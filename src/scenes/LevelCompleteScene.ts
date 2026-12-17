import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { CompletionSummary, formatTime } from '../state/CompletionSummary'
import { SaveSystem } from '../systems/SaveSystem'
import { audio, playSfx } from '../systems/AudioSystem'
import { prefersReducedMotion } from '../utils/motion'
import { addButton, addGina, drawBackdrop, drawPanel, UI_COLORS } from '../ui/UiKit'
import { cssColor } from '../utils/color'

export class LevelCompleteScene extends Phaser.Scene {
  private summary: CompletionSummary | null = null

  constructor() {
    super(GameConfig.sceneKeys.levelComplete)
  }

  init(data: { summary?: CompletionSummary }): void {
    this.summary = data.summary ?? null
  }

  create(): void {
    const { width, height } = GameConfig.view
    const cx = width / 2
    const summary = this.summary

    drawBackdrop(this)
    drawPanel(this, cx, 122, 340, 190)
    addGina(this, width - 62, 196, 1.1)

    this.add
      .text(cx, 46, 'TACO-RIFFIC, GINA!', {
        fontFamily: 'monospace',
        fontSize: '15px',
        color: cssColor(UI_COLORS.ink),
      })
      .setOrigin(0.5)
    this.add
      .text(cx, 62, 'You saved the tacos!', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: cssColor(GameConfig.palette.deepLavender),
      })
      .setOrigin(0.5)

    const lines = [
      `Tacos recovered:   ${summary?.tacos ?? 0}/${summary?.totalTacos ?? 0}`,
      `Tulips discovered: ${summary?.tulips ?? 0}/${summary?.totalTulips ?? 0}`,
      `Deaths:            ${summary?.deaths ?? 0}`,
      `Completion time:   ${formatTime(summary?.timeMs ?? 0)}`,
    ]
    this.add
      .text(cx, 100, lines.join('\n'), {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: cssColor(UI_COLORS.ink),
        align: 'left',
        lineSpacing: 5,
      })
      .setOrigin(0.5)

    addButton(this, cx, 166, 'REPLAY', () => {
      const save = new SaveSystem()
      save.update((draft) => {
        delete draft.progress[GameConfig.levelId]
      })
      this.scene.start(GameConfig.sceneKeys.level, { mode: 'replay' })
    })
    addButton(this, cx, 200, 'MAIN MENU', () => {
      this.scene.start(GameConfig.sceneKeys.mainMenu)
    })

    playSfx('victory')
    this.addConfetti()
    void height
    void audio
  }

  private addConfetti(): void {
    if (prefersReducedMotion()) return
    const textureKey = 'confetti-pixel'
    if (!this.textures.exists(textureKey)) {
      const graphics = this.add.graphics()
      graphics.fillStyle(0xffffff, 1)
      graphics.fillRect(0, 0, 2, 2)
      graphics.generateTexture(textureKey, 2, 2)
      graphics.destroy()
    }
    const { width } = GameConfig.view
    const emitter = this.add.particles(0, 0, textureKey, {
      x: { min: 0, max: width },
      y: -4,
      speedX: { min: -20, max: 20 },
      speedY: { min: 30, max: 70 },
      lifespan: 2500,
      quantity: 2,
      frequency: GameConfig.visual.confettiFrequencyMs,
      tint: [UI_COLORS.lilac, UI_COLORS.cream, UI_COLORS.gold, UI_COLORS.pink],
    })
    emitter.setDepth(10)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => emitter.destroy())
  }
}
