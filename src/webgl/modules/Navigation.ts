import { init } from 'recast-navigation'
import type { SoloNavMeshGeneratorConfig } from '@recast-navigation/generators'
import { Vector3, type Mesh } from 'three/webgpu'
import { ContextModule, ThreeContextEvents } from 'three-start'

/**
 * Owns Recast WASM init, navmesh bake, and path queries.
 * Separate from PhysicsModule and EcsModule. Does not drive CharacterController.
 *
 * three-start never calls module `onDestroy`. Resource teardown runs via
 * `ThreeContextEvents.Unmount` → `disposeResources` (and future rebake replaces).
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

  onAwake(): void {
    void this.bootstrap().finally(() => this._resolveReady())
    this.ctx.on(ThreeContextEvents.Unmount, this.disposeResources)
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

  /**
   * Bake a solo navmesh from walkable meshes. Replaces any previous bake.
   * Stub until Milestone 3.
   */
  bakeFromMeshes(
    _meshes: Mesh[],
    _config?: Partial<SoloNavMeshGeneratorConfig>,
  ): boolean {
    return false
  }

  /**
   * Straight corridor path. Empty when not ready, not baked, or unreachable.
   * Stub until Milestone 4.
   */
  findPath(_from: Vector3, _to: Vector3): Vector3[] {
    return []
  }

  /**
   * Owned teardown for navmesh / query / debug helpers.
   * Keeps `_ready`: WASM `init` survives canvas remount.
   */
  private disposeResources = (): void => {
    // M3+/M4: destroy NavMesh, NavMeshQuery, debug Line
  }
}
