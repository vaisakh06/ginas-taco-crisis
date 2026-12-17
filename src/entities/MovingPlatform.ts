import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { EntityDef } from '../data/LevelData'

export class MovingPlatform {
  readonly gameObject: Phaser.GameObjects.Rectangle
  readonly room: string
  private readonly startX: number
  private readonly endX: number
  private readonly speed: number
  private direction = 1
  private deltaX = 0

  constructor(scene: Phaser.Scene, def: EntityDef) {
    this.room = def.room
    this.startX = def.x
    this.endX = def.endX ?? def.x
    this.speed = def.speed ?? 60
    this.gameObject = scene.add.rectangle(
      def.x,
      def.y,
      def.width ?? 80,
      def.height ?? 12,
      GameConfig.palette.cream,
    )
    scene.physics.add.existing(this.gameObject, true)
  }

  get carryDelta(): number {
    return this.deltaX
  }

  update(deltaMs: number): void {
    const delta = this.speed * (deltaMs / 1000) * this.direction
    let next = this.gameObject.x + delta
    if (next >= this.endX) {
      next = this.endX
      this.direction = -1
    } else if (next <= this.startX) {
      next = this.startX
      this.direction = 1
    }
    this.deltaX = next - this.gameObject.x
    this.gameObject.x = next
    ;(this.gameObject.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject()
  }

  reset(): void {
    this.gameObject.x = this.startX
    this.direction = 1
    this.deltaX = 0
    ;(this.gameObject.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject()
  }
}
