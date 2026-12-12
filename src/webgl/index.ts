import * as THREE from "three/webgpu"
import {
  mrt,
  output,
  velocity,
  packNormalToRGB,
  normalView,
  screenUV,
  Fn,
  mix,
  step,
  vec3,
  float
} from 'three/tsl'
import {
  ThreeContextEvents,
  ThreeStart,
} from "three-start"
import { AssetLoaderModule } from './modules/AssetLoader'
import { OrbitControlsModule } from './modules/OrbitControls'
import { InspectorModule } from './modules/Inspector'
import { InputModule } from './modules/Input'
import { FollowCameraModule } from './modules/FollowCamera'
import { AudioModule } from './modules/Audio'
import { EcsModule } from './modules/Ecs'
import { NavigationModule } from './modules/Navigation'
import { HudModule } from './modules/Hud'
import { ObjectRef, Position, SpinSpeed, spinSystem, syncObject3DSystem } from './ecs'
import { physicsEnabled, readPhysicsState } from '../editor/physicsSettings'
import { ensureProject } from '../editor/projectFs'
import { Particles } from './vfx/Particles'
import { Trail } from './vfx/Trail'

import { DEFAULT_FLAGS, compileTSLMaterial, presetById } from '../editor/tsl'

//
// Setup
//
export const starter = new ThreeStart()

starter.addModules({
  assetLoader: new AssetLoaderModule(),
  orbitControls: new OrbitControlsModule(),
  inspector: new InspectorModule(),
  input: new InputModule(),
  followCamera: new FollowCameraModule(),
  audio: new AudioModule(),
  ecs: new EcsModule(),
  navigation: new NavigationModule(),
  hud: new HudModule(),
})

const { scene, renderer, camera, modules, scenePass, renderPipeline } = starter.ctx

let shadingMode: 'shaded' | 'debug' = 'shaded'
let applyShading: (mode: 'shaded' | 'debug') => void = (mode) => {
  shadingMode = mode
}

export function setViewportShading(mode: 'shaded' | 'debug'): void {
  applyShading(mode)
}

let bootPromise: Promise<void> | null = null

/** Boot the scene once, then move the same canvas into whichever route is showing. */
export function bootScene(container: HTMLDivElement): Promise<void> {
  if (!bootPromise) {
    bootPromise = bootOnce(container)
    return bootPromise
  }
  return bootPromise.then(() => {
    remountScene(container)
  })
}

/** Drop the canvas only if this container still owns it. */
export function releaseScene(container: HTMLDivElement): void {
  if (!starter.ctx.isMounted) return
  if (starter.ctx.canvasContainer !== container) return
  starter.unmount()
}

function remountScene(container: HTMLDivElement): void {
  if (starter.ctx.canvasContainer === container) return
  if (starter.ctx.isMounted) starter.unmount()
  starter.mount(container)
}

async function bootOnce(container: HTMLDivElement): Promise<void> {
await ensureProject()
if (physicsEnabled()) {
  const { PhysicsModule } = await import('./modules/Physics')
  starter.addModules({ physics: new PhysicsModule(readPhysicsState().world) })
}
starter.start()
starter.ctx.once(ThreeContextEvents.Mount, () => {
  createPostProcessing()
})

starter.mount(container)

await renderer.init()

renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap

modules.assetLoader.createKTX2Loader()

// P12: Recast WASM must init before bake / findPath (Milestones 3–4).
await modules.navigation.ready

// P10: independent bus defaults. Scene players start in play mode (Milestone 5).
modules.audio.setGroupVolume('music', 0.8)
modules.audio.setGroupVolume('ui', 1)

// Meshopt sample: produced by `pnpm assets:optimize` from public/suzanne.glb.
await modules.assetLoader.loadModels('/suzanne.meshopt.glb')
modules.assetLoader.getModel('suzanne')

// P5: Alt+click locks the pointer for mouse-look yaw while follow is enabled. Escape unlocks.
renderer.domElement.addEventListener('click', (event) => {
  if (!event.altKey) return
  modules.input.lockPointer()
})

//
// One cube. The Lit preset is the MeshStandardNodeMaterial default.
//
const lit = presetById('lit')
const cubeMaterial = compileTSLMaterial(lit.source, { ...DEFAULT_FLAGS })
cubeMaterial.name = lit.name
cubeMaterial.userData.tslSource = lit.source
const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), cubeMaterial)
cube.name = 'Cube'
cube.castShadow = true
scene.add(cube)

// P12: walkable floor for navmesh bake (XZ plane at y = 0).
const floorMaterial = compileTSLMaterial(lit.source, { ...DEFAULT_FLAGS })
floorMaterial.name = `${lit.name} Floor`
floorMaterial.userData.tslSource = lit.source
const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), floorMaterial)
floor.name = 'Floor'
floor.rotation.x = -Math.PI / 2
floor.receiveShadow = true
scene.add(floor)
floor.updateMatrixWorld(true)
if (!modules.navigation.isReady || !modules.navigation.bakeFromMeshes([floor])) {
  console.warn('[navigation] Floor bake did not succeed')
} else {
  // P12 M4: on-floor path has waypoints; off-floor fails clean.
  const onFloor = modules.navigation.findPath(
    new THREE.Vector3(-4, 0, -4),
    new THREE.Vector3(4, 0, 4),
  )
  modules.navigation.drawPath(onFloor)
  console.info('[navigation] on-floor path waypoints', onFloor.length)

  const offFloor = modules.navigation.findPath(
    new THREE.Vector3(0, 100, 0),
    new THREE.Vector3(4, 0, 4),
  )
  console.info('[navigation] off-floor path waypoints', offFloor.length)
}

// P11: trait-driven spin. Motion comes from EcsModule systems, not a behaviour.
const ecsCubeMaterial = compileTSLMaterial(lit.source, { ...DEFAULT_FLAGS })
ecsCubeMaterial.name = `${lit.name} Ecs`
ecsCubeMaterial.userData.tslSource = lit.source
const ecsCube = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), ecsCubeMaterial)
ecsCube.name = 'EcsCube'
ecsCube.castShadow = true
scene.add(ecsCube)

modules.ecs.setSystems([spinSystem, syncObject3DSystem])
modules.ecs.world.spawn(
  ObjectRef({ object: ecsCube }),
  Position({ x: 2, y: 0.5, z: 0 }),
  SpinSpeed({ radiansPerSecond: 1.2, angle: 0 }),
)

camera.position.set(6.2, 4.2, 7.4)
camera.lookAt(0, 0, 0)
modules.orbitControls.controls.target.set(0, 0, 0)
modules.orbitControls.controls.update()

// P13: dedicated TrailMover + Trail + GPUParticles auto burst (done-when proof).
const trailMoverMaterial = compileTSLMaterial(lit.source, { ...DEFAULT_FLAGS })
trailMoverMaterial.name = `${lit.name} TrailMover`
trailMoverMaterial.userData.tslSource = lit.source
const trailMover = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), trailMoverMaterial)
trailMover.name = 'TrailMover'
trailMover.position.set(0, 1.2, 3)
trailMover.castShadow = true
scene.add(trailMover)

const trail = new Trail(scene, trailMover, { maxPoints: 48, width: 0.1 })
const particles = new Particles(renderer as THREE.WebGPURenderer, trailMover, {
  capacity: 512,
  lifetime: 0.8,
  speed: 2.2,
  size: 0.12,
  color: 0xffaa44,
  gravity: new THREE.Vector3(0, -2, 0),
})
particles.emitting = true

let burstTimer = 0
const burstOrigin = new THREE.Vector3()
const particleMeshId = particles.mesh.uuid
starter.ctx.on(ThreeContextEvents.Update, () => {
  const dt = starter.ctx.getDeltaTime()
  const t = performance.now() * 0.001
  trailMover.position.set(Math.cos(t * 0.7) * 2.4, 1.2 + Math.sin(t * 1.3) * 0.35, 3 + Math.sin(t * 0.7) * 2.4)
  trailMover.updateMatrixWorld(true)
  trail.update(dt)
  burstTimer += dt
  if (particles.emitting && burstTimer >= 1.5) {
    burstTimer = 0
    trailMover.getWorldPosition(burstOrigin)
    particles.emit(burstOrigin, 32)
    if (particles.mesh.uuid !== particleMeshId) {
      console.warn('[particles] draw mesh was replaced; reuse failed')
    }
  }
  particles.update(dt, { editMode: false, visible: true })
})
console.info('[particles] P13 demo: TrailMover + Trail + GPUParticles auto burst (mesh', particleMeshId, ')')

// P14: DOM HUD status + mute (done-when proof). Interactive after first pointer (Play also enables).
modules.hud.setStatus('HUD ready')
modules.hud.setPrompt('Mute toggles audio without blocking the canvas')
modules.hud.setInteractive(true)
console.info('[hud] P14 demo: status + mute → audio.setMuted')

const hideProfiler = () => {
  try { starter.ctx.modules.inspector.inspector.setVisible(false) } catch { /* mounts lazily */ }
}
hideProfiler()
requestAnimationFrame(hideProfiler)
setTimeout(hideProfiler, 400)
}

//
// Post-processing and Inspector
//
function createPostProcessing(): void {
  scenePass.setMRT(
    mrt({
      output,
      velocity,
      normal: packNormalToRGB(normalView)
    })
  )

  const scenePassColor = scenePass.getTextureNode('output').toInspector('Output')
  scenePass.getLinearDepthNode().toInspector('Depth')
  const scenePassNormal = scenePass.getTextureNode('normal').toInspector('Normal')
  const scenePassVelocity = scenePass.getTextureNode('velocity').toInspector('Velocity')
  // The far plane is far beyond the starter scene, so raw linear depth
  // collapses the floor and cube into a white field. This window covers it.
  const depthDistance = scenePass.getViewZNode().abs().div(32).clamp(0, 1)

  const debugNode = Fn(() => {
    const depthView = vec3(depthDistance)
    // Velocity is an NDC offset per frame, so the raw buffer reads as black.
    // Scale it and center a stationary pixel on gray.
    const motion = scenePassVelocity.mul(48)
    const velocityView = vec3(motion.x, motion.y, float(0)).mul(0.5).add(0.5)
    const top = mix(scenePassColor.renderOutput(), depthView, step(0.5, screenUV.x))
    const bottom = mix(scenePassNormal, velocityView, step(0.5, screenUV.x))
    const out = mix(top, bottom, step(0.5, screenUV.y))

    return out
  })()

  const shadedNode = scenePassColor.renderOutput()
  applyShading = (mode) => {
    shadingMode = mode
    renderPipeline.outputNode = mode === 'debug' ? debugNode : shadedNode
    // Assigning outputNode does not rebuild the pipeline on its own.
    renderPipeline.needsUpdate = true
  }
  applyShading(shadingMode)
}
