import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import {
  AssetManifest,
  GINA_SPRITES,
  SENTRY_SPRITES,
  VAISAKH_SPRITES,
  BOSS_SPRITES,
  COLLECTIBLE_ANIMATIONS,
  collectibleTextureKey,
  validateBossManifest,
  validateCollectibleManifest,
  validateEnvironmentManifest,
  validateBackgroundManifest,
  validateGinaManifest,
  validateSentryManifest,
  validateVaisakhManifest,
} from '../config/AssetManifest'
import type {
  EnvironmentManifestFile,
  BackgroundManifestFile,
  CollectibleManifestFile,
} from '../config/AssetManifest'
import environmentManifestJson from '../../public/assets/environment/manifest.json'
import backgroundManifestJson from '../../public/assets/backgrounds/manifest.json'
import collectibleManifestJson from '../../public/assets/collectibles/manifest.json'
import { cssColor } from '../utils/color'

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(GameConfig.sceneKeys.preload)
  }

  preload(): void {
    for (const error of [
      ...validateGinaManifest(),
      ...validateSentryManifest(),
      ...validateVaisakhManifest(),
      ...validateBossManifest(),
      ...validateEnvironmentManifest(environmentManifestJson as EnvironmentManifestFile),
      ...validateBackgroundManifest(backgroundManifestJson as BackgroundManifestFile),
      ...validateCollectibleManifest(collectibleManifestJson as CollectibleManifestFile),
    ]) {
      console.warn(`[PreloadScene] asset manifest error: ${error}`)
    }

    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      console.warn(`[PreloadScene] failed to load asset: ${file.key}`)
    })

    for (const [key, entry] of Object.entries(AssetManifest.images)) {
      if (entry.sheet) {
        this.load.spritesheet(entry.sheet.key, entry.path, {
          frameWidth: entry.sheet.frameWidth,
          frameHeight: entry.sheet.frameHeight,
        })
      } else {
        this.load.image(key, entry.path)
      }
    }
  }

  create(): void {
    const { width, height } = GameConfig.view

    this.add.rectangle(width / 2, height / 2, width, height, GameConfig.palette.darkPurple)
    this.add
      .text(width / 2, height / 2, 'Loading...', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: cssColor(GameConfig.palette.paleLavender),
      })
      .setOrigin(0.5)

    for (const [name, def] of Object.entries(GINA_SPRITES)) {
      if (!this.textures.exists(def.key)) {
        console.warn(`[PreloadScene] ${name} sprite unavailable; using placeholder`)
        continue
      }
      const animationKey = `gina-${name}`
      if (this.anims.exists(animationKey)) continue
      this.anims.create({
        key: animationKey,
        frames: this.anims.generateFrameNumbers(def.key, { start: 0, end: def.frames - 1 }),
        frameRate: def.fps,
        repeat: def.loop ? -1 : 0,
      })
    }

    for (const [name, def] of Object.entries(SENTRY_SPRITES)) {
      if (!this.textures.exists(def.key)) {
        console.warn(`[PreloadScene] sentry ${name} sprite unavailable; using placeholder`)
        continue
      }
      const animationKey = `sentry-${name}`
      if (this.anims.exists(animationKey)) continue
      this.anims.create({
        key: animationKey,
        frames: this.anims.generateFrameNumbers(def.key, { start: 0, end: def.frames - 1 }),
        frameRate: def.fps,
        repeat: def.loop ? -1 : 0,
      })
    }

    for (const [name, def] of Object.entries(VAISAKH_SPRITES)) {
      if (!this.textures.exists(def.key)) {
        console.warn(`[PreloadScene] Vaisakh ${name} sprite unavailable; using placeholder`)
        continue
      }
      const animationKey = `vaisakh-${name}`
      if (this.anims.exists(animationKey)) continue
      this.anims.create({
        key: animationKey,
        frames: this.anims.generateFrameNumbers(def.key, { start: 0, end: def.frames - 1 }),
        frameRate: def.fps,
        repeat: def.loop ? -1 : 0,
      })
    }

    for (const [name, def] of Object.entries(BOSS_SPRITES)) {
      if (!this.textures.exists(def.key)) {
        console.warn(`[PreloadScene] boss ${name} sprite unavailable; using placeholder`)
        continue
      }
      const animationKey = `boss-${name}`
      if (this.anims.exists(animationKey)) continue
      this.anims.create({
        key: animationKey,
        frames: this.anims.generateFrameNumbers(def.key, { start: 0, end: def.frames - 1 }),
        frameRate: def.fps,
        repeat: def.loop ? -1 : 0,
      })
    }

    for (const [name, def] of Object.entries(COLLECTIBLE_ANIMATIONS)) {
      const animationKey = `collectible-${name}`
      if (this.anims.exists(animationKey)) continue
      if (!def.frames.every((frame) => this.textures.exists(collectibleTextureKey(frame)))) {
        console.warn(`[PreloadScene] collectible ${name} frames unavailable; using placeholder`)
        continue
      }
      this.anims.create({
        key: animationKey,
        frames: def.frames.map((frame) => ({ key: collectibleTextureKey(frame) })),
        frameRate: def.fps,
        repeat: def.loop ? -1 : 0,
      })
    }

    this.scene.start(GameConfig.sceneKeys.mainMenu)
  }
}
