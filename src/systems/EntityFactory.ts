import Phaser from 'phaser'
import { ENTITY_TYPES, EntityDef, EntityType } from '../data/LevelData'
import { BossGetawayCat } from '../entities/BossGetawayCat'
import { Checkpoint } from '../entities/Checkpoint'
import { Collectible } from '../entities/Collectible'
import { EnemyCatSentry } from '../entities/EnemyCatSentry'
import { ForbiddenButton } from '../entities/ForbiddenButton'
import { MovingPlatform } from '../entities/MovingPlatform'
import { VaisakhNPC } from '../entities/VaisakhNPC'
import { GameConfig } from '../config/GameConfig'
import { PhysicsSystem } from './PhysicsSystem'
import { cssColor } from '../utils/color'

export interface CreatedEntities {
  grounds: Phaser.GameObjects.Rectangle[]
  platforms: Phaser.GameObjects.Rectangle[]
  movingPlatforms: MovingPlatform[]
  collectibles: Collectible[]
  checkpoints: Checkpoint[]
  enemies: EnemyCatSentry[]
  vaisakh: VaisakhNPC | null
  button: ForbiddenButton | null
  secretMarkers: Phaser.GameObjects.GameObject[]
  boss: BossGetawayCat | null
  finish: { x: number; y: number } | null
}

export class EntityFactory {
  private readonly scene: Phaser.Scene
  private readonly physics: PhysicsSystem

  constructor(scene: Phaser.Scene, physics: PhysicsSystem) {
    this.scene = scene
    this.physics = physics
  }

  createAll(definitions: EntityDef[]): CreatedEntities {
    const result: CreatedEntities = {
      grounds: [],
      platforms: [],
      movingPlatforms: [],
      collectibles: [],
      checkpoints: [],
      enemies: [],
      vaisakh: null,
      button: null,
      secretMarkers: [],
      boss: null,
      finish: null,
    }

    for (const def of definitions) {
      if (!ENTITY_TYPES.includes(def.type)) {
        console.warn(`[EntityFactory] unknown entity type: ${def.type} (${def.id})`)
        continue
      }
      this.createOne(def, result)
    }
    return result
  }

  private createOne(def: EntityDef, result: CreatedEntities): void {
    const type: EntityType = def.type
    switch (type) {
      case 'spawn':
        break
      case 'ground':
        result.grounds.push(
          this.physics.addStaticRectangle(
            def.x,
            def.y,
            def.width ?? 32,
            def.height ?? 24,
            GameConfig.palette.pastelGreen,
          ),
        )
        break
      case 'platform':
        result.platforms.push(
          this.physics.addStaticRectangle(
            def.x,
            def.y,
            def.width ?? 96,
            def.height ?? 12,
            GameConfig.palette.cream,
          ),
        )
        break
      case 'moving_platform':
        result.movingPlatforms.push(new MovingPlatform(this.scene, def))
        break
      case 'taco':
        result.collectibles.push(new Collectible(def.id, 'taco', def.x, def.y, this.scene))
        break
      case 'tulip':
        result.collectibles.push(new Collectible(def.id, 'tulip', def.x, def.y, this.scene))
        break
      case 'checkpoint':
        result.checkpoints.push(new Checkpoint(def.id, def.x, def.y, this.scene))
        break
      case 'enemy_cat':
        result.enemies.push(new EnemyCatSentry(this.scene, def))
        break
      case 'npc_vaisakh':
        result.vaisakh = new VaisakhNPC(this.scene, def)
        break
      case 'forbidden_button':
        result.button = new ForbiddenButton(this.scene, def)
        break
      case 'secret_area':
        // Small pastel petals and a question mark hint at the hidden ledge.
        result.secretMarkers.push(
          this.scene.add.rectangle(def.x, def.y - 12, 6, 4, GameConfig.palette.pastelGreen, 0.75),
          this.scene.add.rectangle(def.x + 14, def.y - 7, 4, 3, GameConfig.palette.pastelGreen, 0.55),
          this.scene.add.text(def.x + 20, def.y - 16, '?', {
            fontFamily: 'monospace',
            fontSize: '7px',
            color: cssColor(GameConfig.palette.paleLavender),
          }),
        )
        break
      case 'boss_trigger':
        break
      case 'boss':
        result.boss = new BossGetawayCat(this.scene, def.x, def.y)
        break
      case 'finish':
        result.finish = { x: def.x, y: def.y }
        break
    }
  }
}
