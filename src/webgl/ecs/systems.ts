import type { World } from 'koota'
import { ObjectRef, Position, SpinSpeed } from './traits'

/** Advance yaw from SpinSpeed. */
export function spinSystem(world: World, delta: number): void {
  world.query(SpinSpeed).updateEach(([spin]) => {
    spin.angle += spin.radiansPerSecond * delta
  })
}

/** Copy Position + SpinSpeed.angle onto the linked Object3D. */
export function syncObject3DSystem(world: World, _delta: number): void {
  world.query(ObjectRef, Position, SpinSpeed).updateEach(([ref, pos, spin]) => {
    const object = ref.object
    if (!object) return
    object.position.set(pos.x, pos.y, pos.z)
    object.rotation.y = spin.angle
  })
}
