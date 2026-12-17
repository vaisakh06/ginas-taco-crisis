import { RunState } from './RunState.ts'

export interface CompletionSummary {
  levelId: string
  tacos: number
  totalTacos: number
  tulips: number
  totalTulips: number
  deaths: number
  timeMs: number
}

export function buildCompletionSummary(run: RunState): CompletionSummary {
  return {
    levelId: run.levelId,
    tacos: run.tacos.size,
    totalTacos: run.totalTacos,
    tulips: run.tulips.size,
    totalTulips: run.totalTulips,
    deaths: run.deaths,
    timeMs: Math.round(run.elapsedMs),
  }
}

export function formatTime(timeMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(timeMs / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}
