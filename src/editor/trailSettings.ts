/**
 * Inspector and scene-file data for a Trail node.
 * Runtime uses src/webgl/vfx/Trail.ts.
 */

export interface TrailSettings {
  /** Godot-style path from the scene root, e.g. `World/TrailMover`. Empty = follow self. */
  targetPath: string
  maxPoints: number
  width: number
  minDistance: number
  enabled: boolean
  color: string
}

export function defaultTrailSettings(): TrailSettings {
  return {
    targetPath: '',
    maxPoints: 48,
    width: 0.12,
    minDistance: 0.05,
    enabled: true,
    color: '#66ccff',
  }
}

export function copyTrailSettings(settings: TrailSettings): TrailSettings {
  return { ...settings }
}

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isTrailSettings(value: unknown): value is TrailSettings {
  if (!value || typeof value !== 'object') return false
  const t = value as TrailSettings
  return typeof t.targetPath === 'string'
    && finite(t.maxPoints)
    && finite(t.width)
    && finite(t.minDistance)
    && typeof t.enabled === 'boolean'
    && typeof t.color === 'string'
    && t.color.length > 0
}

export function trailFromUnknown(value: unknown): TrailSettings {
  return isTrailSettings(value) ? copyTrailSettings(value) : defaultTrailSettings()
}

export function readTrail(object: { userData: Record<string, unknown> }): TrailSettings {
  return trailFromUnknown(object.userData.trail)
}

export function sanitizeTrail(settings: TrailSettings): void {
  const defaults = defaultTrailSettings()
  if (typeof settings.targetPath !== 'string') settings.targetPath = defaults.targetPath
  if (!finite(settings.maxPoints) || settings.maxPoints < 2) settings.maxPoints = defaults.maxPoints
  else settings.maxPoints = Math.min(256, Math.max(2, Math.floor(settings.maxPoints)))
  if (!finite(settings.width) || settings.width <= 0) settings.width = defaults.width
  if (!finite(settings.minDistance) || settings.minDistance < 0) settings.minDistance = defaults.minDistance
  if (typeof settings.enabled !== 'boolean') settings.enabled = defaults.enabled
  if (typeof settings.color !== 'string' || !settings.color) settings.color = defaults.color
}

export function resetTrailField(
  settings: TrailSettings,
  defaults: TrailSettings,
  key: keyof TrailSettings,
): void {
  Object.assign(settings, { [key]: defaults[key] })
}
