import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { COLLECTIBLE_ANIMATIONS, collectibleTextureKey } from '../config/AssetManifest'
import { playEffect } from '../systems/Effects'
import { playSfx } from '../systems/AudioSystem'

export type CollectibleKind = 'taco' | 'tulip'

export class Collectible {
  private readonly visual: Phaser.GameObjects.Sprite | Phaser.GameObjects.Rectangle
  private readonly baseX: number
  private readonly baseY: number
  private collected = false

  constructor(
    readonly id: string,
    readonly kind: CollectibleKind,
    x: number,
    y: number,
    scene: Phaser.Scene,
  ) {
    this.baseX = x
    this.baseY = y

    const frames = COLLECTIBLE_ANIMATIONS[kind].frames
    const availableFrame = frames.find((frame) => scene.textures.exists(collectibleTextureKey(frame)))

    if (availableFrame) {
      this.visual = scene.add
        .sprite(x, y, collectibleTextureKey(availableFrame))
        .setScale(GameConfig.visual.collectibleScale)
        .setDepth(1)
      const animationKey = `collectible-${kind}`
      if (scene.anims.exists(animationKey)) this.visual.play(animationKey)
      return
    }

    // Fallback placeholder keeps the original blocky look.
    const color = kind === 'taco' ? GameConfig.palette.tacoShell : GameConfig.palette.pastelGreen
    this.visual = scene.add.rectangle(x, y, 16, 16, color).setStrokeStyle(1, GameConfig.palette.ink)
  }

  get x(): number {
    return this.visual.x
  }

  get y(): number {
    return this.visual.y
  }

  // Logical position never bobs; only the visual does.
  get logicalX(): number {
    return this.baseX
  }

  get logicalY(): number {
    return this.baseY
  }

  get isCollected(): boolean {
    return this.collected
  }

  update(time: number): void {
    if (!this.collected) this.visual.y = this.baseY + Math.sin(time / 320) * 3
  }

  markCollected(): void {
    if (this.collected) return
    this.collected = true
    this.visual.setVisible(false)
  }

  collect(scene: Phaser.Scene, particleTexture: string): void {
    if (this.collected) return
    this.collected = true

    playEffect(scene, this.kind, this.visual.x, this.visual.y)
    playSfx('pickup')

    scene.tweens.killTweensOf(this.visual)
    scene.tweens.add({
      targets: this.visual,
      scale: 0,
      duration: 160,
      ease: 'Back.easeIn',
      onComplete: () => this.visual.setVisible(false),
    })

    // Keep a particle fallback for scenes without the collectible effects.
    if (scene.textures.exists(collectibleTextureKey(COLLECTIBLE_ANIMATIONS[this.kind].frames[0]))) return
    const tint =
      this.kind === 'taco'
        ? [GameConfig.palette.tacoShell, GameConfig.palette.lettuce, GameConfig.palette.cream]
        : [GameConfig.palette.pastelGreen, GameConfig.palette.cream, GameConfig.palette.paleLavender]
    const emitter = scene.add.particles(this.visual.x, this.visual.y, particleTexture, {
      speed: { min: 40, max: 95 },
      lifespan: 380,
      quantity: 8,
      tint,
      emitting: false,
    })
    emitter.explode(8)
    scene.time.delayedCall(450, () => emitter.destroy())
  }
}
