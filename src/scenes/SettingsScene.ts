import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { SaveSystem } from '../systems/SaveSystem'
import { audio } from '../systems/AudioSystem'
import { resolveReducedMotion, stepVolume, VOLUME_STEP } from '../state/SettingsState'
import { setReducedMotionOverride, systemPrefersReducedMotion } from '../utils/motion'
import { addButton, drawPanel } from '../ui/UiKit'
import { cssColor } from '../utils/color'

export class SettingsScene extends Phaser.Scene {
  private save!: SaveSystem
  private musicText!: Phaser.GameObjects.Text
  private sfxText!: Phaser.GameObjects.Text
  private motionText!: Phaser.GameObjects.Text

  constructor() {
    super(GameConfig.sceneKeys.settings)
  }

  create(): void {
    const { width, height } = GameConfig.view
    const cx = width / 2
    this.save = new SaveSystem()

    this.add.rectangle(cx, height / 2, width, height, 0x2e1f3a, 0.6)
    drawPanel(this, cx, 130, 260, 176)
    this.add
      .text(cx, 56, 'SETTINGS', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: cssColor(GameConfig.palette.darkPurple),
      })
      .setOrigin(0.5)

    this.musicText = this.addRow(cx, 90, 'MUSIC', () => this.change('musicVolume', -VOLUME_STEP), () => this.change('musicVolume', VOLUME_STEP))
    this.sfxText = this.addRow(cx, 122, 'SFX', () => this.change('sfxVolume', -VOLUME_STEP), () => this.change('sfxVolume', VOLUME_STEP))
    this.motionText = this.addRow(cx, 154, 'MOTION', () => this.toggleMotion(), () => this.toggleMotion(), 'REDUCED')

    addButton(this, cx, 192, 'BACK', () => this.scene.stop())
    this.refresh()
  }

  private addRow(
    cx: number,
    y: number,
    label: string,
    onMinus: () => void,
    onPlus: () => void,
    valuePrefix = '',
  ): Phaser.GameObjects.Text {
    this.add
      .text(cx - 96, y, label, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: cssColor(GameConfig.palette.darkPurple),
      })
      .setOrigin(0, 0.5)
    addButton(this, cx - 30, y, '-', onMinus, 24)
    const value = this.add
      .text(cx + 16, y, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: cssColor(GameConfig.palette.darkPurple),
      })
      .setOrigin(0.5)
    addButton(this, cx + 62, y, '+', onPlus, 24)
    void valuePrefix
    return value
  }

  private change(field: 'musicVolume' | 'sfxVolume', delta: number): void {
    this.save.update((draft) => {
      draft.settings[field] = stepVolume(draft.settings[field], delta)
    })
    audio.setVolumes(this.save.get().settings.musicVolume, this.save.get().settings.sfxVolume)
    this.refresh()
  }

  private toggleMotion(): void {
    this.save.update((draft) => {
      draft.settings.reducedMotion = !draft.settings.reducedMotion
    })
    const settings = this.save.get().settings
    setReducedMotionOverride(
      resolveReducedMotion(settings.reducedMotion, systemPrefersReducedMotion()) ? true : null,
    )
    this.refresh()
  }

  private refresh(): void {
    const settings = this.save.get().settings
    this.musicText.setText(`${Math.round(settings.musicVolume * 100)}%`)
    this.sfxText.setText(`${Math.round(settings.sfxVolume * 100)}%`)
    this.motionText.setText(settings.reducedMotion ? 'ON' : 'OFF')
  }
}
