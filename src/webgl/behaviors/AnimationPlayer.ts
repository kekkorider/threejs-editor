import {
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  LoopOnce,
  LoopRepeat,
  MathUtils,
  Object3D,
  Quaternion,
  SkeletonHelper,
  Vector3,
  type SkinnedMesh,
} from 'three/webgpu'
import { Object3DBehaviour } from 'three-start'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'

export type AnimTrackProperty = 'position' | 'rotation' | 'scale'

export type AnimKey = {
  time: number
  value: [number, number, number]
}

export type AnimTrack = {
  property: AnimTrackProperty
  keys: AnimKey[]
}

const KEY_EPS = 1e-4

/**
 * Plays glTF clips from the nearest `userData.importPath` model.
 * Host transform keys (position / rotation deg / scale) scrub with `time`.
 * Built-in editor component (like Spin).
 */
export class AnimationPlayer extends Object3DBehaviour {
  clip = ''
  playing = true
  loop = true
  time = 0
  showBones = false
  /** Host transform tracks. Not a scalar inspector field; scene JSON under parameters.tracks. */
  tracks: AnimTrack[] = []

  private _mixer: AnimationMixer | null = null
  private _action: AnimationAction | null = null
  private _clips: AnimationClip[] = []
  private _root: Object3D | null = null
  private _helper: SkeletonHelper | null = null
  private _lastClip = ''
  private _lastLoop: boolean | null = null
  private _lastPlaying: boolean | null = null
  private _lastShowBones: boolean | null = null
  private _lastSampleTime: number | null = null
  private _pose: { object: Object3D, position: Vector3, quaternion: Quaternion, scale: Vector3 }[] | null = null
  private _ready = false

  clipNames(): string[] {
    return this._clips.map((item) => item.name).filter(Boolean)
  }

  /** Scrub range: longest of clip duration and last transform key, at least 1s. */
  durationHint(): number {
    const named = this._clips.find((item) => item.name === this.clip)
    const clipDur = this._action?.getClip().duration ?? named?.duration ?? 0
    let keyDur = 0
    for (const track of this.tracks) {
      for (const key of track.keys) keyDur = Math.max(keyDur, key.time)
    }
    return Math.max(clipDur, keyDur, 1)
  }

  /** Insert or replace a key on the host transform track. Values: position/scale world units; rotation degrees. */
  insertKey(property: AnimTrackProperty, time: number, value: [number, number, number]): void {
    let track = this.tracks.find((item) => item.property === property)
    if (!track) {
      track = { property, keys: [] }
      this.tracks.push(track)
    }
    const next: AnimKey = {
      time,
      value: [value[0], value[1], value[2]],
    }
    const index = track.keys.findIndex((key) => Math.abs(key.time - time) <= KEY_EPS)
    if (index >= 0) track.keys[index] = next
    else track.keys.push(next)
    track.keys.sort((left, right) => left.time - right.time)
    this._lastSampleTime = null
    this.sampleTracks(time)
  }

  /** Apply host transform from tracks at `time`. Rotation keys are degrees. */
  sampleTracks(time: number): void {
    if (!this.tracks.length) return
    for (const track of this.tracks) {
      if (!track.keys.length) continue
      const sample = sampleKeys(track.keys, time)
      if (!sample) continue
      if (track.property === 'position') {
        this.object.position.set(sample[0], sample[1], sample[2])
      } else if (track.property === 'scale') {
        this.object.scale.set(sample[0], sample[1], sample[2])
      } else {
        this.object.rotation.set(
          MathUtils.degToRad(sample[0]),
          MathUtils.degToRad(sample[1]),
          MathUtils.degToRad(sample[2]),
        )
      }
    }
    this._lastSampleTime = time
  }

  /** Rebuild mixer after import mesh children are attached (scene reload). */
  remountMixer(): void {
    if (!this._clips.length) return
    this._root = this.object
    this._mixer = new AnimationMixer(this._root)
    this._action = null
    this._lastClip = ''
    this._lastPlaying = null
    this.syncFromFields(true)
  }

  onAwake(): void {
    void this.bootstrap()
  }

  onUpdate(): void {
    if (!this._ready) return
    this.syncFromFields()
    if (this.playing && this._mixer) {
      this._mixer.update(this.ctx.getDeltaTime())
      if (this._action) this.time = this._action.time
    }
    if (this.tracks.length) this.sampleTracks(this.time)
  }

  onDestroy(): void {
    this.clearHelper()
    this._action?.stop()
    this._mixer?.stopAllAction()
    this._mixer = null
    this._action = null
    this._clips = []
    this._root = null
    this._ready = false
  }

  /** Snapshot current skeleton / transform pose before Play. */
  captureEditorPose(): void {
    const root = this._root ?? this.object
    const pose: NonNullable<typeof this._pose> = []
    root.traverse((object) => {
      pose.push({
        object,
        position: object.position.clone(),
        quaternion: object.quaternion.clone(),
        scale: object.scale.clone(),
      })
    })
    this._pose = pose
  }

  /** Stop mixer and restore pose captured before Play. */
  restoreEditorPose(): void {
    this.playing = false
    this._action?.stop()
    this._mixer?.stopAllAction()
    this._lastPlaying = false
    const pose = this._pose
    if (!pose) return
    for (const entry of pose) {
      entry.object.position.copy(entry.position)
      entry.object.quaternion.copy(entry.quaternion)
      entry.object.scale.copy(entry.scale)
    }
    this._pose = null
  }

  private async bootstrap(): Promise<void> {
    const path = this.findImportPath()
    const loader = this.ctx.modules.assetLoader
    this._root = this.object
    if (!path || !loader) {
      this._ready = true
      this.sampleTracks(this.time)
      return
    }
    let gltf: GLTF | undefined = loader.getModel(path)
    if (!gltf) {
      try {
        gltf = await loader.loadModels(path)
      } catch {
        this._ready = true
        this.sampleTracks(this.time)
        return
      }
    }
    this._clips = gltf.animations ?? []
    this._mixer = new AnimationMixer(this._root)
    if (!this.clip && this._clips[0]) this.clip = this._clips[0].name
    this._ready = true
    this.syncFromFields(true)
  }

  private findImportPath(): string | null {
    let current: Object3D | null = this.object
    while (current) {
      const path = current.userData.importPath
      if (typeof path === 'string' && path.length > 0) return path
      current = current.parent
    }
    return null
  }

  private syncFromFields(force = false): void {
    if (this._mixer) {
      if (force || this.clip !== this._lastClip || this.loop !== this._lastLoop) {
        this.bindClip()
      }

      if (force || this.playing !== this._lastPlaying) {
        if (this.playing) this._action?.play()
        else this._action?.stop()
        this._lastPlaying = this.playing
      }

      if (this._action && Number.isFinite(this.time)) {
        const duration = this._action.getClip().duration
        const next = duration > 0 ? ((this.time % duration) + duration) % duration : 0
        if (Math.abs(this._action.time - next) > 1e-4) this._action.time = next
      }

      if (force || this.showBones !== this._lastShowBones) {
        this.syncBones()
        this._lastShowBones = this.showBones
      }
    }

    if (this.tracks.length && (force || this._lastSampleTime === null || Math.abs((this._lastSampleTime ?? 0) - this.time) > 1e-6)) {
      this.sampleTracks(this.time)
    }
  }

  private bindClip(): void {
    if (!this._mixer) return
    this._action?.stop()
    const found = this._clips.find((item) => item.name === this.clip) ?? this._clips[0] ?? null
    if (!found) {
      this._action = null
      this._lastClip = this.clip
      this._lastLoop = this.loop
      return
    }
    this.clip = found.name
    this._action = this._mixer.clipAction(found)
    this._action.reset()
    this._action.setLoop(this.loop ? LoopRepeat : LoopOnce, Infinity)
    this._action.clampWhenFinished = !this.loop
    if (Number.isFinite(this.time)) this._action.time = this.time
    if (this.playing) this._action.play()
    this._lastClip = this.clip
    this._lastLoop = this.loop
    this._lastPlaying = this.playing
  }

  private syncBones(): void {
    this.clearHelper()
    if (!this.showBones || !this._root) return
    let skinned: SkinnedMesh | null = null
    this._root.traverse((object) => {
      if (skinned) return
      const mesh = object as SkinnedMesh
      if (mesh.isSkinnedMesh) skinned = mesh
    })
    if (!skinned) return
    this._helper = new SkeletonHelper(skinned)
    this._helper.name = 'SkeletonHelper'
    this._root.add(this._helper)
  }

  private clearHelper(): void {
    if (!this._helper) return
    this._helper.removeFromParent()
    this._helper = null
  }
}

function sampleKeys(keys: AnimKey[], time: number): [number, number, number] | null {
  if (!keys.length) return null
  if (time <= keys[0].time) return [...keys[0].value]
  const last = keys[keys.length - 1]
  if (time >= last.time) return [...last.value]
  for (let index = 0; index < keys.length - 1; index += 1) {
    const left = keys[index]
    const right = keys[index + 1]
    if (time < left.time || time > right.time) continue
    const span = right.time - left.time
    const alpha = span > 0 ? (time - left.time) / span : 0
    return [
      left.value[0] + (right.value[0] - left.value[0]) * alpha,
      left.value[1] + (right.value[1] - left.value[1]) * alpha,
      left.value[2] + (right.value[2] - left.value[2]) * alpha,
    ]
  }
  return [...last.value]
}

/** Parse scene `parameters.tracks` JSON onto the behaviour. */
export function readAnimationTracks(raw: unknown): AnimTrack[] {
  if (typeof raw !== 'string' || !raw.trim()) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const tracks: AnimTrack[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue
      const record = item as { property?: unknown, keys?: unknown }
      if (record.property !== 'position' && record.property !== 'rotation' && record.property !== 'scale') continue
      if (!Array.isArray(record.keys)) continue
      const keys: AnimKey[] = []
      for (const key of record.keys) {
        if (!key || typeof key !== 'object') continue
        const entry = key as { time?: unknown, value?: unknown }
        if (typeof entry.time !== 'number' || !Number.isFinite(entry.time)) continue
        if (!Array.isArray(entry.value) || entry.value.length < 3) continue
        const x = entry.value[0]
        const y = entry.value[1]
        const z = entry.value[2]
        if (typeof x !== 'number' || typeof y !== 'number' || typeof z !== 'number') continue
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue
        keys.push({ time: entry.time, value: [x, y, z] })
      }
      keys.sort((left, right) => left.time - right.time)
      tracks.push({ property: record.property, keys })
    }
    return tracks
  } catch {
    return []
  }
}

export function writeAnimationTracks(tracks: AnimTrack[]): string {
  return JSON.stringify(tracks)
}
