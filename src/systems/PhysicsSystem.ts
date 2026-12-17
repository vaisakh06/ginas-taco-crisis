import Phaser from 'phaser'

export class PhysicsSystem {
  private readonly scene: Phaser.Scene

  constructor(scene: Phaser.Scene) {
    this.scene = scene
  }

  addStaticRectangle(
    x: number,
    y: number,
    width: number,
    height: number,
    color: number,
  ): Phaser.GameObjects.Rectangle {
    const rectangle = this.scene.add.rectangle(x, y, width, height, color)
    this.scene.physics.add.existing(rectangle, true)
    return rectangle
  }

  addDynamicRectangle(
    x: number,
    y: number,
    width: number,
    height: number,
    color: number,
  ): Phaser.GameObjects.Rectangle {
    const rectangle = this.scene.add.rectangle(x, y, width, height, color)
    this.scene.physics.add.existing(rectangle)
    return rectangle
  }

  addCollider(
    player: Phaser.GameObjects.GameObject,
    obstacle: Phaser.GameObjects.GameObject,
  ): void {
    this.scene.physics.add.collider(player, obstacle)
  }

  isBelowWorld(y: number, worldHeight: number): boolean {
    return y > worldHeight + 24
  }
}
