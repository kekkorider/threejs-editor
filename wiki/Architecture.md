# Architecture

This page is the code map.
The user tasks are on the other pages.

## Boot

`index.html` loads `src/main.ts`.
`main.ts` loads the custom element `<threejs-editor>`.
The element creates Vue and Pinia, then mounts `EditorPage`.
`vite.config.ts` enables the Vue plugin.
There is no router and no second HTML page.

`Viewport.vue` calls `useMountedScene`.
The hook is `src/editor/scene/useMountedScene.ts`.
A generation ticket ignores a late release from an old mount.

## One ThreeStart

`src/webgl/index.ts` builds one `ThreeStart`.
The name in that module is `starter`.
`bootScene(container)` boots once, then moves the canvas.
`releaseScene(container)` unmounts only when that container still owns the canvas.
Boot also warms the Meshopt sample at `/suzanne.meshopt.glb` through `AssetLoaderModule` (see [[Getting started]]).

The first `EditorState.attach` does this work.

1. Reparent the starter children under World.
2. Register those objects in the node map.
3. Add the grid, the environment, and `TransformControls`.
4. Load `readSceneFile` for the open path, or create a WorldEnvironment.
5. Subscribe to the frame update.

A second visit only calls `setChromeVisible(true)`.
Leave the viewport and `hideChrome` runs.
The nodes stay in the scene.

## Two layers

| Layer | File | Owns |
| --- | --- | --- |
| Engine | `src/editor/state.ts` | Nodes, Three.js objects, pick, save, signals. |
| Store | `src/editor/stores/editor.ts` | Vue state, menus, history, pointer binding. |

The store holds `engine` with `markRaw`.
Vue does not make the Three.js graph reactive.
After a mutation the store calls `touch`.
`touch` increments `revision`.
Computed snapshots read `revision` and then read the engine.

## Frame

`onFrame` runs from the Three.js update.
It aims lights that use Look at.
It syncs the view camera.
It updates camera helpers.
It updates selection boxes and light icons.

## Runtime modules

Registered modules live on `starter.ctx.modules` (see `src/types.d.ts`).

| Key | File | Owns |
| --- | --- | --- |
| `physics` | `src/webgl/modules/Physics.ts` | crashcat world (optional at boot) |
| `input` | `src/webgl/modules/Input.ts` | Actions, gamepad, pointer lock |
| `audio` | `src/webgl/modules/Audio.ts` | Listener and bus gains |
| `ecs` | `src/webgl/modules/Ecs.ts` | Koota world, traits, systems |
| `hud` | `src/webgl/modules/Hud.ts` | DOM overlay status, prompt, mute, Control tree |

`EcsModule` is separate from physics.
It owns a Koota `createWorld()` and runs systems in `onUpdate`.
Traits and systems live under `src/webgl/ecs/`.
Boot spawns a demo `EcsCube` whose transform is written from traits.
Physics bodies and input do not import `modules.ecs`.
To drop ECS, unregister `ecs` in `src/webgl/index.ts` and `src/types.d.ts`, and remove the demo spawn block. Leave `PhysicsModule` alone.

## Scripts and materials

`behaviors.ts` compiles a component with Sucrase.
`sceneApi.ts` is the bridge into groups and signals.
`bindSceneRuntime` connects that bridge in the `EditorState` constructor.
`tsl.ts` compiles a material with `new Function`.

## Save and undo

`sceneFile.ts` is the schema and the `localStorage` access.
`captureScene` and `applyScene` move between the live graph and a `SceneFile`.
`history.ts` stores pairs of those files.
Undo calls `restoreHistory`.

```mermaid
flowchart LR
  ui[Vue docks]
  store[useEditorStore]
  history[EditorHistory]
  engine[EditorState]
  three[ThreeStart]
  disk[localStorage]
  ui --> store
  store --> history
  store --> engine
  history --> engine
  engine --> three
  engine --> disk
```

## Files

| Path | Role |
| --- | --- |
| `src/editor/state.ts` | `EditorState` and `NODE_TYPES`. |
| `src/editor/stores/editor.ts` | Pinia store. |
| `src/editor/sceneFile.ts` | Scene schema and storage. |
| `src/editor/history.ts` | Undo stack. |
| `src/editor/behaviors.ts` | Component compile. |
| `src/editor/sceneApi.ts` | Script API. |
| `src/editor/signals.ts` | Signal names and `SignalBus`. |
| `src/editor/groups.ts` | Group names and global storage. |
| `src/editor/camera.ts` | Camera settings. |
| `src/editor/environment.ts` | WorldEnvironment settings. |
| `src/editor/geometry.ts` | Geometry catalog. |
| `src/editor/tsl.ts` | TSL presets and compile. |
| `src/editor/components/icons/lightIcons.ts` | Light badges, arrow, and spot cone. |
| `src/editor/editor.css` | Shared layout CSS. |
| `src/webgl/index.ts` | `ThreeStart` boot and debug shading. |
| `src/webgl/modules/Ecs.ts` | Koota ECS module (`modules.ecs`). |
| `src/webgl/ecs/` | ECS traits and systems. |
| `src/webgl/modules/Navigation.ts` | Recast navmesh bake and `findPath` (`modules.navigation`). |
| `src/webgl/vfx/Particles.ts` | WebGPU TSL compute particle bursts (`GPUParticles`). |
| `src/webgl/vfx/Trail.ts` | Object-follow ribbon trail. |

## See also

[[Getting started]]
[[Scene file format]]
[[Limits]]
[[Home]]
