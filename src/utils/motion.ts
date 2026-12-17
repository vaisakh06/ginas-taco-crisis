let override: boolean | null = null

export function setReducedMotionOverride(value: boolean | null): void {
  override = value
}

export function systemPrefersReducedMotion(): boolean {
  try {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

export function prefersReducedMotion(): boolean {
  if (override !== null) return override
  return systemPrefersReducedMotion()
}
