import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { Checkpoint } from '../entities/Checkpoint'
import { Collectible } from '../entities/Collectible'
import { Player } from '../entities/Player'
import { eventBus } from '../systems/EventBus'
import { InputSystem } from '../systems/InputSystem'
import { CameraSystem } from '../systems/CameraSystem'
import { PhysicsSystem } from '../systems/PhysicsSystem'
import { SaveSystem } from '../systems/SaveSystem'
import { RunState } from '../state/RunState'
import { cssColor } from '../utils/color'

const LEVEL_ID = 'core_loop_sandbox'
const WORLD_WIDTH = 1600
const WORLD_HEIGHT = 270
const PARTICLE_TEXTURE = 'core-pixel'
const SPAWN = { x: 60, y: 200 }
const FINISH_X = 1540

const DEATH_MESSAGES = [
  'Imagine losing to gravity.',
  'The tacos deserved better.',
  'Skill issue, respectfully.',
  'That was almost impressive.',
  'Gravity remains undefeated.',
  'Nobody saw that. Probably.',
]

const TACO_MESSAGES = [
  'Taco acquired. Justice is served.',
  'Evidence secured. Deliciously.',
  'One step closer to lunch.',
]

export class SandboxScene extends Phaser.Scene {
  private inputSystem!: InputSystem
  private physicsSystem!: PhysicsSystem
  private player!: Player
  private readonly collectibles: Collectible[] = []
  private readonly checkpoints: Checkpoint[] = []
  private runState!: RunState
  private save!: SaveSystem
  private respawning = false
  private invulnerableUntil = 0
  private deathMessageIndex = 0
  private tacoMessageIndex = 0

  constructor() {
    super(GameConfig.sceneKeys.sandbox)
  }

  create(): void {
    this.respawning = false
    this.invulnerableUntil = 0
    this.deathMessageIndex = 0
    this.tacoMessageIndex = 0
    this.collectibles.length = 0
    this.checkpoints.length = 0

    this.createParticleTexture()

    // Camera bounds alone do not extend Arcade's world. Keep the bottom open
    // so pits remain lethal while the rest of the sandbox is reachable.
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT + 64, true, true, true, false)

    this.physicsSystem = new PhysicsSystem(this)

    const grounds: ReadonlyArray<readonly [number, number]> = [
      [250, 500],
      [820, 400],
      [1370, 460],
    ]
    const platforms: ReadonlyArray<readonly [number, number, number, number]> = [
      [180, 210, 96, 12],
      [330, 170, 96, 12],
      [470, 130, 96, 12],
      [700, 210, 96, 12],
      [880, 170, 96, 12],
      [1040, 200, 80, 12],
      [1200, 160, 96, 12],
      [1420, 190, 96, 12],
    ]

    const obstacles: Phaser.GameObjects.Rectangle[] = []
    for (const [x, width] of grounds) {
      obstacles.push(
        this.physicsSystem.addStaticRectangle(x, 258, width, 24, GameConfig.palette.pastelGreen),
      )
    }
    for (const [x, y, width, height] of platforms) {
      obstacles.push(
        this.physicsSystem.addStaticRectangle(x, y, width, height, GameConfig.palette.cream),
      )
    }

    this.player = new Player(this, this.physicsSystem, SPAWN.x, SPAWN.y, (readyAt) =>
      this.runState.noteDash(readyAt),
    )
    for (const obstacle of obstacles) this.physicsSystem.addCollider(this.player.gameObject, obstacle)

    const cameraSystem = new CameraSystem(this, WORLD_WIDTH, WORLD_HEIGHT)
    cameraSystem.follow(this.player.gameObject)

    this.checkpoints.push(
      new Checkpoint('core_cp_mid', 760, 220, this),
      new Checkpoint('core_cp_late', 1280, 220, this),
    )

    const tacoPositions: ReadonlyArray<readonly [string, number, number]> = [
      ['core_taco_01', 100, 230],
      ['core_taco_02', 250, 230],
      ['core_taco_03', 350, 148],
      ['core_taco_04', 470, 108],
      ['core_taco_05', 700, 188],
      ['core_taco_06', 880, 148],
      ['core_taco_07', 1200, 138],
      ['core_taco_08', 1420, 168],
    ]
    const tulipPositions: ReadonlyArray<readonly [string, number, number]> = [
      ['core_tulip_01', 330, 124],
      ['core_tulip_02', 1200, 96],
    ]

    for (const [id, x, y] of tacoPositions) {
      this.collectibles.push(new Collectible(id, 'taco', x, y, this))
    }
    for (const [id, x, y] of tulipPositions) {
      this.collectibles.push(new Collectible(id, 'tulip', x, y, this))
    }

    this.runState = new RunState(LEVEL_ID, tacoPositions.length, tulipPositions.length, SPAWN)
    this.save = new SaveSystem()
    this.restoreProgress()
    this.persist()

    this.scene.launch(GameConfig.sceneKeys.hud, { runState: this.runState })

    this.inputSystem = new InputSystem(this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.inputSystem.destroy()
      this.scene.stop(GameConfig.sceneKeys.hud)
    })

    this.add
      .text(
        8,
        GameConfig.view.height - 60,
        'CORE LOOP SANDBOX\nA/D or arrows move · Space/W jump · Shift dash\nR restart · Del reset save · Esc menu',
        {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: cssColor(GameConfig.palette.cream),
          lineSpacing: 2,
        },
      )
      .setScrollFactor(0)
      .setDepth(500)

  }

  update(time: number, delta: number): void {
    const input = this.inputSystem.update()

    if (input.resetPressed) {
      this.save.update((draft) => {
        delete draft.progress[LEVEL_ID]
      })
      this.scene.restart()
      return
    }
    if (input.restartPressed) {
      this.persist()
      this.scene.restart()
      return
    }
    if (input.pausePressed) {
      this.persist()
      this.scene.start(GameConfig.sceneKeys.mainMenu)
      return
    }

    this.player.update(time, delta, input)
    if (this.respawning) return

    this.runState.tick(delta)
    for (const item of this.collectibles) item.update(time)

    if (!this.runState.completed) {
      this.checkCollectibles()
      this.checkCheckpoints()
      this.checkCompletion()
      if (this.physicsSystemBelowWorld()) this.die()
    }
  }

  private createParticleTexture(): void {
    if (this.textures.exists(PARTICLE_TEXTURE)) return
    const graphics = this.add.graphics()
    graphics.fillStyle(0xffffff, 1)
    graphics.fillRect(0, 0, 2, 2)
    graphics.generateTexture(PARTICLE_TEXTURE, 2, 2)
    graphics.destroy()
  }

  private checkCollectibles(): void {
    const player = this.player.gameObject
    for (const item of this.collectibles) {
      if (item.isCollected) continue
      if (Phaser.Math.Distance.Between(player.x, player.y, item.x, item.y) > 20) continue

      if (item.kind === 'taco') {
        if (!this.runState.collectTaco(item.id)) continue
        const text = TACO_MESSAGES[this.tacoMessageIndex % TACO_MESSAGES.length]
        this.tacoMessageIndex += 1
        eventBus.emit('hud:notify', { text, tone: 'good' })
      } else {
        if (!this.runState.collectTulip(item.id)) continue
        eventBus.emit('hud:notify', { text: 'A tulip. Gina is very calm about this.', tone: 'good' })
      }
      item.collect(this, PARTICLE_TEXTURE)
      this.persist()
    }
  }

  private checkCheckpoints(): void {
    const player = this.player.gameObject
    for (const checkpoint of this.checkpoints) {
      if (Math.abs(checkpoint.x - player.x) > 20) continue
      if (Math.abs(checkpoint.y - player.y) > 34) continue
      if (checkpoint.activate() && this.runState.activateCheckpoint(checkpoint.id, checkpoint.x, checkpoint.y)) {
        this.persist()
      }
    }
  }

  private checkCompletion(): void {
    if (this.player.gameObject.x < FINISH_X) return
    if (!this.runState.complete()) return
    this.player.setInputLocked(true)
    this.persist()
  }

  private physicsSystemBelowWorld(): boolean {
    return this.physicsSystem.isBelowWorld(this.player.gameObject.y, WORLD_HEIGHT)
  }

  private die(): void {
    if (this.respawning || this.time.now < this.invulnerableUntil) return
    this.respawning = true
    this.inputSystem.reset()
    this.player.setInputLocked(true)
    this.player.playDeath()

    const message = DEATH_MESSAGES[this.deathMessageIndex % DEATH_MESSAGES.length]
    this.deathMessageIndex += 1
    this.runState.die(message)
    this.persist()

    this.time.delayedCall(520, () => {
      this.player.reset(this.runState.checkpointX, this.runState.checkpointY)
      this.inputSystem.reset()
      this.runState.noteDash(0)
      this.invulnerableUntil = this.time.now + 600
      this.respawning = false
    })
  }

  private restoreProgress(): void {
    const saved = this.save.get().progress[LEVEL_ID]
    if (!saved) return
    const checkpoint = this.checkpoints.find((entry) => entry.id === saved.checkpointId)
    const validTacoIds = new Set(
      this.collectibles.filter((entry) => entry.kind === 'taco').map((entry) => entry.id),
    )
    const validTulipIds = new Set(
      this.collectibles.filter((entry) => entry.kind === 'tulip').map((entry) => entry.id),
    )
    this.runState.restore(
      {
        tacos: saved.tacos.filter((id) => validTacoIds.has(id)),
        tulips: saved.tulips.filter((id) => validTulipIds.has(id)),
        deaths: saved.deaths,
        checkpointId: checkpoint ? checkpoint.id : 'start',
        completed: saved.completed,
        elapsedMs: 0,
      },
      checkpoint ? { x: checkpoint.x, y: checkpoint.y } : SPAWN,
    )
    for (const item of this.collectibles) {
      if (this.runState.tacos.has(item.id) || this.runState.tulips.has(item.id)) item.markCollected()
    }
    checkpoint?.activate()
  }

  private persist(): void {
    const snapshot = this.runState.toSavedProgress()
    this.save.update((draft) => {
      const entry = draft.progress[LEVEL_ID] ?? {
        tacos: [],
        tulips: [],
        deaths: 0,
        checkpointId: 'start',
        completed: false,
        bestTimeMs: null,
      }
      entry.tacos = snapshot.tacos
      entry.tulips = snapshot.tulips
      entry.deaths = snapshot.deaths
      entry.checkpointId = snapshot.checkpointId
      if (this.runState.completed) {
        entry.completed = true
        if (entry.bestTimeMs === null || this.runState.elapsedMs < entry.bestTimeMs) {
          entry.bestTimeMs = Math.round(this.runState.elapsedMs)
        }
      }
      draft.progress[LEVEL_ID] = entry
    })
  }
}
