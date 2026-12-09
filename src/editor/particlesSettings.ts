/**
 * Inspector and scene-file data for a GPUParticles node.
 * Runtime uses src/webgl/vfx/Particles.ts.
 */

export interface ParticlesSettings {
  capacity: number
  lifetime: number
  burstCount: number
  emitting: boolean
  emitInterval: number
  speed: number
  size: number
  color: string
  gravity: [number, number, number]
}

export function defaultParticlesSettings(): ParticlesSettings {
  return {
    capacity: 512,
    lifetime: 0.8,
    burstCount: 32,
    emitting: true,
    emitInterval: 1.5,
    speed: 2,
    size: 0.15,
    color: '#ffaa44',
    gravity: [0, -2, 0],
  }
}

export function copyParticlesSettings(settings: ParticlesSettings): ParticlesSettings {
  return {
    ...settings,
    gravity: [settings.gravity[0], settings.gravity[1], settings.gravity[2]],
  }
}

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isColor(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

export function isParticlesSettings(value: unknown): value is ParticlesSettings {
  if (!value || typeof value !== 'object') return false
  const p = value as ParticlesSettings
  return finite(p.capacity)
    && finite(p.lifetime)
    && finite(p.burstCount)
    && typeof p.emitting === 'boolean'
    && finite(p.emitInterval)
    && finite(p.speed)
    && finite(p.size)
    && isColor(p.color)
    && Array.isArray(p.gravity)
    && p.gravity.length === 3
    && p.gravity.every(finite)
}

export function particlesFromUnknown(value: unknown): ParticlesSettings {
  return isParticlesSettings(value) ? copyParticlesSettings(value) : defaultParticlesSettings()
}

export function readParticles(object: { userData: Record<string, unknown> }): ParticlesSettings {
  return particlesFromUnknown(object.userData.particles)
}

export function sanitizeParticles(settings: ParticlesSettings): void {
  const defaults = defaultParticlesSettings()
  if (!finite(settings.capacity) || settings.capacity < 1) settings.capacity = defaults.capacity
  else settings.capacity = Math.min(8192, Math.max(1, Math.floor(settings.capacity)))
  if (!finite(settings.lifetime) || settings.lifetime <= 0) settings.lifetime = defaults.lifetime
  if (!finite(settings.burstCount) || settings.burstCount < 0) settings.burstCount = defaults.burstCount
  else settings.burstCount = Math.floor(settings.burstCount)
  if (typeof settings.emitting !== 'boolean') settings.emitting = defaults.emitting
  if (!finite(settings.emitInterval) || settings.emitInterval < 0.05) settings.emitInterval = defaults.emitInterval
  if (!finite(settings.speed)) settings.speed = defaults.speed
  if (!finite(settings.size) || settings.size <= 0) settings.size = defaults.size
  if (!isColor(settings.color)) settings.color = defaults.color
  if (!Array.isArray(settings.gravity) || settings.gravity.length !== 3 || !settings.gravity.every(finite)) {
    settings.gravity = [...defaults.gravity]
  }
}

export function resetParticlesField(
  settings: ParticlesSettings,
  defaults: ParticlesSettings,
  key: keyof ParticlesSettings,
): void {
  if (key === 'gravity') {
    settings.gravity = [defaults.gravity[0], defaults.gravity[1], defaults.gravity[2]]
    return
  }
  Object.assign(settings, { [key]: defaults[key] })
}
