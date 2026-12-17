import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import {
  BUILDING_PLACEMENTS,
  MIRROR_COPIES,
  PARALLAX_LAYERS,
  coversViewport,
  layerScrollFactor,
  layerWidth,
  mirrorPeriod,
  wrapOffset,
} from '../state/ParallaxState'

interface RepeatingLayer {
  images: Phaser.GameObjects.Image[]
  scrollFactor: number
  period: number
}

export class ParallaxRenderer {
  private readonly scene: Phaser.Scene
  private readonly layers: RepeatingLayer[] = []
  private readonly objects: Phaser.GameObjects.GameObject[] = []

  constructor(scene: Phaser.Scene) {
    this.scene = scene
  }

  create(): void {
    const background = GameConfig.background

    if (this.scene.textures.exists('bg-sky')) {
      this.addImage('bg-sky', 0, 0, background.skyDepth).setOrigin(0, 0).setScrollFactor(0)
    } else {
      console.warn('[ParallaxRenderer] bg-sky unavailable; skipping sky')
    }

    for (const name of PARALLAX_LAYERS) {
      const textureKey = `bg-${name}`
      if (!this.scene.textures.exists(textureKey)) {
        console.warn(`[ParallaxRenderer] ${textureKey} unavailable; skipping layer`)
        continue
      }
      const width = layerWidth(name)
      const period = mirrorPeriod(name)
      if (!coversViewport(period, GameConfig.view.width)) {
        console.warn(`[ParallaxRenderer] ${name} cannot cover the viewport`)
        continue
      }
      const y = background.layerBottomY[name]
      const depth = background.layerDepth[name]
      const alpha = background.layerAlpha[name]
      const images: Phaser.GameObjects.Image[] = []
      // Four copies: the wrap offset can be as low as -period, so a single
      // mirrored pair would leave a gap on part of the cycle.
      for (let copy = 0; copy < MIRROR_COPIES; copy += 1) {
        images.push(
          this.addImage(textureKey, copy * width, y, depth)
            .setOrigin(0, 1)
            .setAlpha(alpha)
            .setFlipX(copy % 2 === 1)
            .setScrollFactor(0),
        )
      }
      this.layers.push({
        images,
        scrollFactor: layerScrollFactor(name),
        period,
      })
    }

    for (const placement of BUILDING_PLACEMENTS) {
      const textureKey = `bg-${placement.key}`
      if (!this.scene.textures.exists(textureKey)) {
        console.warn(`[ParallaxRenderer] ${textureKey} unavailable; skipping building`)
        continue
      }
      this.addImage(textureKey, placement.x, GameConfig.background.buildingBottomY, GameConfig.background.buildingDepth)
        .setOrigin(0.5, 1)
    }
  }

  update(): void {
    // One modulo per layer; no physics and no per-frame object creation.
    const scrollX = this.scene.cameras.main.scrollX
    for (const layer of this.layers) {
      const offset = wrapOffset(scrollX, layer.scrollFactor, layer.period)
      const width = layer.period / 2
      layer.images.forEach((image, index) => {
        image.x = offset + index * width
      })
    }
  }

  destroy(): void {
    for (const object of this.objects) object.destroy()
    this.objects.length = 0
    this.layers.length = 0
  }

  get objectCount(): number {
    return this.objects.length
  }

  private addImage(
    key: string,
    x: number,
    y: number,
    depth: number,
  ): Phaser.GameObjects.Image {
    const image = this.scene.add.image(x, y, key).setDepth(depth)
    this.objects.push(image)
    return image
  }
}
