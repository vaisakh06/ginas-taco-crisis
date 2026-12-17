import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { GINA_SPRITES } from '../config/AssetManifest'
import { InputSnapshot } from '../systems/InputSystem'
import { PhysicsSystem } from '../systems/PhysicsSystem'
import {
  PlayerAnimation,
  selectPlayerAnimation,
  shouldSpawnAfterimage,
} from '../state/PlayerAnimationState'
import { prefersReducedMotion } from '../utils/motion'
import { playEffect } from '../systems/Effects'
import { playSfx } from '../systems/AudioSystem'
import { shouldApplyJumpCut } from '../state/TouchInputState'

function approach(current: number, target: number, maxChange: number): number {
  if (current < target) return Math.min(current + maxChange, target)
  if (current > target) return Math.max(current - maxChange, target)
  return target
}

export class Player {
  readonly gameObject: Phaser.GameObjects.Rectangle
  readonly body: Phaser.Physics.Arcade.Body
  facing = 1
  dashReadyAt = 0

  private readonly scene: Phaser.Scene
  private readonly onDash: (readyAt: number) => void
  private readonly visual: Phaser.GameObjects.Sprite | null
  private currentAnimation: PlayerAnimation | null = null
  private lastGroundedAt = -Infinity
  private jumpBufferedUntil = 0
  private jumpCutApplied = false
  private dashUntil = 0
  private inputLocked = false
  private dead = false
  private nextAfterimageAt = 0
  private wasOnGround = false
  private jumpStartedAt = -Infinity

  constructor(
    scene: Phaser.Scene,
    physics: PhysicsSystem,
    x: number,
    y: number,
    onDash: (readyAt: number) => void = () => {},
  ) {
    this.scene = scene
    this.onDash = onDash
    // The rectangle remains the physics body. Its size never depends on art.
    this.gameObject = physics.addDynamicRectangle(
      x,
      y,
      GameConfig.physics.playerWidth,
      GameConfig.physics.playerHeight,
      GameConfig.palette.lilac,
    )
    this.body = this.gameObject.body as Phaser.Physics.Arcade.Body
    this.body.setCollideWorldBounds(true)
    this.body.setMaxVelocityY(GameConfig.physics.maxFall)

    if (scene.textures.exists(GINA_SPRITES.idle.key)) {
      const missing = Object.values(GINA_SPRITES).filter((def) => !scene.textures.exists(def.key))
      if (missing.length > 0) {
        console.warn(`[Player] missing Gina sheets: ${missing.map((def) => def.key).join(', ')}`)
      }
      this.visual = scene.add
        .sprite(x, y, GINA_SPRITES.idle.key)
        .setScale(GameConfig.visual.ginaScale)
        .setOrigin(0.5, GameConfig.visual.ginaFeetOriginY)
        .setDepth(this.gameObject.depth + 1)
      this.gameObject.setVisible(false)
    } else {
      this.visual = null
      console.warn('[Player] Gina sprites unavailable; using rectangle placeholder')
    }
  }

  update(time: number, delta: number, input: InputSnapshot): void {
    if (this.inputLocked) {
      this.body.setVelocityX(0)
      this.syncVisual(time)
      return
    }

    const dt = Math.min(delta, 50) / 1000

    const onGround = this.body.blocked.down || this.body.touching.down
    if (onGround) this.lastGroundedAt = time
    if (onGround && !this.wasOnGround) {
      playEffect(this.scene, 'land', this.gameObject.x, this.gameObject.y + GameConfig.physics.playerHeight / 2)
    }
    this.wasOnGround = onGround

    if (input.jumpPressed) this.jumpBufferedUntil = time + GameConfig.physics.jumpBufferMs
    const canCoyote = time - this.lastGroundedAt <= GameConfig.physics.coyoteMs
    if (this.jumpBufferedUntil > time && canCoyote) {
      this.body.setVelocityY(GameConfig.physics.jumpVelocity)
      this.jumpBufferedUntil = 0
      this.lastGroundedAt = -Infinity
      this.jumpCutApplied = false
      this.jumpStartedAt = time
      playEffect(this.scene, 'jump', this.gameObject.x, this.gameObject.y + GameConfig.physics.playerHeight / 2)
      playSfx('jump')
    }

    if (
      this.body.velocity.y < 0 &&
      shouldApplyJumpCut({
        held: input.jumpHeld,
        alreadyCut: this.jumpCutApplied,
        elapsedSinceJumpMs: time - this.jumpStartedAt,
        minHoldMs: GameConfig.physics.minJumpHoldMs,
      })
    ) {
      this.body.setVelocityY(this.body.velocity.y * GameConfig.physics.jumpCutMultiplier)
      this.jumpCutApplied = true
    }

    if (input.dashPressed && time >= this.dashReadyAt) {
      const direction = input.left ? -1 : input.right ? 1 : this.facing
      if (input.left || input.right) this.facing = direction
      this.body.setVelocityX(direction * GameConfig.physics.dashSpeed)
      this.body.setVelocityY(0)
      this.dashUntil = time + GameConfig.physics.dashMs
      this.dashReadyAt = time + GameConfig.physics.dashCooldownMs
      this.onDash(this.dashReadyAt)
      playSfx('dash')
    }

    if (time >= this.dashUntil) {
      const direction = input.left ? -1 : input.right ? 1 : 0
      if (direction !== 0) this.facing = direction
      const target = direction * GameConfig.physics.runSpeed
      const change =
        (direction === 0 ? GameConfig.physics.groundFriction : GameConfig.physics.groundAccel) * dt
      this.body.setVelocityX(approach(this.body.velocity.x, target, change))
    }

    this.syncVisual(time)
  }

  reset(x: number, y: number): void {
    this.scene.tweens.killTweensOf(this.gameObject)
    this.gameObject.setPosition(x, y).setAngle(0).setAlpha(1)
    this.body.setVelocity(0, 0)
    this.body.setAcceleration(0, 0)
    this.lastGroundedAt = -Infinity
    this.jumpBufferedUntil = 0
    this.jumpCutApplied = false
    this.dashUntil = 0
    this.dashReadyAt = 0
    this.inputLocked = false
    this.dead = false
    this.currentAnimation = null
    this.nextAfterimageAt = 0
    this.wasOnGround = false
    this.jumpStartedAt = -Infinity

    if (this.visual) {
      this.gameObject.setVisible(false)
      this.visual
        .setVisible(true)
        .setPosition(x, y + GameConfig.visual.ginaFeetOffsetY)
        .setAngle(0)
        .setAlpha(1)
      this.visual.setFlipX(this.facing < 0)
    } else {
      this.gameObject.setVisible(true)
    }
  }

  setInputLocked(locked: boolean): void {
    this.inputLocked = locked
    if (locked) this.body.setVelocityX(0)
  }

  playDeath(): void {
    this.dead = true
    this.scene.tweens.killTweensOf(this.gameObject)
    // Keep the approved placeholder flop until dedicated death sprites exist.
    if (this.visual) this.visual.setVisible(false)
    this.gameObject.setVisible(true).setAngle(0).setAlpha(1)
    this.scene.tweens.add({
      targets: this.gameObject,
      angle: 90,
      alpha: 0.35,
      duration: 180,
      ease: 'Quad.easeOut',
    })
  }

  private syncVisual(time: number): void {
    if (!this.visual) return
    this.visual.setPosition(
      this.gameObject.x,
      this.gameObject.y + GameConfig.visual.ginaFeetOffsetY,
    )
    this.visual.setFlipX(this.facing < 0)

    const onGround = this.body.blocked.down || this.body.touching.down
    const state = selectPlayerAnimation({
      dead: this.dead,
      dashing: time < this.dashUntil,
      airborne: !onGround,
      velocityY: this.body.velocity.y,
      horizontalSpeed: Math.abs(this.body.velocity.x),
    })
    if (state === 'death') {
      this.visual.setVisible(false)
      return
    }
    this.visual.setVisible(true)
    if (state === 'dash') this.spawnAfterimage(time)
    if (this.currentAnimation === state) return
    const key = `gina-${state}`
    if (!this.scene.anims.exists(key)) return
    this.visual.anims.play(key)
    this.currentAnimation = state
  }

  private spawnAfterimage(time: number): void {
    if (
      !this.visual ||
      !shouldSpawnAfterimage({
        dashing: true,
        reducedMotion: prefersReducedMotion(),
        time,
        nextAt: this.nextAfterimageAt,
      })
    ) {
      return
    }
    this.nextAfterimageAt = time + GameConfig.visual.afterimageIntervalMs
    const ghost = this.scene.add
      .sprite(this.visual.x, this.visual.y, this.visual.texture.key, this.visual.frame.name)
      .setOrigin(this.visual.originX, this.visual.originY)
      .setScale(this.visual.scaleX, this.visual.scaleY)
      .setFlipX(this.visual.flipX)
      .setAlpha(GameConfig.visual.afterimageAlpha)
      .setTint(GameConfig.palette.lilac)
      .setDepth(this.visual.depth - 1)
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: GameConfig.visual.afterimageLifetimeMs,
      onComplete: () => ghost.destroy(),
    })
  }
}
