import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { cssColor } from '../utils/color'

export const UI_COLORS = {
  lilac: GameConfig.palette.lilac,
  pink: 0xe2b4b8,
  gold: GameConfig.palette.tacoShell,
  cream: GameConfig.palette.cream,
  ink: GameConfig.palette.darkPurple,
  sunsetTop: 0xf6d2b4,
  sunsetMid: 0xe2b4b8,
  sunsetBottom: 0xd9c3e8,
}

export interface UiButton {
  background: Phaser.GameObjects.Rectangle
  label: Phaser.GameObjects.Text
  setEnabled(enabled: boolean): void
}

// Banded sunset fallback keeps the no-gradient rule when the sky is missing.
export function drawBackdrop(scene: Phaser.Scene): void {
  const { width } = GameConfig.view
  if (scene.textures.exists('bg-sky')) {
    scene.add.image(0, 0, 'bg-sky').setOrigin(0).setDepth(-100)
    return
  }
  const bands: Array<[number, number]> = [
    [0, 90], [90, 180], [180, 270],
  ]
  const colors = [UI_COLORS.sunsetTop, UI_COLORS.sunsetMid, UI_COLORS.sunsetBottom]
  bands.forEach(([top, bottom], index) => {
    scene.add.rectangle(0, top, width, bottom - top, colors[index]).setOrigin(0, 0).setDepth(-100)
  })
}

export function drawPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  fill: number = UI_COLORS.cream,
  stroke: number = UI_COLORS.lilac,
): Phaser.GameObjects.Graphics {
  const graphics = scene.add.graphics()
  const left = x - width / 2
  const top = y - height / 2
  graphics.fillStyle(fill, 0.94)
  graphics.fillRect(left + 2, top, width - 4, height)
  graphics.fillRect(left, top + 2, width, height - 4)
  graphics.lineStyle(1, stroke, 1)
  graphics.strokeRect(left + 2, top + 0.5, width - 4, height - 1)
  graphics.strokeRect(left + 0.5, top + 2, width - 1, height - 4)
  return graphics
}

export function addButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  onClick: () => void,
  width = 168,
  enabled = true,
): UiButton {
  const background = scene.add
    .rectangle(x, y, width, 26, UI_COLORS.lilac)
    .setStrokeStyle(1, UI_COLORS.cream)
    .setInteractive({ useHandCursor: true })
  const label = scene.add
    .text(x, y, text, {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: cssColor(UI_COLORS.ink),
    })
    .setOrigin(0.5)

  background.on('pointerdown', () => {
    if (enabled) onClick()
  })
  background.on('pointerover', () => background.setFillStyle(UI_COLORS.gold))
  background.on('pointerout', () => background.setFillStyle(enabled ? UI_COLORS.lilac : UI_COLORS.pink))

  const result: UiButton = {
    background,
    label,
    setEnabled(value: boolean) {
      enabled = value
      background.setAlpha(value ? 1 : 0.5)
      label.setAlpha(value ? 1 : 0.5)
      background.setFillStyle(value ? UI_COLORS.lilac : UI_COLORS.pink)
    },
  }
  result.setEnabled(enabled)
  return result
}

export function addGina(scene: Phaser.Scene, x: number, y: number, scale = 1): void {
  if (scene.textures.exists('gina-idle')) {
    const sprite = scene.add.sprite(x, y, 'gina-idle').setScale(scale)
    if (scene.anims.exists('gina-idle')) sprite.play('gina-idle')
    return
  }
  scene.add.rectangle(x, y - 14, 18 * scale, 28 * scale, GameConfig.palette.lilac)
}
