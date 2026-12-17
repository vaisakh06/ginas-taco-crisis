import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { VAISAKH_SPRITES } from '../config/AssetManifest'
import { EntityDef } from '../data/LevelData'
import {
  VaisakhAnimation,
  animationAfterReaction,
  animationForDialogueIndex,
  initialAnimation,
  reactionDurationMs,
  vaisakhFlipX,
  vaisakhPlaceholderVisible,
  vaisakhTexturesReady,
} from '../state/VaisakhAnimationState'
import { cssColor } from '../utils/color'
import { withinRadius } from '../utils/interactions'

export const VAISAKH_LINES = [
  "I've investigated the situation. The tacos are definitely missing.",
  "I'd help, but I'm emotionally unavailable for manual labour.",
  'Have you tried turning the tacos off and on again?',
  "I'm providing moral support. That's basically a full-time job.",
  'Good luck. I\'ll supervise from a safe distance.',
]

export class VaisakhNPC {
  readonly x: number
  readonly y: number
  private readonly gameObject: Phaser.GameObjects.Rectangle
  private readonly label: Phaser.GameObjects.Text
  private readonly prompt: Phaser.GameObjects.Text
  private readonly scene: Phaser.Scene
  private readonly visual: Phaser.GameObjects.Sprite | null
  private currentAnimation: VaisakhAnimation = 'idle'
  private reactionTimer: Phaser.Time.TimerEvent | null = null

  constructor(scene: Phaser.Scene, def: EntityDef) {
    this.scene = scene
    this.x = def.x
    this.y = def.y
    this.gameObject = scene.add
      .rectangle(def.x, def.y, 24, 32, GameConfig.palette.deepLavender)
      .setStrokeStyle(1, GameConfig.palette.cream)
    this.label = scene.add
      .text(def.x, def.y - 4, 'V', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: cssColor(GameConfig.palette.cream),
      })
      .setOrigin(0.5)

    this.prompt = scene.add
      .text(def.x, def.y - 26, '[E/USE] talk', {
        fontFamily: 'monospace',
        fontSize: '6px',
        color: cssColor(GameConfig.palette.cream),
        stroke: cssColor(GameConfig.palette.darkPurple),
        strokeThickness: 1,
      })
      .setOrigin(0.5)
      .setVisible(false)

    const keys = Object.values(VAISAKH_SPRITES).map((def) => def.key)
    const readyKeys = keys.filter((key) => scene.textures.exists(key))
    if (vaisakhTexturesReady(new Set(readyKeys))) {
      this.visual = scene.add
        .sprite(def.x, def.y + GameConfig.visual.vaisakhFeetOffsetY, VAISAKH_SPRITES.idle.key)
        .setScale(GameConfig.visual.vaisakhScale)
        .setOrigin(0.5, GameConfig.visual.vaisakhFeetOriginY)
        .setDepth(this.gameObject.depth + 1)
      // Spritesheets do not auto-play; start the default idle state explicitly.
      this.playAnimation(initialAnimation(), true)
    } else {
      this.visual = null
      if (readyKeys.length > 0) {
        console.warn('[VaisakhNPC] sprites incomplete; using placeholder')
      }
    }
    const showPlaceholder = vaisakhPlaceholderVisible(this.visual !== null)
    this.gameObject.setVisible(showPlaceholder)
    this.label.setVisible(showPlaceholder)
  }

  isNear(x: number, y: number): boolean {
    return withinRadius(this.x - x, this.y - y, GameConfig.interaction.npcRadius)
  }

  setPromptVisible(visible: boolean): void {
    this.prompt.setVisible(visible)
  }

  faceTowards(playerX: number): void {
    if (!this.visual) return
    this.visual.setFlipX(vaisakhFlipX(playerX, this.x))
  }

  react(lineIndex: number): void {
    if (!this.visual) {
      this.playPlaceholderTween()
      return
    }
    this.reactionTimer?.remove(false)
    this.reactionTimer = null
    const animation = animationForDialogueIndex(lineIndex)
    this.playAnimation(animation, true)
    const duration = reactionDurationMs(animation)
    this.reactionTimer = this.scene.time.delayedCall(duration, () => {
      this.reactionTimer = null
      this.playAnimation(animationAfterReaction(), true)
    })
  }

  clearReaction(): void {
    this.reactionTimer?.remove(false)
    this.reactionTimer = null
    this.currentAnimation = initialAnimation()
    if (this.visual) {
      this.playAnimation(animationAfterReaction(), true)
    } else {
      this.scene.tweens.killTweensOf(this.gameObject)
      this.gameObject.setScale(1)
    }
  }

  destroy(): void {
    this.clearReaction()
  }

  private playPlaceholderTween(): void {
    this.scene.tweens.killTweensOf(this.gameObject)
    this.gameObject.setScale(1)
    this.scene.tweens.add({
      targets: this.gameObject,
      scale: 1.1,
      duration: 120,
      yoyo: true,
      ease: 'Sine.easeInOut',
    })
  }

  private playAnimation(animation: VaisakhAnimation, force = false): void {
    if (!this.visual) return
    if (!force && this.currentAnimation === animation) return
    const key = `vaisakh-${animation}`
    if (!this.scene.anims.exists(key)) return
    this.visual.anims.play(key)
    this.currentAnimation = animation
  }
}
