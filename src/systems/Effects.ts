import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import {
  COLLECTIBLE_ANIMATIONS,
  EffectGroup,
  collectibleTextureKey,
  effectForEvent,
} from '../config/AssetManifest'
import { prefersReducedMotion } from '../utils/motion'

export type EffectEvent = 'taco' | 'tulip' | 'checkpoint' | 'jump' | 'land' | 'death'

// Short-lived, capped visual bursts. Nothing here touches physics or state.
export function playEffect(
  scene: Phaser.Scene,
  event: EffectEvent,
  x: number,
  y: number,
): void {
  if (prefersReducedMotion()) return
  playGroup(scene, effectForEvent(event), x, y)
}

export function playGroup(
  scene: Phaser.Scene,
  group: EffectGroup,
  x: number,
  y: number,
): void {
  const def = COLLECTIBLE_ANIMATIONS[group]
  const firstFrame = def?.frames[0]
  if (!def || !firstFrame || !scene.textures.exists(collectibleTextureKey(firstFrame))) return

  const sprite = scene.add
    .sprite(x, y, collectibleTextureKey(firstFrame))
    .setScale(GameConfig.visual.effectScale)
    .setDepth(50)
  const key = `collectible-${group}`
  if (scene.anims.exists(key)) sprite.play(key)

  scene.tweens.add({
    targets: sprite,
    alpha: 0,
    duration: GameConfig.visual.effectLifetimeMs,
    onComplete: () => sprite.destroy(),
  })
}
