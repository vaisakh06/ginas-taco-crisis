export type SfxName = 'pickup' | 'checkpoint' | 'jump' | 'dash' | 'death' | 'boss-hit' | 'victory'

export interface SfxDef {
  startFreq: number
  endFreq: number
  durationMs: number
  type: OscillatorType
  gain: number
}

// Original synthesized tones; no samples or downloaded audio.
export const SFX_CATALOG: Record<SfxName, SfxDef> = {
  pickup: { startFreq: 880, endFreq: 1320, durationMs: 90, type: 'square', gain: 0.18 },
  checkpoint: { startFreq: 523, endFreq: 1046, durationMs: 220, type: 'triangle', gain: 0.2 },
  jump: { startFreq: 330, endFreq: 560, durationMs: 110, type: 'square', gain: 0.12 },
  dash: { startFreq: 640, endFreq: 180, durationMs: 120, type: 'sawtooth', gain: 0.1 },
  death: { startFreq: 392, endFreq: 130, durationMs: 320, type: 'triangle', gain: 0.2 },
  'boss-hit': { startFreq: 220, endFreq: 110, durationMs: 140, type: 'square', gain: 0.18 },
  victory: { startFreq: 523, endFreq: 1568, durationMs: 420, type: 'triangle', gain: 0.22 },
}

// Simple pentatonic loop; each step is [note, bass note].
export const MUSIC_STEPS: ReadonlyArray<readonly [number, number]> = [
  [523.25, 130.81], [659.25, 130.81], [783.99, 164.81], [659.25, 164.81],
  [587.33, 146.83], [698.46, 146.83], [880, 174.61], [698.46, 174.61],
  [523.25, 130.81], [783.99, 130.81], [659.25, 164.81], [587.33, 146.83],
]

export const MUSIC_STEP_MS = 260

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}

export class AudioSystem {
  private context: AudioContext | null = null
  private musicGain: GainNode | null = null
  private sfxGain: GainNode | null = null
  private musicTimer: ReturnType<typeof setInterval> | null = null
  private musicStep = 0
  private musicVolume = 0.6
  private sfxVolume = 0.8

  get unlocked(): boolean {
    return this.context !== null
  }

  get musicPlaying(): boolean {
    return this.musicTimer !== null
  }

  unlock(): void {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume()
      return
    }
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      const context = new Ctor()
      this.context = context
      this.musicGain = context.createGain()
      this.sfxGain = context.createGain()
      this.musicGain.connect(context.destination)
      this.sfxGain.connect(context.destination)
      this.applyVolumes()
    } catch {
      // Audio is optional; gameplay continues silently.
      this.context = null
    }
  }

  setVolumes(music: number, sfx: number): void {
    this.musicVolume = clampVolume(music)
    this.sfxVolume = clampVolume(sfx)
    this.applyVolumes()
  }

  playSfx(name: SfxName): void {
    const context = this.context
    if (!context || !this.sfxGain || this.sfxVolume <= 0) return
    const def = SFX_CATALOG[name]
    const now = context.currentTime
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = def.type
    oscillator.frequency.setValueAtTime(def.startFreq, now)
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, def.endFreq), now + def.durationMs / 1000)
    gain.gain.setValueAtTime(def.gain, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + def.durationMs / 1000)
    oscillator.connect(gain)
    gain.connect(this.sfxGain)
    oscillator.start(now)
    oscillator.stop(now + def.durationMs / 1000 + 0.02)
  }

  startMusic(): void {
    // Single timer guarantees no overlapping music.
    if (!this.context || this.musicTimer !== null) return
    this.musicStep = 0
    this.musicTimer = setInterval(() => this.playMusicStep(), MUSIC_STEP_MS)
    this.playMusicStep()
  }

  stopMusic(): void {
    if (this.musicTimer !== null) clearInterval(this.musicTimer)
    this.musicTimer = null
  }

  private playMusicStep(): void {
    const context = this.context
    if (!context || !this.musicGain) return
    const [note, bass] = MUSIC_STEPS[this.musicStep % MUSIC_STEPS.length]
    this.musicStep += 1
    this.playNote(note, 'triangle', 0.05, MUSIC_STEP_MS / 1000)
    if (this.musicStep % 4 === 0) this.playNote(bass, 'sine', 0.06, MUSIC_STEP_MS / 250)
  }

  private playNote(frequency: number, type: OscillatorType, gainValue: number, seconds: number): void {
    const context = this.context
    if (!context || !this.musicGain) return
    const now = context.currentTime
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = type
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(gainValue, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds)
    oscillator.connect(gain)
    gain.connect(this.musicGain)
    oscillator.start(now)
    oscillator.stop(now + seconds + 0.02)
  }

  private applyVolumes(): void {
    if (!this.context) return
    this.musicGain?.gain.setValueAtTime(this.musicVolume * 0.5, this.context.currentTime)
    this.sfxGain?.gain.setValueAtTime(this.sfxVolume, this.context.currentTime)
  }
}

export const audio = new AudioSystem()

export function playSfx(name: SfxName): void {
  audio.playSfx(name)
}
