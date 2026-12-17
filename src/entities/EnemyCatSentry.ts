import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { SENTRY_SPRITES } from '../config/AssetManifest'
import { EntityDef } from '../data/LevelData'
import { EnemyContact, EnemyState } from '../state/EnemyState'
import {
  SentryAnimation,
  defeatAnimationMs,
  selectSentryAnimation,
  sentryFlipX,
  sentryPlaceholderVisible,
  sentryTexturesReady,
} from '../state/SentryAnimationState'
import { cssColor } from '../utils/color'

export class EnemyCatSentry {
  readonly state: EnemyState
  readonly gameObject: Phaser.GameObjects.Rectangle
  private readonly scene: Phaser.Scene
  private readonly startX: number
  private readonly label: Phaser.GameObjects.Text
  private readonly visual: Phaser.GameObjects.Sprite | null
  private currentAnimation: SentryAnimation | null = null
  private defeatTimer: Phaser.Time.TimerEvent | null = null
  private defeatCompleteHandler: ((animation: Phaser.Animations.Animation) => void) | null = null

  constructor(scene: Phaser.Scene, def: EntityDef) {
    this.scene = scene
    this.startX = def.x
    this.state = new EnemyState(
      def.id,
      def.y,
      def.minX ?? def.x - 60,
      def.maxX ?? def.x + 60,
      def.speed ?? 60,
      def.x,
    )
    // The rectangle keeps the original dimensions; art is purely visual.
    this.gameObject = scene.add
      .rectangle(
        def.x,
        def.y,
        GameConfig.physics.sentryWidth,
        GameConfig.physics.sentryHeight,
        GameConfig.palette.deepLavender,
      )
      .setStrokeStyle(1, GameConfig.palette.ink)
    this.label = scene.add
      .text(def.x, def.y - 2, 'CAT', {
        fontFamily: 'monospace',
        fontSize: '7px',
        color: cssColor(GameConfig.palette.cream),
      })
      .setOrigin(0.5)
      .setDepth(this.gameObject.depth + 1)
    this.gameObject.setName(def.id)

    const available = new Set(Object.values(SENTRY_SPRITES).map((def) => def.key))
    const readyKeys = [...available].filter((key) => scene.textures.exists(key))
    if (sentryTexturesReady(new Set(readyKeys))) {
      this.visual = scene.add
        .sprite(def.x, def.y + GameConfig.visual.sentryFeetOffsetY, SENTRY_SPRITES.idle.key)
        .setScale(GameConfig.visual.sentryScale)
        .setOrigin(0.5, GameConfig.visual.sentryFeetOriginY)
        .setDepth(this.gameObject.depth + 1)
    } else {
      this.visual = null
      if (readyKeys.length > 0) {
        console.warn(`[EnemyCatSentry] ${def.id} sprites incomplete; using placeholder`)
      }
    }
    const showPlaceholder = sentryPlaceholderVisible(this.visual !== null)
    this.gameObject.setVisible(showPlaceholder)
    this.label.setVisible(showPlaceholder)
  }

  update(deltaMs: number): void {
    this.state.update(deltaMs)
    this.gameObject.x = this.state.x
    this.label.x = this.state.x
    if (!this.visual) return

    this.visual.setPosition(
      this.state.x,
      this.gameObject.y + GameConfig.visual.sentryFeetOffsetY,
    )
    this.visual.setFlipX(sentryFlipX(this.state.direction))

    if (!this.state.alive) return
    // EnemyState.alerted marks a patrol-turn, not a transient detection event,
    // so the alert animation stays registered for future use without new AI.
    const animation = selectSentryAnimation({
      defeated: false, // dead enemies return above; contact is already disabled
      alert: false,
      moving: this.state.speed > 0,
    })
    this.playAnimation(animation)
  }

  contact(x: number, y: number, velocityY: number, invulnerable: boolean): EnemyContact {
    return this.state.contact(x, y, velocityY, invulnerable)
  }

  defeat(): void {
    this.state.defeat()
    this.gameObject.setVisible(false)
    this.label.setVisible(false)
    if (!this.visual) return

    this.defeatTimer?.remove(false)
    this.defeatTimer = null
    this.clearDefeatHandler()
    this.playAnimation('defeat', true)

    const hide = (): void => {
      if (this.state.alive) return
      this.clearDefeatHandler()
      this.defeatTimer?.remove(false)
      this.defeatTimer = null
      this.visual?.setVisible(false)
    }
    if (this.scene.anims.exists('sentry-defeat')) {
      const onComplete = (animation: Phaser.Animations.Animation): void => {
        if (animation.key !== 'sentry-defeat') return
        hide()
      }
      this.defeatCompleteHandler = onComplete
      this.scene.anims.once(Phaser.Animations.Events.ANIMATION_COMPLETE, onComplete)
    }
    // Timer is a safety fallback if the animation event is missed.
    const duration = defeatAnimationMs(SENTRY_SPRITES.defeat.frames, SENTRY_SPRITES.defeat.fps) + 100
    this.defeatTimer = this.scene.time.delayedCall(duration, hide)
  }

  reset(): void {
    this.defeatTimer?.remove(false)
    this.defeatTimer = null
    this.clearDefeatHandler()
    this.state.reset()
    this.gameObject.setPosition(this.startX, this.gameObject.y)
    this.label.setPosition(this.startX, this.label.y)
    this.currentAnimation = null

    const showPlaceholder = sentryPlaceholderVisible(this.visual !== null)
    this.gameObject.setVisible(showPlaceholder)
    this.label.setVisible(showPlaceholder)
    if (this.visual) {
      this.visual
        .setVisible(true)
        .setPosition(this.startX, this.gameObject.y + GameConfig.visual.sentryFeetOffsetY)
        .setFlipX(false)
        .setAlpha(1)
    }
  }

  destroy(): void {
    this.defeatTimer?.remove(false)
    this.defeatTimer = null
    this.clearDefeatHandler()
  }

  private clearDefeatHandler(): void {
    if (!this.defeatCompleteHandler) return
    this.scene.anims.off(Phaser.Animations.Events.ANIMATION_COMPLETE, this.defeatCompleteHandler)
    this.defeatCompleteHandler = null
  }

  private playAnimation(animation: SentryAnimation, force = false): void {
    if (!this.visual) return
    if (!force && this.currentAnimation === animation) return
    const key = `sentry-${animation}`
    if (!this.scene.anims.exists(key)) return
    this.visual.anims.play(key)
    this.currentAnimation = animation
  }
}
