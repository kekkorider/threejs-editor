import { init, NavMesh, NavMeshQuery } from 'recast-navigation'
import {
  generateSoloNavMesh,
  type SoloNavMeshGeneratorConfig,
} from '@recast-navigation/generators'
import { Matrix4, Vector3, type Mesh } from 'three/webgpu'
import { ContextModule, ThreeContextEvents } from 'three-start'

/** Bake defaults for ~1 m character scale (cell size 0.2). Radius/height are voxel units. */
const DEFAULT_BAKE: Partial<SoloNavMeshGeneratorConfig> = {
  cs: 0.2,
  ch: 0.2,
  walkableRadius: 2,
  walkableHeight: 10,
  walkableClimb: 2,
}

/**
 * Owns Recast WASM init, navmesh bake, and path queries.
 * Separate from PhysicsModule and EcsModule. Does not drive CharacterController.
 *
 * three-start never calls module `onDestroy`. Scene-bound debug teardown runs via
 * `ThreeContextEvents.Unmount`. NavMesh survives canvas remount; rebake replaces it.
 */
export class NavigationModule extends ContextModule {
  private _resolveReady: () => void = () => {}

  /**
   * Settles after the WASM bootstrap attempt.
   * Always a Promise from construction (safe to await before `onAwake`).
   * Resolves even when `init()` fails so scene boot is not stuck rejected.
   * Check `isReady` before bake / findPath.
   */
  readonly ready: Promise<void> = new Promise((resolve) => {
    this._resolveReady = resolve
  })

  private _ready = false
  private navMesh: NavMesh | null = null
  private query: NavMeshQuery | null = null

  onAwake(): void {
    void this.bootstrap().finally(() => this._resolveReady())
    this.ctx.on(ThreeContextEvents.Unmount, this.onUnmount)
    this.hookContextDispose()
  }

  /**
   * three-start `ctx.dispose()` does not call module teardown.
   * Wrap it so full app dispose frees NavMesh / NavMeshQuery WASM.
   * Remount-only `unmount()` still keeps the bake (see `onUnmount`).
   */
  private hookContextDispose(): void {
    const ctx = this.ctx as typeof this.ctx & { dispose?: () => void }
    const previous = ctx.dispose
    if (typeof previous !== 'function') return
    ctx.dispose = () => {
      this.disposeResources()
      previous.call(ctx)
    }
  }

  private async bootstrap(): Promise<void> {
    try {
      await init()
      this._ready = true
    } catch (error) {
      this._ready = false
      console.warn('[navigation] Recast init failed', error)
    }
  }

  get isReady(): boolean {
    return this._ready
  }

  /** True after a successful bake. */
  get hasNavMesh(): boolean {
    return this.navMesh !== null && this.query !== null
  }

  /**
   * Bake a solo navmesh from walkable meshes. Replaces any previous bake.
   * Returns false when not ready, geometry is empty, or Recast fails.
   */
  bakeFromMeshes(
    meshes: Mesh[],
    config?: Partial<SoloNavMeshGeneratorConfig>,
  ): boolean {
    if (!this._ready) {
      console.warn('[navigation] bake skipped: Recast not ready')
      return false
    }

    const extracted = extractPositionsAndIndices(meshes)
    if (!extracted) {
      console.warn('[navigation] bake skipped: no triangle geometry')
      return false
    }

    const { positions, indices } = extracted

    let result
    try {
      result = generateSoloNavMesh(positions, indices, {
        ...DEFAULT_BAKE,
        ...config,
      })
    } catch (error) {
      console.warn('[navigation] bake threw', error)
      return false
    }

    if (!result.success) {
      console.warn('[navigation] bake failed', result.error)
      return false
    }

    // Swap only after success so a failed bake keeps the previous mesh.
    const prevQuery = this.query
    const prevMesh = this.navMesh
    this.navMesh = result.navMesh
    this.query = new NavMeshQuery(result.navMesh)
    prevQuery?.destroy()
    prevMesh?.destroy()

    console.info('[navigation] bake ok', {
      positions: positions.length / 3,
      indices: indices.length / 3,
      tiles: result.navMesh.getMaxTiles(),
    })
    return true
  }

  /**
   * Straight corridor path. Empty when not ready, not baked, or unreachable.
   * Stub until Milestone 4.
   */
  findPath(_from: Vector3, _to: Vector3): Vector3[] {
    return []
  }

  /**
   * Full teardown of navmesh / query / debug. WASM `_ready` stays.
   * Called from wrapped `ctx.dispose()`; callers may also invoke directly.
   */
  disposeResources(): void {
    this.destroyDebug()
    this.destroyNav()
  }

  /** Canvas remount: drop scene-bound debug only. Keep baked navmesh. */
  private onUnmount = (): void => {
    this.destroyDebug()
  }

  private destroyNav(): void {
    this.query?.destroy()
    this.query = null
    this.navMesh?.destroy()
    this.navMesh = null
  }

  private destroyDebug(): void {
    // M4: remove path Line from the scene
  }
}

const _world = new Matrix4()
const _v = new Vector3()

/**
 * Flatten meshes into Recast positions/indices in world space.
 * Returns null when there are no triangles.
 */
function extractPositionsAndIndices(
  meshes: Mesh[],
): { positions: number[]; indices: number[] } | null {
  const positions: number[] = []
  const indices: number[] = []
  let vertexBase = 0

  for (const mesh of meshes) {
    mesh.updateWorldMatrix(true, false)
    _world.copy(mesh.matrixWorld)

    const geometry = mesh.geometry
    const positionAttr = geometry.getAttribute('position')
    if (!positionAttr) continue

    for (let i = 0; i < positionAttr.count; i++) {
      _v.fromBufferAttribute(positionAttr, i).applyMatrix4(_world)
      positions.push(_v.x, _v.y, _v.z)
    }

    const index = geometry.getIndex()
    if (index) {
      for (let i = 0; i < index.count; i++) {
        indices.push(vertexBase + index.getX(i))
      }
    } else {
      for (let i = 0; i < positionAttr.count; i++) {
        indices.push(vertexBase + i)
      }
    }

    vertexBase += positionAttr.count
  }

  if (indices.length < 3 || positions.length < 9) return null
  return { positions, indices }
}
