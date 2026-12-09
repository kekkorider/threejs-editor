import { ContextModule } from 'three-start'
import { createWorld, type World } from 'koota'

export type EcsSystem = (world: World, delta: number) => void

/**
 * Owns the Koota entity world and runs ECS systems each frame.
 * Separate from PhysicsModule (crashcat). Do not step physics here.
 */
export class EcsModule extends ContextModule {
  world!: World

  private systems: EcsSystem[] = []

  onAwake(): void {
    this.world = createWorld()
  }

  onUpdate(): void {
    const delta = this.ctx.getDeltaTime()
    for (const system of this.systems) {
      system(this.world, delta)
    }
  }

  onDestroy(): void {
    this.systems = []
  }

  /** Append a system. Order is registration order. */
  addSystem(system: EcsSystem): void {
    this.systems.push(system)
  }

  /** Replace the full system list (P11 demos use a fixed set). */
  setSystems(systems: readonly EcsSystem[]): void {
    this.systems = [...systems]
  }
}
