import { AudioListener, Object3D } from 'three/webgpu'
import { ContextModule } from 'three-start'

export type AudioBus = 'music' | 'ui'

const BUSES: readonly AudioBus[] = ['music', 'ui']

export class AudioModule extends ContextModule {
  private listener = new AudioListener()
  private buses = new Map<AudioBus, GainNode>()
  private volumes: Record<AudioBus, number> = { music: 1, ui: 1 }
  private _muted = false
  private masterVolume = 1
  private attachedTo: Object3D | null = null
  private unlocked = false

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

  onDestroy(): void {
    window.removeEventListener('pointerdown', this.onUnlock, { capture: true })
    window.removeEventListener('keydown', this.onUnlock, { capture: true })

    this.stopAll()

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

  /** Reserved for owned voices in later milestones. */
  stopAll(): void {
    // no owned THREE.Audio instances yet
  }
}
