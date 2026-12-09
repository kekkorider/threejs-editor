import {
  AdditiveBlending,
  Color,
  Mesh,
  PlaneGeometry,
  SpriteNodeMaterial,
  Vector3,
  type ColorRepresentation,
  type Object3D,
  type WebGPURenderer,
} from 'three/webgpu'
import {
  Fn,
  If,
  atomicAdd,
  atomicStore,
  float,
  hash,
  instanceIndex,
  instancedArray,
  mix,
  uint,
  uniform,
  uv,
  vec3,
  vec4,
} from 'three/tsl'

export type ParticlesOptions = {
  capacity?: number
  lifetime?: number
  speed?: number
  size?: number
  color?: ColorRepresentation
  gravity?: Vector3
}

const DEFAULT_CAPACITY = 512
const EDIT_FIXED_FPS = 20
const PARK = 1e4

/**
 * WebGPU TSL compute particle burst pool.
 * Dead slots (life <= 0) are reused on emit. When no free slots remain, emit drops.
 */
export class Particles {
  readonly mesh: Mesh
  readonly capacity: number

  emitting = true

  private readonly renderer: WebGPURenderer
  private readonly positionLife: ReturnType<typeof instancedArray>
  private readonly velocity: ReturnType<typeof instancedArray>
  private readonly seed: ReturnType<typeof instancedArray>
  private readonly spawnCounter: ReturnType<typeof instancedArray>
  private readonly uDelta = uniform(0)
  private readonly uGravity = uniform(new Vector3(0, -2, 0))
  private readonly uEmitOrigin = uniform(new Vector3())
  private readonly uEmitCount = uniform(0, 'uint')
  private readonly uEmitSeed = uniform(0)
  private readonly uSpeed = uniform(2)
  private readonly uLifetime = uniform(0.8)
  private readonly uSize = uniform(0.15)
  private readonly uColor = uniform(new Color(0xffaa44))
  private readonly material: SpriteNodeMaterial
  private initCompute: { compute: unknown } | null = null
  private updateCompute: { compute: unknown } | null = null
  private resetCounterCompute: { compute: unknown } | null = null
  private emitCompute: { compute: unknown } | null = null
  private ready = false
  private failed = false
  private sleeping = true
  private busyUntil = 0
  private editAccum = 0
  private emitSerial = 1
  private disposed = false
  private lifetime = 0.8

  /**
   * @param host - Emitter marker. Draw mesh is parented to `host`'s scene root (world-space sim).
   */
  constructor(renderer: WebGPURenderer, host: Object3D, options: ParticlesOptions = {}) {
    this.renderer = renderer
    this.capacity = Math.max(1, Math.floor(options.capacity ?? DEFAULT_CAPACITY))
    this.lifetime = options.lifetime ?? 0.8
    this.uLifetime.value = this.lifetime
    this.uSpeed.value = options.speed ?? 2
    this.uSize.value = options.size ?? 0.15
    if (options.color != null) this.uColor.value.set(options.color)
    if (options.gravity) this.uGravity.value.copy(options.gravity)

    this.positionLife = instancedArray(this.capacity, 'vec4')
    this.velocity = instancedArray(this.capacity, 'vec4')
    this.seed = instancedArray(this.capacity, 'float')
    this.spawnCounter = instancedArray(1, 'uint').toAtomic()

    this.material = new SpriteNodeMaterial()
    this.material.transparent = true
    this.material.depthWrite = false
    this.material.blending = AdditiveBlending
    this.material.positionNode = this.positionLife.toAttribute().xyz
    this.material.scaleNode = Fn(() => {
      const life = this.positionLife.toAttribute().w
      const seed = this.seed.toAttribute()
      const fade = life.div(float(this.uLifetime)).clamp(0, 1)
      const size = mix(float(0.5), float(1.2), seed).mul(this.uSize).mul(fade)
      return life.greaterThan(0).select(size, float(0))
    })()
    this.material.colorNode = Fn(() => {
      const life = this.positionLife.toAttribute().w
      const fade = life.div(float(this.uLifetime)).clamp(0, 1)
      return vec4(this.uColor, fade)
    })()
    this.material.opacityNode = Fn(() => {
      const life = this.positionLife.toAttribute().w
      const circle = uv().sub(0.5).length().mul(2).oneMinus().saturate()
      const fade = life.div(float(this.uLifetime)).clamp(0, 1)
      return life.greaterThan(0).select(circle.mul(fade), float(0))
    })()

    this.mesh = new Mesh(new PlaneGeometry(1, 1), this.material)
    this.mesh.count = this.capacity
    this.mesh.frustumCulled = false
    this.mesh.castShadow = false
    this.mesh.receiveShadow = false
    this.mesh.name = 'GPUParticlesDraw'
    this.mesh.userData.editorHidden = true
    // World-space positions: keep draw mesh under the scene, not the moving host.
    const root = host.parent ?? host
    root.add(this.mesh)

    this.buildComputes()
    void this.bootstrap()
  }

  setConfig(options: ParticlesOptions): void {
    if (options.lifetime != null) {
      this.lifetime = options.lifetime
      this.uLifetime.value = options.lifetime
    }
    if (options.speed != null) this.uSpeed.value = options.speed
    if (options.size != null) this.uSize.value = options.size
    if (options.color != null) this.uColor.value.set(options.color)
    if (options.gravity) this.uGravity.value.copy(options.gravity)
  }

  /**
   * Spawn up to `count` free slots at origin.
   * Extra requests drop when the pool is full.
   */
  emit(origin: Vector3, count: number): void {
    if (this.disposed || this.failed || !this.ready || count <= 0) return
    this.uEmitOrigin.value.copy(origin)
    this.uEmitCount.value = Math.max(0, Math.floor(count))
    this.uEmitSeed.value = this.emitSerial++
    this.wake(this.lifetime)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.renderer.compute(this.resetCounterCompute as any)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.renderer.compute(this.emitCompute as any)
    } catch (error) {
      this.markFailed(error)
    }
  }

  /** Dispatch update when not sleeping. Edit mode throttles to ~20 FPS. */
  update(dt: number, opts?: { editMode?: boolean; visible?: boolean }): void {
    if (this.disposed || this.failed || !this.ready) return
    if (opts?.visible === false) {
      this.mesh.visible = false
      return
    }
    this.mesh.visible = true

    const now = performance.now() * 0.001
    if (this.sleeping && !this.emitting) return
    if (!this.emitting && now > this.busyUntil) {
      this.sleeping = true
      return
    }

    let step = dt
    if (opts?.editMode) {
      this.editAccum += dt
      const period = 1 / EDIT_FIXED_FPS
      if (this.editAccum < period) return
      step = this.editAccum
      this.editAccum = 0
    }

    this.uDelta.value = Math.min(step, 0.05)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.renderer.compute(this.updateCompute as any)
    } catch (error) {
      this.markFailed(error)
    }
  }

  clear(): void {
    if (this.disposed || this.failed || !this.ready || !this.initCompute) return
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.renderer.compute(this.initCompute as any)
      this.sleeping = true
      this.busyUntil = 0
    } catch (error) {
      this.markFailed(error)
    }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.material.dispose()
  }

  get isReady(): boolean {
    return this.ready && !this.failed
  }

  get hasFailed(): boolean {
    return this.failed
  }

  private wake(extraLife: number): void {
    this.sleeping = false
    this.busyUntil = Math.max(this.busyUntil, performance.now() * 0.001 + extraLife + 0.05)
  }

  private buildComputes(): void {
    const positionLife = this.positionLife
    const velocity = this.velocity
    const seedBuf = this.seed
    const spawnCounter = this.spawnCounter
    const uDelta = this.uDelta
    const uGravity = this.uGravity
    const uEmitOrigin = this.uEmitOrigin
    const uEmitCount = this.uEmitCount
    const uEmitSeed = this.uEmitSeed
    const uSpeed = this.uSpeed
    const uLifetime = this.uLifetime

    this.initCompute = Fn(() => {
      const pos = positionLife.element(instanceIndex)
      pos.assign(vec4(PARK, PARK, PARK, -1))
      velocity.element(instanceIndex).assign(vec4(0, 0, 0, 0))
      seedBuf.element(instanceIndex).assign(hash(instanceIndex.add(uint(1))))
    })().compute(this.capacity).setName('GPUParticlesInit')

    this.updateCompute = Fn(() => {
      const pos = positionLife.element(instanceIndex)
      const life = pos.w
      const vel = velocity.element(instanceIndex)
      If(life.greaterThan(0), () => {
        vel.xyz.addAssign(uGravity.mul(uDelta))
        pos.xyz.addAssign(vel.xyz.mul(uDelta))
        life.subAssign(uDelta)
        If(life.lessThanEqual(0), () => {
          pos.assign(vec4(PARK, PARK, PARK, -1))
          vel.assign(vec4(0, 0, 0, 0))
        })
      })
    })().compute(this.capacity).setName('GPUParticlesUpdate')

    this.resetCounterCompute = Fn(() => {
      atomicStore(spawnCounter.element(0), uint(0))
    })().compute(1).setName('GPUParticlesResetCounter')

    this.emitCompute = Fn(() => {
      const pos = positionLife.element(instanceIndex)
      const life = pos.w
      If(life.lessThanEqual(0), () => {
        const claimed = atomicAdd(spawnCounter.element(0), uint(1))
        If(claimed.lessThan(uEmitCount), () => {
          const base = hash(instanceIndex.add(uint(uEmitSeed)))
          const a = hash(instanceIndex.add(uint(uEmitSeed)).add(uint(17)))
          const b = hash(instanceIndex.add(uint(uEmitSeed)).add(uint(31)))
          const c = hash(instanceIndex.add(uint(uEmitSeed)).add(uint(47)))
          const dir = vec3(a.mul(2).sub(1), b.mul(1.5).add(0.25), c.mul(2).sub(1)).normalize()
          const spd = mix(float(0.4), float(1), base).mul(uSpeed)
          pos.xyz.assign(uEmitOrigin)
          life.assign(mix(uLifetime.mul(0.6), uLifetime, hash(instanceIndex.add(uint(uEmitSeed)).add(uint(3)))))
          velocity.element(instanceIndex).xyz.assign(dir.mul(spd))
          seedBuf.element(instanceIndex).assign(base)
        })
      })
    })().compute(this.capacity).setName('GPUParticlesEmit')
  }

  private async bootstrap(): Promise<void> {
    try {
      await this.renderer.init()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.renderer.compute(this.initCompute as any)
      this.ready = true
    } catch (error) {
      this.markFailed(error)
    }
  }

  private markFailed(error: unknown): void {
    if (this.failed) return
    this.failed = true
    this.ready = false
    console.warn('[GPUParticles] WebGPU compute failed; node is inert', error)
    this.mesh.visible = false
  }
}
