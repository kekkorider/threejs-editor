import {
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  LoopOnce,
  LoopRepeat,
  Object3D,
  Quaternion,
  SkeletonHelper,
  Vector3,
  type SkinnedMesh,
} from 'three/webgpu'
import { Object3DBehaviour } from 'three-start'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'

/**
 * Plays glTF clips from the nearest `userData.importPath` model.
 * Built-in editor component (like Spin).
 */
export class AnimationPlayer extends Object3DBehaviour {
  clip = ''
  playing = true
  loop = true
  time = 0
  showBones = false

  private _mixer: AnimationMixer | null = null
  private _action: AnimationAction | null = null
  private _clips: AnimationClip[] = []
  private _root: Object3D | null = null
  private _helper: SkeletonHelper | null = null
  private _lastClip = ''
  private _lastLoop: boolean | null = null
  private _lastPlaying: boolean | null = null
  private _lastShowBones: boolean | null = null
  private _pose: { object: Object3D, position: Vector3, quaternion: Quaternion, scale: Vector3 }[] | null = null
  private _ready = false

  clipNames(): string[] {
    return this._clips.map((item) => item.name).filter(Boolean)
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
    if (!path || !loader) {
      this._ready = true
      return
    }
    let gltf: GLTF | undefined = loader.getModel(path)
    if (!gltf) {
      try {
        gltf = await loader.loadModels(path)
      } catch {
        this._ready = true
        return
      }
    }
    this._clips = gltf.animations ?? []
    this._root = this.object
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
    if (!this._mixer) return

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
