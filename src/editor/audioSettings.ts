/**
 * Inspector and scene-file data for an AudioPlayer node.
 * Playback uses AudioModule buses in src/webgl/modules/Audio.ts.
 */

export type AudioBusName = 'music' | 'ui'

export interface AudioSettings {
  /** Empty or a `res://` audio path. */
  stream: string
  bus: AudioBusName
  autoplay: boolean
  volume: number
  loop: boolean
  playing: boolean
}

const BUSES = new Set<AudioBusName>(['music', 'ui'])

export function defaultAudioSettings(): AudioSettings {
  return {
    stream: '',
    bus: 'music',
    autoplay: false,
    volume: 1,
    loop: false,
    playing: false,
  }
}

export function copyAudioSettings(settings: AudioSettings): AudioSettings {
  return { ...settings }
}

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isStreamPath(value: unknown): value is string {
  return typeof value === 'string' && (value === '' || value.startsWith('res://'))
}

export function isAudioSettings(value: unknown): value is AudioSettings {
  if (!value || typeof value !== 'object') return false
  const audio = value as AudioSettings
  return isStreamPath(audio.stream)
    && BUSES.has(audio.bus)
    && typeof audio.autoplay === 'boolean'
    && finite(audio.volume)
    && typeof audio.loop === 'boolean'
    && typeof audio.playing === 'boolean'
}

export function audioFromUnknown(value: unknown): AudioSettings {
  return isAudioSettings(value) ? copyAudioSettings(value) : defaultAudioSettings()
}

export function readAudio(object: { userData: Record<string, unknown> }): AudioSettings {
  return audioFromUnknown(object.userData.audio)
}

/** Keep volume in 0..1 and bus on the known set. */
export function sanitizeAudio(settings: AudioSettings): void {
  const defaults = defaultAudioSettings()
  if (!isStreamPath(settings.stream)) settings.stream = defaults.stream
  if (!BUSES.has(settings.bus)) settings.bus = defaults.bus
  if (!finite(settings.volume)) settings.volume = defaults.volume
  else settings.volume = Math.min(1, Math.max(0, settings.volume))
  if (typeof settings.autoplay !== 'boolean') settings.autoplay = defaults.autoplay
  if (typeof settings.loop !== 'boolean') settings.loop = defaults.loop
  if (typeof settings.playing !== 'boolean') settings.playing = defaults.playing
}

export function resetAudioField(settings: AudioSettings, defaults: AudioSettings, key: keyof AudioSettings): void {
  Object.assign(settings, { [key]: defaults[key] })
}
