import { Audio, AudioListener, AudioLoader, Object3D } from 'three/webgpu'
import { ContextModule } from 'three-start'
import { getAudioImportSettings } from '../../editor/assetImport'

export type AudioBus = 'music' | 'ui'

export interface PlayAudioOptions {
  loop?: boolean
  volume?: number
}

const BUSES: readonly AudioBus[] = ['music', 'ui']
const DEMO_PATH = 'res://assets/demo.wav'

export class AudioModule extends ContextModule {
  private listener = new AudioListener()
  private buses = new Map<AudioBus, GainNode>()
  private volumes: Record<AudioBus, number> = { music: 1, ui: 1 }
  private _muted = false
  private masterVolume = 1
  private attachedTo: Object3D | null = null
  private unlocked = false
  private loader = new AudioLoader()
  /** Buffers keyed by `res://` (or absolute) path. Reimport does not replace a playing buffer. */
  private buffers = new Map<string, AudioBuffer>()
  private bufferLoads = new Map<string, Promise<AudioBuffer>>()
  private voices: Audio[] = []
  private nodeVoices = new Map<string, Audio>()
  private playbackPaused = false
  private gameplayDemo = false

  private onUnlock = () => {
    void this.unlock()
  }

  onAwake(): void {
    const ctx = this.listener.context
    for (const name of BUSES) {
      const gain = ctx.createGain()
      gain.gain.value = this.volumes[name]
      gain.connect(this.listener.getInput())
      this.buses.set(name, gain)
    }

    this.attachListenerTo(this.ctx.camera)

    window.addEventListener('pointerdown', this.onUnlock, { capture: true })
    window.addEventListener('keydown', this.onUnlock, { capture: true })
  }

  onUpdate(): void {
    if (!this.gameplayDemo || this.playbackPaused) return
    const input = this.ctx.modules.input
    if (!input?.actionPressed('jump')) return
    void this.play(DEMO_PATH, 'ui', { loop: false, volume: 1 }).catch((error) => {
      console.warn('[audio] jump ui failed', error)
    })
  }

  onDestroy(): void {
    window.removeEventListener('pointerdown', this.onUnlock, { capture: true })
    window.removeEventListener('keydown', this.onUnlock, { capture: true })

    this.stopAll()
    this.buffers.clear()
    this.bufferLoads.clear()
    this.nodeVoices.clear()

    for (const gain of this.buses.values()) {
      try {
        gain.disconnect()
      } catch {
        // already disconnected
      }
    }
    this.buses.clear()

    if (this.attachedTo) {
      this.attachedTo.remove(this.listener)
      this.attachedTo = null
    }
  }

  getListener(): AudioListener {
    return this.listener
  }

  /** Parent the Three.js listener under a camera or scene AudioListener node. */
  attachListenerTo(parent: Object3D): void {
    if (this.attachedTo === parent) return
    if (this.attachedTo) this.attachedTo.remove(this.listener)
    parent.add(this.listener)
    this.attachedTo = parent
  }

  getBusInput(group: AudioBus): GainNode {
    const gain = this.buses.get(group)
    if (!gain) throw new Error(`Unknown audio bus: ${group}`)
    return gain
  }

  /**
   * Route a Three.js Audio gain into a bus instead of the listener input.
   * Call after constructing `THREE.Audio` / `PositionalAudio`.
   */
  routeToBus(sourceGain: GainNode, group: AudioBus): void {
    try {
      sourceGain.disconnect()
    } catch {
      // not connected yet
    }
    sourceGain.connect(this.getBusInput(group))
  }

  setGroupVolume(group: AudioBus, value: number): void {
    const clamped = Math.min(1, Math.max(0, value))
    this.volumes[group] = clamped
    const gain = this.buses.get(group)
    if (gain) gain.gain.value = clamped
  }

  getGroupVolume(group: AudioBus): number {
    return this.volumes[group]
  }

  setMuted(muted: boolean): void {
    this._muted = muted
    this.listener.setMasterVolume(muted ? 0 : this.masterVolume)
  }

  get muted(): boolean {
    return this._muted
  }

  setMasterVolume(value: number): void {
    this.masterVolume = Math.min(1, Math.max(0, value))
    if (!this._muted) this.listener.setMasterVolume(this.masterVolume)
  }

  getMasterVolume(): number {
    return this.masterVolume
  }

  setPlaybackPaused(paused: boolean): void {
    this.playbackPaused = paused
    for (const sound of this.voices) {
      if (paused) {
        if (sound.isPlaying) sound.pause()
      } else if (!sound.isPlaying && sound.buffer) {
        sound.play()
      }
    }
  }

  /** Enable jump → ui one-shot while Play is active (Milestone 6 demo). */
  setGameplayDemo(active: boolean): void {
    this.gameplayDemo = active
  }

  async unlock(): Promise<void> {
    if (this.unlocked) return
    const ctx = this.listener.context
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume()
      } catch {
        return
      }
    }
    if (ctx.state === 'running') this.unlocked = true
  }

  /** Resolve `res://` through AssetLoader when present. */
  resolveUrl(pathOrUrl: string): string {
    const loader = this.ctx.modules.assetLoader
    if (loader) return loader.resolveUrl(pathOrUrl)
    return pathOrUrl
  }

  cacheKey(pathOrUrl: string): string {
    if (pathOrUrl.startsWith('res://')) return pathOrUrl
    const loader = this.ctx.modules.assetLoader
    if (loader) return loader.cacheKey(pathOrUrl)
    return pathOrUrl
  }

  /**
   * Decode and cache an audio file. Cached buffers stay until destroy.
   * A later reimport does not replace a buffer that is already playing.
   */
  loadBuffer(pathOrUrl: string): Promise<AudioBuffer> {
    const key = this.cacheKey(pathOrUrl)
    const hit = this.buffers.get(key)
    if (hit) return Promise.resolve(hit)

    const pending = this.bufferLoads.get(key)
    if (pending) return pending

    const href = this.resolveUrl(pathOrUrl)
    const load = this.loader.loadAsync(href).then((buffer) => {
      this.buffers.set(key, buffer)
      this.bufferLoads.delete(key)
      return buffer
    }).catch((error) => {
      this.bufferLoads.delete(key)
      throw error
    })

    this.bufferLoads.set(key, load)
    return load
  }

  getBuffer(pathOrUrl: string): AudioBuffer | null {
    return this.buffers.get(this.cacheKey(pathOrUrl)) ?? null
  }

  /**
   * Play a one-shot or looped clip on a bus.
   * Import sidecar loop/volume apply when opts omit those fields.
   */
  async play(pathOrUrl: string, bus: AudioBus, opts: PlayAudioOptions = {}): Promise<Audio> {
    await this.unlock()
    const buffer = await this.loadBuffer(pathOrUrl)
    const settings = pathOrUrl.startsWith('res://') ? getAudioImportSettings(pathOrUrl) : null
    const loop = opts.loop ?? settings?.loop ?? false
    const volume = opts.volume ?? settings?.volume ?? 1

    const sound = new Audio(this.listener)
    this.routeToBus(sound.gain, bus)
    sound.setBuffer(buffer)
    sound.setLoop(loop)
    sound.setVolume(Math.min(1, Math.max(0, volume)))
    const ended = sound.onEnded.bind(sound)
    sound.onEnded = () => {
      ended()
      this.forgetVoice(sound)
    }
    if (!this.playbackPaused) sound.play()
    this.voices.push(sound)

    return sound
  }

  /** Play (or replace) the voice owned by a scene AudioPlayer node id. */
  async playNode(nodeId: string, pathOrUrl: string, bus: AudioBus, opts: PlayAudioOptions = {}): Promise<Audio> {
    this.stopNode(nodeId)
    const sound = await this.play(pathOrUrl, bus, opts)
    this.nodeVoices.set(nodeId, sound)
    const ended = sound.onEnded.bind(sound)
    sound.onEnded = () => {
      ended()
      if (this.nodeVoices.get(nodeId) === sound) this.nodeVoices.delete(nodeId)
    }
    return sound
  }

  stopNode(nodeId: string): void {
    const sound = this.nodeVoices.get(nodeId)
    if (!sound) return
    if (sound.isPlaying) sound.stop()
    this.forgetVoice(sound)
    this.nodeVoices.delete(nodeId)
  }

  stopAll(): void {
    for (const sound of [...this.voices]) {
      if (sound.isPlaying) sound.stop()
      this.forgetVoice(sound)
    }
    this.voices.length = 0
    this.nodeVoices.clear()
  }

  /** Used by Milestone 6 demo. Safe to call from play mode. */
  async playDemoMusic(): Promise<Audio> {
    return this.play(DEMO_PATH, 'music', { loop: true })
  }

  private forgetVoice(sound: Audio): void {
    const index = this.voices.indexOf(sound)
    if (index !== -1) this.voices.splice(index, 1)
    for (const [id, voice] of this.nodeVoices) {
      if (voice === sound) this.nodeVoices.delete(id)
    }
  }
}
