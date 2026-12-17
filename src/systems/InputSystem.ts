import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { cssColor } from '../utils/color'
import { REQUIRED_TOUCH_POINTERS, TouchState, releaseTouch } from '../state/TouchInputState'

export interface InputSnapshot {
  left: boolean
  right: boolean
  jumpPressed: boolean
  jumpHeld: boolean
  dashPressed: boolean
  pausePressed: boolean
  restartPressed: boolean
  resetPressed: boolean
  interactPressed: boolean
}

type KeyName =
  | 'left'
  | 'right'
  | 'leftArrow'
  | 'rightArrow'
  | 'jump'
  | 'jumpAlt'
  | 'upArrow'
  | 'dash'
  | 'pause'
  | 'restart'
  | 'reset'
  | 'interact'

const KEY_CODES: Record<KeyName, number> = {
  left: Phaser.Input.Keyboard.KeyCodes.A,
  right: Phaser.Input.Keyboard.KeyCodes.D,
  leftArrow: Phaser.Input.Keyboard.KeyCodes.LEFT,
  rightArrow: Phaser.Input.Keyboard.KeyCodes.RIGHT,
  jump: Phaser.Input.Keyboard.KeyCodes.SPACE,
  jumpAlt: Phaser.Input.Keyboard.KeyCodes.W,
  upArrow: Phaser.Input.Keyboard.KeyCodes.UP,
  dash: Phaser.Input.Keyboard.KeyCodes.SHIFT,
  pause: Phaser.Input.Keyboard.KeyCodes.ESC,
  restart: Phaser.Input.Keyboard.KeyCodes.R,
  reset: Phaser.Input.Keyboard.KeyCodes.DELETE,
  interact: Phaser.Input.Keyboard.KeyCodes.E,
}

export class InputSystem {
  private readonly keyboard: Phaser.Input.Keyboard.KeyboardPlugin
  private readonly keys: Record<KeyName, Phaser.Input.Keyboard.Key>
  private touch: TouchState = releaseTouch()
  private readonly touchObjects: Phaser.GameObjects.GameObject[] = []
  private readonly snapshot: InputSnapshot = {
    left: false,
    right: false,
    jumpPressed: false,
    jumpHeld: false,
    dashPressed: false,
    pausePressed: false,
    restartPressed: false,
    resetPressed: false,
    interactPressed: false,
  }

  private jumpQueued = false
  private dashQueued = false
  private pauseQueued = false
  private restartQueued = false
  private resetQueued = false
  private interactQueued = false

  private readonly onBlur = (): void => this.reset()
  private readonly onVisibility = (): void => {
    if (document.hidden) this.reset()
  }

  constructor(private readonly scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard
    if (!keyboard) throw new Error('Keyboard plugin is unavailable')
    this.keyboard = keyboard

    // Keep arrows/space from scrolling the page while playing.
    keyboard.addCapture(Object.values(KEY_CODES))
    this.keys = keyboard.addKeys(KEY_CODES) as Record<KeyName, Phaser.Input.Keyboard.Key>

    // Independent pointers allow moving and jumping at the same time.
    if (scene.input.manager.pointersTotal < REQUIRED_TOUCH_POINTERS) {
      scene.input.addPointer(REQUIRED_TOUCH_POINTERS - scene.input.manager.pointersTotal)
    }

    window.addEventListener('blur', this.onBlur)
    document.addEventListener('visibilitychange', this.onVisibility)
    this.createTouchControls()
  }

  update(): InputSnapshot {
    const keys = this.keys

    // Evaluate every JustDown separately: short-circuiting would leave a
    // pending edge on the skipped keys and cause a phantom jump next frame.
    const jumpDown = Phaser.Input.Keyboard.JustDown(keys.jump)
    const jumpAltDown = Phaser.Input.Keyboard.JustDown(keys.jumpAlt)
    const upDown = Phaser.Input.Keyboard.JustDown(keys.upArrow)

    this.snapshot.left = keys.left.isDown || keys.leftArrow.isDown || this.touch.left
    this.snapshot.right = keys.right.isDown || keys.rightArrow.isDown || this.touch.right
    this.snapshot.jumpPressed = jumpDown || jumpAltDown || upDown || this.jumpQueued
    this.snapshot.jumpHeld =
      keys.jump.isDown || keys.jumpAlt.isDown || keys.upArrow.isDown || this.touch.jump
    this.snapshot.dashPressed = Phaser.Input.Keyboard.JustDown(keys.dash) || this.dashQueued
    this.snapshot.pausePressed = Phaser.Input.Keyboard.JustDown(keys.pause) || this.pauseQueued
    this.snapshot.restartPressed = Phaser.Input.Keyboard.JustDown(keys.restart) || this.restartQueued
    this.snapshot.resetPressed = Phaser.Input.Keyboard.JustDown(keys.reset) || this.resetQueued
    this.snapshot.interactPressed =
      Phaser.Input.Keyboard.JustDown(keys.interact) || this.interactQueued

    this.jumpQueued = false
    this.dashQueued = false
    this.pauseQueued = false
    this.restartQueued = false
    this.resetQueued = false
    this.interactQueued = false

    return this.snapshot
  }

  reset(): void {
    this.keyboard.resetKeys()
    this.touch = releaseTouch()
    this.jumpQueued = false
    this.dashQueued = false
    this.pauseQueued = false
    this.restartQueued = false
    this.resetQueued = false
    this.interactQueued = false
    this.snapshot.left = false
    this.snapshot.right = false
    this.snapshot.jumpPressed = false
    this.snapshot.jumpHeld = false
    this.snapshot.dashPressed = false
    this.snapshot.pausePressed = false
    this.snapshot.restartPressed = false
    this.snapshot.resetPressed = false
    this.snapshot.interactPressed = false
  }

  destroy(): void {
    window.removeEventListener('blur', this.onBlur)
    document.removeEventListener('visibilitychange', this.onVisibility)
    for (const object of this.touchObjects) object.destroy()
    this.touchObjects.length = 0
  }

  private createTouchControls(): void {
    const palette = GameConfig.palette
    const addButton = (
      x: number,
      y: number,
      width: number,
      height: number,
      label: string,
      color: number,
      onDown: () => void,
      onUp: () => void,
    ): void => {
      const background = this.scene.add
        .rectangle(x, y, width, height, color, 0.72)
        .setStrokeStyle(2, palette.cream, 0.95)
        .setScrollFactor(0)
        .setDepth(1000)
        .setInteractive()

      const text = this.scene.add
        .text(x, y, label, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: cssColor(palette.darkPurple),
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(1001)

      background.on('pointerdown', onDown)
      background.on('pointerup', onUp)
      background.on('pointerout', onUp)
      background.on('pointerupoutside', onUp)
      background.on('pointercancel', onUp)

      this.touchObjects.push(background, text)
    }

    const left = (): void => {
      this.touch.left = true
    }
    const right = (): void => {
      this.touch.right = true
    }
    const releaseLeft = (): void => {
      this.touch.left = false
    }
    const releaseRight = (): void => {
      this.touch.right = false
    }

    addButton(44, 230, 58, 46, '<', GameConfig.palette.lilac, left, releaseLeft)
    addButton(110, 230, 58, 46, '>', GameConfig.palette.lilac, right, releaseRight)

    addButton(366, 230, 62, 46, 'DASH', GameConfig.palette.tacoShell, () => {
      this.dashQueued = true
    }, () => {})
    addButton(440, 230, 66, 46, 'JUMP', GameConfig.palette.pastelGreen, () => {
      this.touch.jump = true
      this.jumpQueued = true
    }, () => {
      this.touch.jump = false
    })

    addButton(240, 230, 62, 28, 'USE', GameConfig.palette.cream, () => {
      this.interactQueued = true
    }, () => {})
    addButton(446, 34, 54, 24, 'II', GameConfig.palette.cream, () => {
      this.pauseQueued = true
    }, () => {})
  }
}
