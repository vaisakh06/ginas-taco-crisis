import Phaser from 'phaser'
import { GameConfig } from './config/GameConfig'
import { BootScene } from './scenes/BootScene'
import { PreloadScene } from './scenes/PreloadScene'
import { MainMenuScene } from './scenes/MainMenuScene'
import { SandboxScene } from './scenes/SandboxScene'
import { HUDScene } from './scenes/HUDScene'
import { LevelScene } from './scenes/LevelScene'
import { LevelCompleteScene } from './scenes/LevelCompleteScene'
import { PauseScene } from './scenes/PauseScene'
import { SettingsScene } from './scenes/SettingsScene'
import { cssColor } from './utils/color'

const { width, height } = GameConfig.view

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width,
  height,
  backgroundColor: cssColor(GameConfig.palette.darkPurple),
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width,
    height,
  },
  fps: {
    target: GameConfig.fps.target,
    forceSetTimeOut: GameConfig.fps.forceSetTimeOut,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: GameConfig.physics.gravity },
      debug: false,
    },
  },
  scene: [
    BootScene,
    PreloadScene,
    MainMenuScene,
    LevelScene,
    LevelCompleteScene,
    PauseScene,
    SettingsScene,
    SandboxScene,
    HUDScene,
  ],
})
