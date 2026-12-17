import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { BOSS_SPRITES } from '../config/AssetManifest'
import { BossPhase, BossState } from '../state/BossState'
import {
  BossAnimation,
  animationForBossState,
  bossFlipX,
  bossPlaceholderVisible,
  bossTexturesReady,
} from '../state/BossAnimationState'
import { cssColor } from '../utils/color'
import { prefersReducedMotion } from '../utils/motion'

export class BossGetawayCat {
  readonly state = new BossState()
  readonly x: number
  readonly y: number
  private readonly scene: Phaser.Scene
  private readonly gameObject: Phaser.GameObjects.Rectangle
  private readonly label: Phaser.GameObjects.Text
  private readonly healthBars: Phaser.GameObjects.Rectangle[] = []
  private readonly visual: Phaser.GameObjects.Sprite | null
  private currentAnimation: BossAnimation | null = null

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene
    this.x = x
    this.y = y
    this.gameObject = scene.add
      .rectangle(
        x,
        y,
        GameConfig.physics.bossWidth,
        GameConfig.physics.bossHeight,
        GameConfig.palette.tacoShell,
      )
      .setStrokeStyle(2, GameConfig.palette.ink)
    this.label = scene.add
      .text(x, y - 6, 'BOSS', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: cssColor(GameConfig.palette.darkPurple),
      })
      .setOrigin(0.5)

    for (let index = 0; index < 4; index += 1) {
      this.healthBars.push(
        scene.add.rectangle(x - 30 + index * 20, y - 44, 16, 5, GameConfig.palette.chiliRed),
      )
    }

    const keys = Object.values(BOSS_SPRITES).map((def) => def.key)
    const readyKeys = keys.filter((key) => scene.textures.exists(key))
    if (bossTexturesReady(new Set(readyKeys))) {
      this.visual = scene.add
        .sprite(x, y + GameConfig.visual.bossFeetOffsetY, BOSS_SPRITES.idle.key)
        .setScale(GameConfig.visual.bossScale)
        .setOrigin(0.5, GameConfig.visual.bossFeetOriginY)
        .setDepth(this.gameObject.depth + 1)
      // Spritesheets do not auto-play; start idle explicitly.
      this.playAnimation('idle', true)
    } else {
      this.visual = null
      if (readyKeys.length > 0) {
        console.warn('[BossGetawayCat] sprites incomplete; using placeholder')
      }
    }
    const showPlaceholder = bossPlaceholderVisible(this.visual !== null)
    this.gameObject.setVisible(showPlaceholder)
    this.label.setVisible(showPlaceholder)
  }

  get phase(): BossPhase {
    return this.state.phase
  }

  update(deltaMs: number): void {
    this.state.update(deltaMs)
    if (!this.visual) {
      const color =
        this.state.phase === 'telegraph'
          ? GameConfig.palette.chiliRed
          : this.state.vulnerable
            ? GameConfig.palette.pastelGreen
            : GameConfig.palette.tacoShell
      this.gameObject.setFillStyle(color)
      this.gameObject.setScale(prefersReducedMotion() ? 1 : this.state.attacking ? 1.08 : 1)
      return
    }
    this.visual.setPosition(this.x, this.y + GameConfig.visual.bossFeetOffsetY)
    this.playAnimation(
      animationForBossState({
        phase: this.state.phase,
        attack: this.state.attack,
        defeated: this.state.defeated,
        attacking: this.state.attacking,
        vulnerable: this.state.vulnerable,
      }),
    )
  }

  faceTowards(playerX: number): void {
    if (!this.visual) return
    this.visual.setFlipX(bossFlipX(playerX, this.x))
  }

  hit(): boolean {
    if (!this.state.hit()) return false
    this.healthBars.forEach((bar, index) => bar.setVisible(index < this.state.health))
    return true
  }

  reset(): void {
    this.state.reset()
    this.healthBars.forEach((bar) => bar.setVisible(true))
    this.currentAnimation = null
    if (this.visual) {
      this.visual.setScale(GameConfig.visual.bossScale).setFlipX(false)
      this.playAnimation('idle', true)
    } else {
      this.gameObject.setScale(1)
    }
  }

  destroy(): void {
    this.currentAnimation = null
  }

  private playAnimation(animation: BossAnimation, force = false): void {
    if (!this.visual) return
    if (!force && this.currentAnimation === animation) return
    const key = `boss-${animation}`
    if (!this.scene.anims.exists(key)) return
    this.visual.anims.play(key)
    this.currentAnimation = animation
  }
}
