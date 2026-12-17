import Phaser from 'phaser'
import { GameConfig } from '../config/GameConfig'
import { LEVEL_1, ROOMS, validateLevel } from '../data/LevelData'
import { Player } from '../entities/Player'
import { BossGetawayCat } from '../entities/BossGetawayCat'
import { eventBus } from '../systems/EventBus'
import { EntityFactory } from '../systems/EntityFactory'
import { EnvironmentRenderer } from '../systems/EnvironmentRenderer'
import { ParallaxRenderer } from '../systems/ParallaxRenderer'
import { InteriorRenderer } from '../systems/InteriorRenderer'
import { RooftopRenderer } from '../systems/RooftopRenderer'
import { ArenaRenderer } from '../systems/ArenaRenderer'
import { InputSystem } from '../systems/InputSystem'
import { CameraSystem } from '../systems/CameraSystem'
import { PhysicsSystem } from '../systems/PhysicsSystem'
import { SaveSystem } from '../systems/SaveSystem'
import { ComedyDirector, GagDefinition } from '../systems/comedy/ComedyDirector'
import { RunState } from '../state/RunState'
import { planRunStart } from '../state/RunStartPlan'
import { hasResumableRun, resolveStartMode } from '../state/SettingsState'
import { playSfx } from '../systems/AudioSystem'
import { dialogueIndexFromGagId } from '../state/VaisakhAnimationState'
import { buildCompletionSummary } from '../state/CompletionSummary'
import { VAISAKH_LINES } from '../entities/VaisakhNPC'
import { prefersReducedMotion } from '../utils/motion'
import { cssColor } from '../utils/color'
import { withinRadius } from '../utils/interactions'
import { playEffect } from '../systems/Effects'

const PARTICLE_TEXTURE = 'l1-pixel'
const LEVEL_ID = LEVEL_1.id
const DEATH_MESSAGES = [
  'Imagine losing to gravity.',
  'The tacos deserved better.',
  'Skill issue, respectfully.',
  'That was almost impressive.',
  'Gravity remains undefeated.',
  'Nobody saw that. Probably.',
]

export class LevelScene extends Phaser.Scene {
  private inputSystem!: InputSystem
  private physicsSystem!: PhysicsSystem
  private player!: Player
  private runState!: RunState
  private save!: SaveSystem
  private comedy!: ComedyDirector
  private entities!: ReturnType<EntityFactory['createAll']>
  private environment!: EnvironmentRenderer
  private parallax!: ParallaxRenderer
  private interior!: InteriorRenderer
  private rooftop!: RooftopRenderer
  private arena!: ArenaRenderer
  private boss!: BossGetawayCat | null
  private bossActive = false
  private hazard: Phaser.GameObjects.Rectangle | null = null
  private handledAttackIndex = -1
  private announcedAttackIndex = -1
  private lastHitAttackIndex = -1
  private respawning = false
  private invulnerableUntil = 0
  private deathMessageIndex = 0
  private tacoMessageIndex = 0
  private currentRoomId = ''
  private requestedMode: 'play' | 'continue' | 'replay' | 'resume' | undefined

  constructor() {
    super(GameConfig.sceneKeys.level)
  }

  init(data: { mode?: 'play' | 'continue' | 'replay' | 'resume' }): void {
    this.requestedMode = data?.mode
  }

  create(): void {
    this.respawning = false
    this.invulnerableUntil = 0
    this.deathMessageIndex = 0
    this.tacoMessageIndex = 0
    this.currentRoomId = ''
    this.bossActive = false
    this.hazard = null
    this.handledAttackIndex = -1
    this.announcedAttackIndex = -1
    this.lastHitAttackIndex = -1

    for (const error of validateLevel(LEVEL_1)) {
      console.warn(`[LevelScene] invalid level configuration: ${error}`)
    }

    this.createParticleTexture()
    this.physics.world.setBounds(
      0,
      0,
      LEVEL_1.worldWidth,
      LEVEL_1.worldHeight + 64,
      true,
      true,
      true,
      false,
    )
    this.physicsSystem = new PhysicsSystem(this)
    this.entities = new EntityFactory(this, this.physicsSystem).createAll(LEVEL_1.entities)
    this.parallax = new ParallaxRenderer(this)
    this.parallax.create()
    this.environment = new EnvironmentRenderer(this, this.entities)
    this.environment.create()
    this.interior = new InteriorRenderer(this)
    this.interior.create()
    this.rooftop = new RooftopRenderer(this)
    this.rooftop.create()
    this.arena = new ArenaRenderer(this)
    this.arena.create()

    this.player = new Player(this, this.physicsSystem, LEVEL_1.spawn.x, LEVEL_1.spawn.y, (readyAt) =>
      this.runState.noteDash(readyAt),
    )
    for (const obstacle of [...this.entities.grounds, ...this.entities.platforms]) {
      this.physicsSystem.addCollider(this.player.gameObject, obstacle)
    }
    for (const platform of this.entities.movingPlatforms) {
      this.physicsSystem.addCollider(this.player.gameObject, platform.gameObject)
    }

    new CameraSystem(this, LEVEL_1.worldWidth, LEVEL_1.worldHeight).follow(this.player.gameObject)

    this.runState = new RunState(LEVEL_ID, 12, 2, LEVEL_1.spawn)
    this.save = new SaveSystem()
    this.boss = this.entities.boss
    const mode = resolveStartMode(
      this.requestedMode,
      hasResumableRun(this.save.get().progress[LEVEL_ID]),
    )
    if (mode === 'continue') {
      this.restoreProgress()
    } else {
      // A fresh run must not inherit an old checkpoint.
      this.save.update((draft) => {
        delete draft.progress[LEVEL_ID]
      })
    }
    this.persist()

    this.comedy = new ComedyDirector(() => this.time.now)
    this.registerGags()

    this.scene.launch(GameConfig.sceneKeys.hud, { runState: this.runState })
    this.inputSystem = new InputSystem(this)
    this.events.on('game:action', (action: 'resume' | 'restart' | 'menu') => {
      if (action === 'resume') {
        this.inputSystem.reset()
      } else if (action === 'restart') {
        this.persist()
        this.scene.restart()
      } else {
        this.persist()
        this.scene.start(GameConfig.sceneKeys.mainMenu)
      }
    })
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off('game:action')
      this.inputSystem.destroy()
      for (const enemy of this.entities.enemies) enemy.destroy()
      this.entities.vaisakh?.destroy()
      this.boss?.destroy()
      this.environment.destroy()
      this.parallax.destroy()
      this.interior.destroy()
      this.rooftop.destroy()
      this.arena.destroy()
      this.scene.stop(GameConfig.sceneKeys.hud)
    })

    for (const room of LEVEL_1.rooms) {
      this.add
        .text(room.startX + 12, 18, room.name, {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: cssColor(GameConfig.palette.paleLavender),
        })
        .setDepth(100)
    }
    this.add
      .text(8, GameConfig.view.height - 26, 'E/USE: talk or press   ·   R restart   ·   Esc menu', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: cssColor(GameConfig.palette.cream),
      })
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
      this.scene.launch(GameConfig.sceneKeys.pause)
      this.scene.pause()
      return
    }

    this.player.update(time, delta, input)
    const currentRoom = ROOMS.find(
      (room) => this.player.gameObject.x >= room.startX && this.player.gameObject.x < room.endX,
    )
    if (currentRoom) this.currentRoomId = currentRoom.id
    if (input.dashPressed && this.currentRoomId === 'l1_04') this.comedy.trigger('room-enter')
    this.updateInteractionPrompts()
    // Keep parallax tracking the camera even while respawning; the camera
    // keeps moving during the death delay.
    this.parallax.update()
    if (this.respawning) return

    this.runState.tick(delta)
    for (const item of this.entities.collectibles) item.update(time)
    this.updatePlatforms(delta)
    this.environment.update()
    this.updateEnemies(delta)
    this.updateBoss(delta)
    this.checkCollectibles()
    this.checkCheckpoints()
    this.checkInteractions(input.interactPressed)
    this.checkSecretArea()
    this.checkBossTrigger()
    this.checkFinish()
    if (this.physicsSystem.isBelowWorld(this.player.gameObject.y, LEVEL_1.worldHeight)) this.die()
  }

  private createParticleTexture(): void {
    if (this.textures.exists(PARTICLE_TEXTURE)) return
    const graphics = this.add.graphics()
    graphics.fillStyle(0xffffff, 1)
    graphics.fillRect(0, 0, 2, 2)
    graphics.generateTexture(PARTICLE_TEXTURE, 2, 2)
    graphics.destroy()
  }

  private registerGags(): void {
    const gags: GagDefinition[] = [
      ...VAISAKH_LINES.map((text, index): GagDefinition => ({
        id: `gag_box_advice_${index + 1}`,
        trigger: 'npc',
        cooldownMs: 0,
        oncePerRun: true,
        oncePerVisit: false,
        text,
      })),
      {
        id: 'gag_sign_drop',
        trigger: 'room-enter',
        cooldownMs: 0,
        oncePerRun: true,
        oncePerVisit: false,
        text: 'The FREE TACOS sign falls over. It was clearly load-bearing.',
      },
      {
        id: 'gag_cat_slip',
        trigger: 'enemy-hit',
        cooldownMs: 1200,
        oncePerVisit: true,
        text: 'The cat slips on its own confidence. Respect.',
      },
      {
        id: 'gag_forbidden',
        trigger: 'button',
        cooldownMs: 8000,
        oncePerVisit: false,
        text: 'Congratulations. You pressed a button.',
        tone: 'bad',
      },
      {
        id: 'gag_boss_intro',
        trigger: 'boss-intro',
        cooldownMs: 0,
        oncePerRun: true,
        oncePerVisit: false,
        text: 'The Getaway Cat trips over its own cape. The fight has begun.',
      },
      {
        id: 'gag_secret',
        trigger: 'secret',
        cooldownMs: 0,
        oncePerRun: true,
        oncePerVisit: false,
        text: 'A secret nook! The tacos are quietly impressed.',
        tone: 'good',
      },
    ]
    for (const gag of gags) this.comedy.register(gag)
  }

  private updatePlatforms(delta: number): void {
    for (const platform of this.entities.movingPlatforms) {
      platform.update(delta)
      const player = this.player.gameObject
      const platformObject = platform.gameObject
      const playerBottom = player.y + 14
      const platformTop = platformObject.y - platformObject.height / 2
      const standing =
        Math.abs(playerBottom - platformTop) < 8 &&
        Math.abs(player.x - platformObject.x) < platformObject.width / 2 + 8 &&
        this.player.body.velocity.y >= -10
      if (standing) {
        player.x += platform.carryDelta
        this.player.body.x += platform.carryDelta
      }
    }
  }

  private updateEnemies(delta: number): void {
    const player = this.player.gameObject
    for (const enemy of this.entities.enemies) {
      enemy.update(delta)
      const contact = enemy.contact(
        player.x,
        player.y,
        this.player.body.velocity.y,
        this.time.now < this.invulnerableUntil,
      )
      if (contact === 'stomp') {
        enemy.defeat()
        this.player.body.setVelocityY(-320)
        this.comedy.trigger('enemy-hit')
        this.persist()
      } else if (contact === 'hurt') {
        this.die()
      }
    }
  }

  private updateBoss(delta: number): void {
    const boss = this.boss
    if (!boss || !this.bossActive) return
    boss.update(delta)
    boss.faceTowards(this.player.gameObject.x)
    // Keep updating visuals after defeat so the defeat animation can play;
    // BossState.update() is a no-op in that phase.
    if (boss.state.defeated) return

    if (boss.phase === 'telegraph' && this.announcedAttackIndex !== boss.state.attackIndex) {
      this.announcedAttackIndex = boss.state.attackIndex
      eventBus.emit('hud:notify', {
        text: `Incoming: ${boss.state.attack.replace('_', ' ')}!`,
        tone: 'bad',
      })
    }

    if (boss.state.attacking && this.handledAttackIndex !== boss.state.attackIndex) {
      this.handledAttackIndex = boss.state.attackIndex
      this.spawnBossHazard()
    }

    if (this.hazard && boss.state.phase !== 'attack') {
      this.hazard.destroy()
      this.hazard = null
    }

    if (this.hazard) {
      const player = this.player.gameObject
      if (
        Math.abs(player.x - this.hazard.x) < this.hazard.width / 2 + 8 &&
        Math.abs(player.y - this.hazard.y) < this.hazard.height / 2 + 14 &&
        this.time.now >= this.invulnerableUntil
      ) {
        this.die()
      }
    }

    const player = this.player.gameObject
    const nearBoss = Math.abs(player.x - boss.x) < 60
    if (
      boss.state.vulnerable &&
      boss.state.attackIndex !== this.lastHitAttackIndex &&
      nearBoss &&
      (this.player.body.velocity.x !== 0 || this.player.body.velocity.y > 0)
    ) {
      if (boss.hit()) {
        this.lastHitAttackIndex = boss.state.attackIndex
        playSfx('boss-hit')
        eventBus.emit('hud:notify', { text: `Direct hit! ${boss.state.health} left.`, tone: 'good' })
        if (boss.state.defeated) this.win()
        else this.persist()
      }
    }
  }

  private spawnBossHazard(): void {
    const boss = this.boss
    if (!boss) return
    this.hazard?.destroy()
    if (boss.state.attack === 'fakeout') {
      eventBus.emit('hud:notify', { text: 'The boss shrugs. Profound.', tone: 'info' })
      return
    }
    const width = boss.state.attack === 'charge' ? 140 : 22
    this.hazard = this.add.rectangle(
      boss.x - (boss.state.attack === 'charge' ? 100 : 60),
      boss.state.attack === 'charge' ? 252 : 230,
      width,
      boss.state.attack === 'charge' ? 14 : 12,
      GameConfig.palette.chiliRed,
    )
  }

  private checkCollectibles(): void {
    const player = this.player.gameObject
    for (const item of this.entities.collectibles) {
      if (item.isCollected) continue
      if (
        !withinRadius(
          item.logicalX - player.x,
          item.logicalY - player.y,
          GameConfig.interaction.collectRadius,
        )
      ) {
        continue
      }

      if (item.kind === 'taco') {
        if (!this.runState.collectTaco(item.id)) continue
        eventBus.emit('hud:notify', {
          text: ['Taco acquired. Justice is served.', 'Evidence secured. Deliciously.'][
            this.tacoMessageIndex % 2
          ],
          tone: 'good',
        })
        this.tacoMessageIndex += 1
      } else if (this.runState.collectTulip(item.id)) {
        eventBus.emit('hud:notify', { text: 'A tulip. Gina is very calm about this.', tone: 'good' })
      }
      item.collect(this, PARTICLE_TEXTURE)
      this.persist()
    }
  }

  private checkCheckpoints(): void {
    const player = this.player.gameObject
    for (const checkpoint of this.entities.checkpoints) {
      if (Math.abs(checkpoint.x - player.x) > 20 || Math.abs(checkpoint.y - player.y) > 34) continue
      if (checkpoint.activate() && this.runState.activateCheckpoint(checkpoint.id, checkpoint.x, checkpoint.y)) {
        this.comedy.resetVisit()
        this.persist()
      }
    }
  }

  private updateInteractionPrompts(): void {
    const player = this.player.gameObject
    const vaisakh = this.entities.vaisakh
    const button = this.entities.button
    vaisakh?.setPromptVisible(!this.respawning && vaisakh.isNear(player.x, player.y))
    vaisakh?.faceTowards(player.x)
    button?.setPromptVisible(!this.respawning && button.isNear(player.x, player.y))
  }

  private checkInteractions(interact: boolean): void {
    if (!interact) return
    const player = this.player.gameObject
    const vaisakh = this.entities.vaisakh
    const button = this.entities.button

    if (vaisakh && vaisakh.isNear(player.x, player.y)) {
      const gag = this.comedy.trigger('npc')
      if (gag) vaisakh.react(dialogueIndexFromGagId(gag.id))
      return
    }
    if (button && button.isNear(player.x, player.y)) {
      if (this.comedy.trigger('button')) {
        button.press(this)
        if (!prefersReducedMotion()) {
          this.fireConfetti(button.x, button.y)
          this.cameras.main.shake(180, 0.004)
        }
        this.time.delayedCall(1700, () =>
          eventBus.emit('hud:notify', { text: 'Absolutely nothing has been accomplished.', tone: 'info' }),
        )
      }
    }
  }

  private checkSecretArea(): void {
    const secret = LEVEL_1.entities.find((item) => item.type === 'secret_area')
    if (!secret) return
    const player = this.player.gameObject
    if (
      withinRadius(
        secret.x - player.x,
        secret.y - player.y,
        GameConfig.interaction.secretRadius,
      )
    ) {
      this.comedy.trigger('secret')
    }
  }

  private checkBossTrigger(): void {
    if (this.bossActive || !this.boss) return
    const trigger = LEVEL_1.entities.find((item) => item.type === 'boss_trigger')
    if (!trigger) return
    if (this.player.gameObject.x < trigger.x) return
    this.bossActive = true
    this.comedy.trigger('boss-intro')
  }

  private checkFinish(): void {
    if (this.boss && !this.boss.state.defeated) return
    const finish = this.entities.finish
    if (!finish || this.player.gameObject.x < finish.x) return
    this.win()
  }

  private win(): void {
    if (this.runState.completed) return
    this.runState.complete()
    this.player.setInputLocked(true)
    this.hazard?.destroy()
    this.hazard = null
    this.persist()
    eventBus.emit('hud:notify', {
      text: 'The tacos have been liberated. Society can finally heal.',
      tone: 'good',
    })
    this.time.delayedCall(GameConfig.timing.bossVictoryDelayMs, () => {
      this.scene.stop(GameConfig.sceneKeys.hud)
      this.scene.start(GameConfig.sceneKeys.levelComplete, {
        summary: buildCompletionSummary(this.runState),
      })
    })
  }

  private fireConfetti(x: number, y: number): void {
    const emitter = this.add.particles(x, y, PARTICLE_TEXTURE, {
      speed: { min: 60, max: 130 },
      lifespan: 700,
      quantity: 18,
      tint: [
        GameConfig.palette.lilac,
        GameConfig.palette.cream,
        GameConfig.palette.pastelGreen,
        GameConfig.palette.tacoShell,
      ],
      emitting: false,
    })
    emitter.explode(18)
    this.time.delayedCall(900, () => emitter.destroy())
  }

  private die(): void {
    if (this.respawning || this.time.now < this.invulnerableUntil) return
    this.respawning = true
    this.inputSystem.reset()
    this.player.setInputLocked(true)
    this.player.playDeath()
    playEffect(this, 'death', this.player.gameObject.x, this.player.gameObject.y)
    playSfx('death')

    const message = DEATH_MESSAGES[this.deathMessageIndex % DEATH_MESSAGES.length]
    this.deathMessageIndex += 1
    this.runState.die(message)
    this.persist()

    this.time.delayedCall(520, () => {
      this.player.reset(this.runState.checkpointX, this.runState.checkpointY)
      this.inputSystem.reset()
      this.entities.vaisakh?.clearReaction()
      this.runState.noteDash(0)
      this.invulnerableUntil = this.time.now + 600
      for (const enemy of this.entities.enemies) enemy.reset()
      for (const platform of this.entities.movingPlatforms) platform.reset()
      this.hazard?.destroy()
      this.hazard = null
      this.handledAttackIndex = -1
      this.announcedAttackIndex = -1
      this.lastHitAttackIndex = -1
      this.boss?.reset()
      if (this.bossActive) this.comedy.resetVisit()
      this.respawning = false
    })
  }

  private restoreProgress(): void {
    const saved = this.save.get().progress[LEVEL_ID]
    const validTacoIds = new Set(
      this.entities.collectibles.filter((item) => item.kind === 'taco').map((item) => item.id),
    )
    const validTulipIds = new Set(
      this.entities.collectibles.filter((item) => item.kind === 'tulip').map((item) => item.id),
    )
    const plan = planRunStart(saved, {
      validTacoIds,
      validTulipIds,
      checkpoints: this.entities.checkpoints.map((entry) => ({
        id: entry.id,
        x: entry.x,
        y: entry.y,
      })),
      levelSpawn: LEVEL_1.spawn,
    })

    this.runState.restore(
      {
        tacos: plan.tacos,
        tulips: plan.tulips,
        deaths: plan.deaths,
        checkpointId: plan.checkpointId,
        completed: false,
        elapsedMs: 0,
      },
      plan.spawn,
    )

    for (const item of this.entities.collectibles) {
      if (this.runState.tacos.has(item.id) || this.runState.tulips.has(item.id)) item.markCollected()
    }
    const checkpoint = this.entities.checkpoints.find((entry) => entry.id === plan.checkpointId)
    checkpoint?.activate()

    // A completed record must not keep acting as a resume point.
    if (plan.isReplay) {
      this.save.update((draft) => {
        const entry = draft.progress[LEVEL_ID]
        if (!entry) return
        entry.tacos = []
        entry.tulips = []
        entry.deaths = 0
        entry.checkpointId = 'start'
        entry.completed = false
      })
    }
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
      entry.completed = this.runState.completed
      if (this.runState.completed) {
        if (entry.bestTimeMs === null || this.runState.elapsedMs < entry.bestTimeMs) {
          entry.bestTimeMs = Math.round(this.runState.elapsedMs)
        }
      }
      draft.progress[LEVEL_ID] = entry
    })
  }
}
