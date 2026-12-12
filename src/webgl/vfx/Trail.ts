import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicNodeMaterial,
  Vector3,
  type ColorRepresentation,
  type Object3D,
  type Scene,
} from 'three/webgpu'
import { Fn, float, mix, uniform, uv, vec4 } from 'three/tsl'

export type TrailOptions = {
  maxPoints?: number
  width?: number
  minDistance?: number
  color?: ColorRepresentation
}

const DEFAULT_MAX = 48

/**
 * Object-follow ribbon trail (Babylon TrailMesh style).
 * Not Godot per-particle trails.
 */
export class Trail {
  readonly mesh: Mesh

  private readonly geometry: BufferGeometry
  private readonly material: MeshBasicNodeMaterial
  private readonly positions: Float32Array
  private readonly uvs: Float32Array
  private readonly indices: Uint16Array
  private readonly points: Vector3[] = []
  private readonly maxPoints: number
  private width: number
  private minDistance: number
  private target: Object3D | null
  private enabled = true
  private disposed = false
  private readonly tmp = new Vector3()
  private readonly prev = new Vector3()
  private readonly side = new Vector3()
  private readonly up = new Vector3(0, 1, 0)
  private readonly uColor = uniform(new Color(0x66ccff))

  constructor(scene: Scene, target: Object3D | null, options: TrailOptions = {}) {
    this.target = target
    this.maxPoints = Math.max(2, Math.floor(options.maxPoints ?? DEFAULT_MAX))
    this.width = options.width ?? 0.12
    this.minDistance = options.minDistance ?? 0.05
    if (options.color != null) this.uColor.value.set(options.color)

    const vertCount = this.maxPoints * 2
    this.positions = new Float32Array(vertCount * 3)
    this.uvs = new Float32Array(vertCount * 2)
    this.indices = new Uint16Array((this.maxPoints - 1) * 6)

    let i = 0
    for (let s = 0; s < this.maxPoints - 1; s++) {
      const a = s * 2
      const b = a + 1
      const c = a + 2
      const d = a + 3
      this.indices[i++] = a
      this.indices[i++] = b
      this.indices[i++] = c
      this.indices[i++] = b
      this.indices[i++] = d
      this.indices[i++] = c
    }

    this.geometry = new BufferGeometry()
    this.geometry.setAttribute('position', new BufferAttribute(this.positions, 3))
    this.geometry.setAttribute('uv', new BufferAttribute(this.uvs, 2))
    this.geometry.setIndex(new BufferAttribute(this.indices, 1))

    this.material = new MeshBasicNodeMaterial()
    this.material.transparent = true
    this.material.depthWrite = false
    this.material.side = DoubleSide
    this.material.colorNode = Fn(() => {
      const fade = uv().x
      return vec4(this.uColor, mix(float(0), float(0.85), fade))
    })()

    this.mesh = new Mesh(this.geometry, this.material)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = false
    this.mesh.receiveShadow = false
    this.mesh.name = 'TrailRibbon'
    this.mesh.userData.editorHidden = true
    scene.add(this.mesh)
  }

  setTarget(target: Object3D | null): void {
    this.target = target
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled
    this.mesh.visible = enabled
  }

  setConfig(options: TrailOptions): void {
    if (options.width != null) this.width = options.width
    if (options.minDistance != null) this.minDistance = options.minDistance
    if (options.color != null) this.uColor.value.set(options.color)
  }

  reset(): void {
    this.points.length = 0
    this.positions.fill(0)
    this.geometry.attributes.position.needsUpdate = true
  }

  update(_dt: number): void {
    if (this.disposed || !this.enabled || !this.target) return
    this.target.getWorldPosition(this.tmp)
    const last = this.points[this.points.length - 1]
    if (!last || last.distanceToSquared(this.tmp) >= this.minDistance * this.minDistance) {
      this.points.push(this.tmp.clone())
      while (this.points.length > this.maxPoints) this.points.shift()
    }
    this.rebuild()
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.mesh.removeFromParent()
    this.geometry.dispose()
    this.material.dispose()
  }

  private rebuild(): void {
    const n = this.points.length
    if (n < 2) {
      this.positions.fill(0)
      this.geometry.attributes.position.needsUpdate = true
      return
    }

    for (let i = 0; i < this.maxPoints; i++) {
      const src = Math.min(i, n - 1)
      const p = this.points[src]!
      let dir: Vector3
      if (i === 0) {
        dir = this.prev.copy(this.points[1]!).sub(this.points[0]!)
      } else if (i >= n - 1) {
        dir = this.prev.copy(this.points[n - 1]!).sub(this.points[n - 2]!)
      } else {
        dir = this.prev.copy(this.points[i + 1]!).sub(this.points[i - 1]!)
      }
      if (dir.lengthSq() < 1e-8) dir.set(0, 0, 1)
      else dir.normalize()
      this.side.crossVectors(this.up, dir)
      if (this.side.lengthSq() < 1e-8) this.side.set(1, 0, 0)
      else this.side.normalize().multiplyScalar(this.width * 0.5)

      const vi = i * 2
      const o = vi * 3
      this.positions[o] = p.x - this.side.x
      this.positions[o + 1] = p.y - this.side.y
      this.positions[o + 2] = p.z - this.side.z
      this.positions[o + 3] = p.x + this.side.x
      this.positions[o + 4] = p.y + this.side.y
      this.positions[o + 5] = p.z + this.side.z

      const t = n <= 1 ? 0 : src / (n - 1)
      this.uvs[vi * 2] = t
      this.uvs[vi * 2 + 1] = 0
      this.uvs[vi * 2 + 2] = t
      this.uvs[vi * 2 + 3] = 1
    }

    this.geometry.attributes.position.needsUpdate = true
    this.geometry.attributes.uv.needsUpdate = true
    this.geometry.computeBoundingSphere()
  }
}
