import type { Object3D } from 'three/webgpu'
import { trait } from 'koota'

export const Position = trait({ x: 0, y: 0, z: 0 })

/** `angle` is yaw in radians; systems advance it from `radiansPerSecond`. */
export const SpinSpeed = trait({ radiansPerSecond: 1, angle: 0 })

/** Bridge from the Koota entity to a scene-graph object. */
export const ObjectRef = trait(() => ({ object: null as Object3D | null }))
