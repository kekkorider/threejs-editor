# Engine roadmap

This file is the main plan for the Three.js web game engine and its Godot-style editor.
Work one phase at a time.
When a phase is done, check its box here, update [GODOT.md](GODOT.md) if the feature is Godot-shaped, and update the matching wiki page in human-readable language (not STE100).

Session rules live in:

- [.cursor/skills/roadmap-phase/SKILL.md](.cursor/skills/roadmap-phase/SKILL.md)
- [.cursor/skills/engine-roadmap/SKILL.md](.cursor/skills/engine-roadmap/SKILL.md)
- [.cursor/skills/threejs-game-conventions/SKILL.md](.cursor/skills/threejs-game-conventions/SKILL.md)
- [.cursor/skills/translate-godot/SKILL.md](.cursor/skills/translate-godot/SKILL.md)

## Why this order

Unity, Unreal, and Godot share the same spine: edit a scene graph, play it, script behavior, move bodies, play animation and audio, find paths, draw effects, and ship levels.
This engine already has the editor spine and a thin runtime.
The phases below close the gaps from that spine outward.
Basic phases fix correctness and import.
Mid phases add gameplay systems other engines ship by default.
Late phases add depth (rendering, physics, tools) and optional products (netcode, XR, plugins).

## Stack to keep

| Piece       | Choice                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------- |
| Renderer    | Three.js via `three/webgpu` and `three/tsl`                                                     |
| Scene shell | `three-start` modules and `Object3DBehaviour`                                                   |
| Editor UI   | Vue 3, Pinia, custom element in `src/editor/`                                                   |
| Physics     | `crashcat`, world owned by [src/webgl/modules/Physics.ts](src/webgl/modules/Physics.ts)         |
| Tweens      | `gsap` for camera and UI motion only                                                            |
| Module events | `eventemitter3`                                                                               |
| Tooling     | Vite, TypeScript, pnpm, Node 24                                                                 |
| Debug view  | MRT split in `createPostProcessing` inside [src/webgl/index.ts](src/webgl/index.ts)             |
| Debug camera | [src/webgl/modules/OrbitControls.ts](src/webgl/modules/OrbitControls.ts)                      |

Register every new runtime module on `ThreeStartRegister` in [src/types.d.ts](src/types.d.ts) and in `starter.addModules` in [src/webgl/index.ts](src/webgl/index.ts).

## Gap map (Unity / Unreal / Godot → this engine)

| Area                         | Peers have                                              | This engine now                                      | First phase |
| ---------------------------- | ------------------------------------------------------- | ---------------------------------------------------- | ----------- |
| Editor shell / docks         | Full IDE                                                | Godot-like shell                                     | Done (F0)   |
| Scene tree / resources       | Prefabs, packs, import                                  | Scenes, meshes, materials, `res://`                  | Done (F0)   |
| Inspector / undo / play      | Property edit, history, play                            | Present; Stop restores timescale after Pause         | Done (P1)   |
| Project settings             | Project Settings window                                 | Dialog for preview + global groups; Physics panel separate | Done (P2) |
| Asset import                 | Import dock, compression, Meshopt                       | Import sidecars + Meshopt optimize/load              | Done (P3, P4) |
| Input                        | Action maps, gamepad, remapping                         | Actions + gamepad + pointer lock; no remap UI        | Done (P5)   |
| Cameras (gameplay)           | Follow, free look, cinemachine-style                    | Follow + orbit debug; no free look stack             | Done (P6)   |
| Character movement           | CharacterController / CharacterBody3D                   | Runtime kcc behaviour; no Create Node yet            | Done (P7)   |
| Animation                    | Skeleton, clips, blend trees, keys                      | Host transform keys on AnimationPlayer               | Done (P8–P9) |
| Audio                        | Buses, 2D/3D players                                    | Music/ui buses + AudioListener/AudioPlayer           | Done (P10)  |
| Simulation / ECS             | DOTS / MassEntity / custom                              | Koota via `EcsModule` (behaviours stay)              | P11         |
| Navigation                   | NavMesh, Recast                                         | Missing                                              | P12         |
| Particles / VFX              | GPU particles, trails                                   | Missing                                              | P13         |
| Game HUD / UI                | UGUI / UMG / Control                                    | No gameplay HUD                                      | P14         |
| Level flow                   | Scenes, sub-scenes, pause                               | Play mode only                                       | P15         |
| Profiling                    | Profiler, GPU timers                                    | Three.js inspector only                              | P16         |
| Material conventions         | One material authoring path                             | Mixed TSL files                                      | P17         |
| Physics depth                | Raycasts, sensors, joints, fixed step                   | Bodies + shapes                                      | P18–P20     |
| Rendering depth              | Bloom, SSAO, probes, LOD, batching                      | Debug MRT only                                       | P21–P23     |
| Terrain                      | Heightmaps / landscape                                  | Missing                                              | P24         |
| Timeline / cinematics        | Sequencer / Timeline                                    | Missing                                              | P25         |
| Networking                   | Netcode, replication                                    | Missing                                              | P26         |
| Export / platforms           | Build targets                                           | Vite web build only                                  | P27         |
| Plugins / AssetLib           | Marketplace, editor plugins                             | TSL presets only                                     | P28         |
| XR                           | OpenXR                                                  | Missing                                              | P29         |
| AI tools                     | Behavior trees, EQS                                     | Missing                                              | P30         |

## Rejected for this roadmap

Do not add these while implementing a phase.

- `bitECS` (use Koota when P11 lands)
- `XState` for boot/play/pause (a small module is enough)
- A GSAP ticker that drives the simulation loop
- `camera-controls` as a second input library (extend `Input` and follow camera instead)
- `three.quarks`, `three-nebula`, or other WebGL particle packs (TSL on WebGPU in P13)
- `troika-three-text` as the default HUD (HTML HUD in P14; 3D text only if a later phase asks)

## How a session runs

1. Read [engine-roadmap](.cursor/skills/engine-roadmap/SKILL.md) and [roadmap-phase](.cursor/skills/roadmap-phase/SKILL.md).
2. Take the first unchecked phase below, unless the user names a phase id (`P5`, `P12`, …).
3. Create and switch to a new git branch before any edits. A roadmap phase is a brand-new feature. Do not implement it on `main`. Use `roadmap/<phase-id>-<short-slug>` (example: `roadmap/p4-meshopt`). See [AGENTS.md](AGENTS.md).
4. If an earlier phase owns files this phase needs and those files are missing, stop and name the blocker. Do not implement the blocker in the same session.
5. Touch only the files that phase lists, plus registration files when a module is new.
6. Add only the library that phase names. "Custom" means no new `package.json` entry.
7. Run the done-when check. Mark the checkbox. Update the wiki page named in the phase. Update [GODOT.md](GODOT.md) when the feature is listed there.
8. Stop. Do not start the next phase.
9. Do not merge the feature branch into `main` until the human approves the feature. After the human approves, merge the feature branch into `main`.

## Status

### Foundations (done)

- [x] **F0** — Editor spine: shell, scene tree, viewport, inspector, scenes, `res://`, TSL, lights, WorldEnvironment, crashcat bodies, components, groups/signals, history, play

### Correctness and project tools

- [x] **P1** — Play pause/stop timescale and Limits wiki accuracy
- [x] **P2** — Project Settings panel
- [x] **P3** — Asset import settings (models, textures, audio stubs)
- [x] **P4** — Asset loader progress, unload, Meshopt pipeline

### Gameplay runtime base

- [x] **P5** — Input actions, gamepad, pointer lock
- [x] **P6** — Follow camera
- [x] **P7** — Character controller (`crashcat` `kcc`)
- [x] **P8** — Skeleton and AnimationPlayer nodes
- [x] **P9** — Animation keys in the inspector
- [x] **P10** — Audio module and audio nodes
- [x] **P11** — Koota ECS module (`EcsModule`)
- [ ] **P12** — Recast navigation
- [ ] **P13** — TSL particles and trails
- [ ] **P14** — HTML HUD module
- [ ] **P15** — Scene and level flow (boot / play / pause / unload)

### Polish and conventions

- [ ] **P16** — `three-perf` beside the inspector
- [ ] **P17** — TSL material file conventions
- [ ] **P18** — Make Unique on every shared resource type

### Physics depth

- [ ] **P19** — Raycast and sensor helpers on crashcat
- [ ] **P20** — Joints / constraints
- [ ] **P21** — Fixed timestep and transform interpolation

### Rendering depth

- [ ] **P22** — Game post-processing stack (keep debug MRT)
- [ ] **P23** — Instancing, `BatchedMesh`, LOD helpers
- [ ] **P24** — Reflection / light probes

### Advanced products

- [ ] **P25** — Terrain
- [ ] **P26** — Timeline / cinematics
- [ ] **P27** — Networking / multiplayer
- [ ] **P28** — Export and platform builds
- [ ] **P29** — Editor plugins and AssetLib expansion
- [ ] **P30** — XR
- [ ] **P31** — AI helpers (behavior trees or equivalent)

---

## F0 — Editor spine (done)

**Goal.** A Godot-like editor can author a Three.js scene on one shared canvas.

**Done when.** [GODOT.md](GODOT.md) "Already in place" matches the shipped docks, nodes, play, physics bodies, components, signals, history, and `res://` project files. Wiki pages under [wiki/](wiki/) describe those features.

---

## P1 — Play pause/stop and Limits accuracy

**Goal.** Pause then Stop leaves timescale and physics ready for the next Play. Wiki Limits matches the code.

**Library.** Custom.

**Files.**

- Play / pause paths in [src/editor/state.ts](src/editor/state.ts) and [src/editor/stores/editor.ts](src/editor/stores/editor.ts)
- [wiki/Limits.md](wiki/Limits.md)
- [wiki/Play-mode.md](wiki/Play-mode.md)

**Steps.**

1. On Stop after Pause, restore timescale and clear the paused flag so the next Play simulates.
2. Rewrite Limits: project files use `res://` / `projectFs`, not `localStorage` for scenes. Document Body collision fields in the inspector. Remove claims the code no longer matches.
3. Keep history and signal limits that are still true.

**Wiki.** [[Play mode]], [[Limits]]

**Done when.** Stop after Pause, then Play, steps physics again without a reload. Limits has no stale storage or collision claims.

---

## P2 — Project Settings panel

**Goal.** Project → Project Settings opens a panel that edits `res://settings.json` fields the editor already stores.

**Library.** Custom.

**Files.**

- New panel under `src/editor/components/panels/` or a dialog under `src/editor/components/dialogs/`
- [src/editor/components/layout/TopBar.vue](src/editor/components/layout/TopBar.vue)
- Settings read/write beside [src/editor/projectFs.ts](src/editor/projectFs.ts) / physics and preview sun helpers

**Steps.**

1. Enable the Project Settings menu item.
2. Show editable fields for physics defaults that do not already live only in the Physics panel, preview sun/environment defaults, and global groups summary, without duplicating every Physics panel control if that panel stays the physics source of truth.
3. Save to `res://settings.json` on apply.

**Wiki.** New [[Project settings]], update [[Interface]]

**Done when.** The menu opens the panel, a change writes `settings.json`, and a reload restores it.

---

## P3 — Asset import settings

**Goal.** A selected glTF, texture, or audio file in the File system can show import options and reimport.

**Library.** Custom. Reuse existing loaders.

**Files.**

- File dock / inspector import UI under `src/editor/`
- Import sidecar or fields stored next to the asset under `threejs-editor/`

**Steps.**

1. On select of a supported file type, show Import in the inspector or a dedicated Import dock section.
2. Persist scale, generate mipmaps / compression hints, and audio loop/volume defaults as data the loader reads.
3. Reimport refreshes the resource without a full page reload when possible.

**Wiki.** New [[Import]], update [[Limits]]

**Done when.** Changing an import option and reimporting updates the resource the scene uses. Godot "Not yet" import line moves to "Already in place" for the supported types.

---

## P4 — Asset loader progress, unload, Meshopt

**Goal.** Loading reports progress, assets can unload, and Meshopt glTF works beside Draco and KTX2.

**Library.** `@gltf-transform/cli` and `meshoptimizer` (dev). Runtime: Three.js `MeshoptDecoder`.

**Files.**

- [src/webgl/modules/AssetLoader.ts](src/webgl/modules/AssetLoader.ts)
- [package.json](package.json)
- Script under [scripts/](scripts/) if needed

**Steps.**

1. Emit `progress` via `eventemitter3` from `LoadingManager.onProgress`. Remove the console log.
2. Add unload helpers that dispose textures, geometries, and materials the loader created.
3. Call `setMeshoptDecoder` after Draco setup. Keep `/draco/` and `/basis/` paths.
4. Add `pnpm assets:optimize` with Meshopt compression. Document source vs output in one line.
5. Load one Meshopt glTF through the existing path.

**Wiki.** Update [[Architecture]] asset section if present; else note under [[Getting started]]

**Done when.** Progress fires, unload disposes, Meshopt glTF loads, KTX2 still works.

---

## P5 — Input actions, gamepad, pointer lock

**Goal.** Gameplay asks for actions, not key codes. Keyboard, gamepad, and pointer lock update one module.

**Library.** Custom. `PointerLockControls` from `three/addons/controls/PointerLockControls.js`.

**Files.**

- [src/webgl/modules/Input.ts](src/webgl/modules/Input.ts)
- [src/webgl/index.ts](src/webgl/index.ts) for a demo bind

**Steps.**

1. Keep `isPressed(code)`.
2. Ship actions: `moveForward`, `moveBack`, `moveLeft`, `moveRight` (WASD + left stick), `jump` (Space + gamepad button 0).
3. Expose `actionDown`, `actionPressed`, `actionReleased`. Poll `navigator.getGamepads()` in `onUpdate`.
4. Expose `lockPointer()`, `pointerLocked`, and look deltas. Clear deltas after read or end of frame.
5. Leave OrbitControls enabled. P6 owns camera placement.

**Wiki.** New [[Input]]

**Done when.** W or left stick reports `moveForward`. One Space tap reports `actionPressed('jump')` for one frame. Click lock sets `pointerLocked`.

---

## P6 — Follow camera

**Goal.** A follow camera tracks an `Object3D`. Orbit stays the debug camera.

**Library.** Custom. GSAP only for the on/off blend.

**Files.**

- [src/webgl/modules/FollowCamera.ts](src/webgl/modules/FollowCamera.ts) (new)
- [src/types.d.ts](src/types.d.ts)
- [src/webgl/index.ts](src/webgl/index.ts)

**Steps.**

1. `setTarget`, `setEnabled`, local offset, look-at height.
2. While enabled, disable orbit and place the camera from target + offset + yaw from P5 look deltas.
3. Short GSAP tween only when enabling or disabling.
4. Demo on an existing mesh.

**Wiki.** Update [[Cameras]]

**Done when.** Follow frames the target with mouse-look yaw while locked. Disable returns orbit. No GSAP ticker on the sim loop.

---

## P7 — Character controller

**Goal.** A mesh walks on the crashcat world via `kcc`. It is not a rigid `Body`.

**Library.** `crashcat` (installed). Confirm `kcc` signatures in the package before coding.

**Files.**

- [src/webgl/behaviors/physics/CharacterController.ts](src/webgl/behaviors/physics/CharacterController.ts) (new)
- [src/webgl/behaviors/physics/index.ts](src/webgl/behaviors/physics/index.ts)
- [src/webgl/index.ts](src/webgl/index.ts) demo
- Editor Create Node / Body sibling if the editor should spawn characters (optional in this phase; runtime behaviour is required)

**Steps.**

1. `CharacterController extends Object3DBehaviour` with capsule params.
2. `onAwake`: `capsule.create`, `kcc.create`, `filter.forWorld`.
3. `onUpdate` / `onBeforeRender`: read P5 actions, wish velocity, jump when `kcc.isSupported`, `kcc.update`, copy pose to the object.
4. Demo on the floor with a low step box.
5. Do not add fixed timestep, raycast API, sensors, or constraints here (P19–P21).

**Wiki.** Update [[Nodes]], [[Components]], [GODOT.md](GODOT.md) if a node is added

**Done when.** WASD / stick moves, steps work, jump works once per press while supported.

---

## P8 — Skeleton and AnimationPlayer

**Goal.** The editor and runtime can play glTF skinned clips on a skeleton.

**Library.** Three.js `AnimationMixer` / `Skeleton` (no new package).

**Files.**

- Node kinds and inspector under `src/editor/`
- Runtime behaviour or module under `src/webgl/`
- [src/editor/sceneFile.ts](src/editor/sceneFile.ts) schema

**Steps.**

1. Add Skeleton / bone visibility and AnimationPlayer node (or component) that lists clips from an imported glTF.
2. Play, pause, seek, loop. Sync draw with the mixer on the frame update.
3. Save clip name and playing state in the scene file where it makes sense.

**Wiki.** New [[Animation]], update [[Nodes]], [GODOT.md](GODOT.md)

**Done when.** A skinned glTF plays in the editor and in Play mode. Stop restores rest or last editor pose.

---

## P9 — Animation keys in the inspector

**Goal.** A property can receive a key once an AnimationPlayer exists.

**Library.** Custom. Depends on P8.

**Files.**

- Inspector keying UI
- Animation track storage in scene / animation resource

**Steps.**

1. Right-click or key button on supported properties (transform first).
2. Store tracks on the AnimationPlayer resource.
3. Scrubbing the player updates keyed properties.

**Wiki.** Update [[Animation]], [[Inspector]]

**Done when.** Keying position on a node and scrubbing the player moves that node.

---

## P10 — Audio module and audio nodes

**Goal.** Music and UI buses play in runtime. Editor has listener and player nodes.

**Library.** Custom (Three.js audio). Use `AudioListener`, `Audio`, and `AudioLoader`. Optional `PositionalAudio` later in the phase. Do not add Howler. Bus mix uses Web Audio `GainNode`s for `music` and `ui`. Milestone checklist: [P10-AUDIO.md](P10-AUDIO.md).

**Files.**

- [src/webgl/modules/Audio.ts](src/webgl/modules/Audio.ts) (new)
- Editor audio node kinds + inspector
- [src/types.d.ts](src/types.d.ts), [src/webgl/index.ts](src/webgl/index.ts)
- Small files under `public/` or `threejs-editor/`

**Steps.**

1. `AudioModule` owns a Three.js `AudioListener`, `music` and `ui` bus gains, mute, and per-bus volume.
2. Resume AudioContext on first pointer or key.
3. Create Node: `AudioListener`, `AudioPlayer` (map Godot names in [GODOT.md](GODOT.md). Do not put `3D` in the kind names).
4. Demo: jump plays UI; music on mount.

**Wiki.** New [[Audio]], update [[Nodes]], [GODOT.md](GODOT.md)

**Done when.** Music and UI volumes are independent. Mute silences both. An audio node appears in Create Node.

---

## P11 — Koota simulation

**Goal.** Koota owns some ECS traits. three-start still owns modules, behaviours, and the render loop. Physics stays in `PhysicsModule`.

**Library.** `koota`.

**Files.**

- [src/webgl/modules/Ecs.ts](src/webgl/modules/Ecs.ts) (new)
- [src/webgl/ecs/](src/webgl/ecs/)
- [src/types.d.ts](src/types.d.ts), [src/webgl/index.ts](src/webgl/index.ts)

**Steps.**

1. Read installed `koota` API. `createWorld`, traits, spawn, query.
2. `EcsModule` (`modules.ecs`) runs systems in `onUpdate`. Do not use `SimulationModule` (physics naming).
3. Demo: `Position` + `SpinSpeed` traits, sync system writes one `Object3D`.
4. Do not move `CharacterController` or `Body*` into Koota in this phase.

**Wiki.** Update [[Architecture]], [[Components]]

**Done when.** Demo mesh moves from traits. Removing the module leaves physics and input working.

---

## P12 — Recast navigation

**Goal.** Bake a navmesh and return a path.

**Library.** `@recast-navigation/core`, `recast-navigation` (`init`), `@recast-navigation/generators` for bake if needed.

**Files.**

- [src/webgl/modules/Navigation.ts](src/webgl/modules/Navigation.ts) (new)
- Registration files

**Steps.**

1. `await init()` once. Expose `ready`.
2. Bake from floor mesh. `findPath(from, to)` returns `Vector3[]` or `[]`.
3. Draw or log the path. Do not auto-drive the character in this phase.

**Wiki.** New [[Navigation]]

**Done when.** On-floor path has waypoints. Off-floor fails cleanly.

---

## P13 — TSL particles and trails

**Goal.** GPU particle burst and a trail on WebGPU via TSL.

**Library.** Custom.

**Files.**

- [src/webgl/vfx/Particles.ts](src/webgl/vfx/Particles.ts)
- [src/webgl/vfx/Trail.ts](src/webgl/vfx/Trail.ts)
- [src/webgl/index.ts](src/webgl/index.ts)

**Steps.**

1. Instanced or Points node material with age/seed. `emit(origin, count)`.
2. Trail ribbon from recent world positions of a target.
3. No post-processing dependency. No particle npm package.

**Wiki.** New [[Particles]]

**Done when.** Burst dies and reuses mesh. Trail follows a mover.

---

## P14 — HTML HUD

**Goal.** DOM overlay for gameplay status and mute.

**Library.** Custom.

**Files.**

- [src/webgl/modules/Hud.ts](src/webgl/modules/Hud.ts)
- Overlay root + CSS
- Registration files

**Steps.**

1. Overlay `pointer-events: none`; interactive children opt in.
2. `setStatus`, `setPrompt`, `setMuted`, `setVisible` (GSAP fade allowed).
3. Mute calls audio when P10 exists.

**Wiki.** New [[HUD]]

**Done when.** Status updates from code. Mute clicks without blocking the canvas elsewhere.

---

## P15 — Scene and level flow

**Goal.** Boot, play, pause, and unload a level's assets.

**Library.** Custom. Depends on P4 unload and benefits from P14.

**Files.**

- [src/webgl/modules/Flow.ts](src/webgl/modules/Flow.ts)
- Pause flag honored by Physics and CharacterController

**Steps.**

1. States `boot`, `play`, `pause` via `eventemitter3`.
2. Pause skips `updateWorld` and `kcc.update`. Renderer keeps drawing.
3. `loadLevel` / `unloadLevel` use asset unload from P4.
4. HUD status shows the state when P14 exists.

**Wiki.** Update [[Play mode]], [[Architecture]]

**Done when.** Pause freezes physics/character. Unload clears loader maps for that level. Second pause press resumes.

---

## P16 — three-perf

**Goal.** CPU and GPU frame time visible beside the Three.js inspector.

**Library.** `three-perf`.

**Files.**

- [src/webgl/modules/Inspector.ts](src/webgl/modules/Inspector.ts) or new `Stats.ts`
- Registration as needed

**Steps.**

1. Confirm constructor (`trackGPU`, `init`, `update`).
2. Place panel away from the inspector UI.
3. Leave MRT debug and renderer.info alone. No LOD/batching here.

**Wiki.** Update [[Viewport]] or [[Architecture]]

**Done when.** Stats show CPU and GPU time. Inspector still opens.

---

## P17 — TSL material conventions

**Goal.** One file shape for node materials under `src/webgl/materials/`.

**Library.** Custom.

**Files.**

- [src/webgl/materials/normal.ts](src/webgl/materials/normal.ts)
- [src/webgl/materials/matcap.ts](src/webgl/materials/matcap.ts)
- [src/webgl/materials/scale.ts](src/webgl/materials/scale.ts)
- [.cursor/skills/threejs-game-conventions/SKILL.md](.cursor/skills/threejs-game-conventions/SKILL.md)

**Steps.**

1. One export per file: a `Mesh*NodeMaterial` instance.
2. Shared uniforms as module-scope exports.
3. Record the pattern in the conventions skill.
4. Do not change `createPostProcessing`.

**Wiki.** Update [[TSL]]

**Done when.** The three files match the skill. Existing demo meshes still render.

---

## P18 — Make Unique for every shared resource

**Goal.** Any shared resource the inspector exposes can Make Unique like geometry and materials.

**Library.** Custom.

**Files.**

- Resource slot / inspector helpers
- Scene file writers

**Steps.**

1. List shared resource kinds that still lack Make Unique.
2. Implement copy-on-write to a new `res://` file and reassign the slot.
3. Cover animation and audio resources if those phases already landed; otherwise do geometry/material gaps first and extend the list in Limits.

**Wiki.** Update [[Geometry and materials]], [[Limits]]

**Done when.** Make Unique on each listed kind creates a new file and breaks the share link.

---

## P19 — Raycast and sensor helpers

**Goal.** Gameplay code can raycast and use sensor overlaps on the crashcat world.

**Library.** `crashcat` APIs already in the package. Confirm names before coding.

**Files.**

- Helpers on [src/webgl/modules/Physics.ts](src/webgl/modules/Physics.ts) or `src/webgl/physics/`
- Optional editor gizmo later; runtime API required here

**Steps.**

1. Wrap raycast and shape-cast results into plain data (points, normals, objects).
2. Sensor / trigger bodies that report enter/exit without a full contact solve when crashcat supports it.
3. One demo from a component script.

**Wiki.** Update physics docs / new [[Physics]]

**Done when.** A demo ray hits a static body and a sensor reports enter/exit.

---

## P20 — Joints and constraints

**Goal.** Two bodies can be linked with a supported crashcat joint.

**Library.** `crashcat`.

**Files.**

- Behaviour or node for a joint
- Inspector fields
- Scene schema

**Steps.**

1. Pick one joint type the library supports well (hinge or fixed).
2. Create Node or component with anchors.
3. Play simulates the constraint. Stop restores editor poses.

**Wiki.** Update [[Physics]], [[Nodes]]

**Done when.** Two dynamic bodies stay linked under gravity in Play.

---

## P21 — Fixed timestep and interpolation

**Goal.** Physics steps at a fixed dt. Rendered transforms interpolate.

**Library.** Custom on top of crashcat.

**Files.**

- [src/webgl/modules/Physics.ts](src/webgl/modules/Physics.ts)
- Body sync paths

**Steps.**

1. Accumulator with clamped max steps per frame.
2. Interpolate rendered pose between previous and current physics pose for dynamics.
3. Keep pause behavior from P15.

**Wiki.** Update [[Physics]]

**Done when.** Low and high frame rates keep stable motion. No spiral of death under hitch.

---

## P22 — Game post-processing stack

**Goal.** Optional bloom (and one more effect) for Play, without removing the debug MRT split.

**Library.** Prefer Three.js WebGPU node post-processing already used by the debug path. Confirm APIs before adding packages.

**Files.**

- Post stack module or extension of `createPostProcessing`
- Editor/debug toggle to pick shaded vs debug MRT vs game stack

**Steps.**

1. Keep debug MRT available.
2. Add a game stack with bloom and one of SSAO or tone mapping controls.
3. Document how to toggle in the Debug menu.

**Wiki.** Update [[Viewport]], [[World environment and grid]]

**Done when.** Play can show bloom. Debug Split still works.

---

## P23 — Instancing, BatchedMesh, LOD

**Goal.** Helpers to draw many similar meshes and swap LOD without a new rendering toolkit package.

**Library.** Custom on Three.js `InstancedMesh`, `BatchedMesh`, `LOD`.

**Files.**

- `src/webgl/perf/` or behaviours under `src/webgl/behaviors/`
- Optional editor node later

**Steps.**

1. Helper to build an `InstancedMesh` from a prototype.
2. LOD helper that swaps children by distance.
3. Demo with many instances and two LOD levels.

**Wiki.** New [[Performance]]

**Done when.** Demo keeps interactive frame time with far more instances than unique meshes.

---

## P24 — Reflection and light probes

**Goal.** A probe captures the scene for reflections or ambient, editable in the editor.

**Library.** Three.js probe / PMREM path on WebGPU. Confirm support before coding.

**Files.**

- Probe node + inspector
- Runtime update path

**Steps.**

1. Add a probe node kind.
2. Bake or realtime update as the renderer allows.
3. Materials that read the probe show a visible difference.

**Wiki.** Update [[Lights]], [[World environment and grid]]

**Done when.** Moving a metal material near the probe changes reflections in Play.

---

## P25 — Terrain

**Goal.** A heightfield or mesh terrain with collision.

**Library.** Custom + crashcat heightfield or triangle mesh.

**Files.**

- Terrain node / resource
- Painter or heightmap import (minimal: heightmap image)

**Steps.**

1. Create terrain from a heightmap.
2. Collision matches the mesh.
3. Character or body can walk on it (needs P7 for character).

**Wiki.** New [[Terrain]]

**Done when.** Heightmap terrain renders and collides in Play.

---

## P26 — Timeline and cinematics

**Goal.** A scrubbable timeline drives transforms, audio, and animation clips.

**Library.** Custom. Prefer editor UI in Vue. Runtime plays the baked track list.

**Files.**

- Timeline panel
- Timeline resource under `res://`
- Runtime player module

**Steps.**

1. Tracks for transform and AnimationPlayer clips.
2. Play from editor and from runtime flow.
3. Save timeline as a project file.

**Wiki.** New [[Timeline]]

**Done when.** A short cutscene plays transforms and one animation clip in sync.

---

## P27 — Networking and multiplayer

**Goal.** Two clients share a small authoritative or host state for transforms.

**Library.** Choose at phase start (WebSocket host module or a thin net library). Record the choice in this phase section when implementing.

**Files.**

- `src/webgl/modules/Net.ts` (name may change)
- Sync component

**Steps.**

1. Connect, spawn, sync a transform at a fixed send rate.
2. Interpolate remote poses.
3. Document listen server vs peer assumptions in the wiki.

**Wiki.** New [[Networking]]

**Done when.** Two browser sessions show the same moving object with bounded delay.

---

## P28 — Export and platform builds

**Goal.** Documented web export with asset baking. Optional desktop shell only if requested later.

**Library.** Existing Vite. Add build scripts as needed.

**Files.**

- [PUBLISH.md](PUBLISH.md) / wiki export page
- `package.json` scripts

**Steps.**

1. Production build that includes Draco/Basis/Meshopt assets.
2. Checklist for static hosting.
3. Do not invent native exporters in this phase unless explicitly requested.

**Wiki.** New [[Export]]

**Done when.** A clean machine can follow the wiki and host a playable build.

---

## P29 — Editor plugins and AssetLib

**Goal.** AssetLib can list more than TSL presets. A plugin manifest can add a dock or import hook.

**Library.** Custom.

**Files.**

- [src/editor/components/AssetLibrary.vue](src/editor/components/AssetLibrary.vue)
- Plugin loader under `src/editor/`

**Steps.**

1. Expand AssetLib categories (materials, components, scenes).
2. Load a plugin from `res://plugins` that registers one panel or command.
3. Fail closed on bad manifests.

**Wiki.** New [[Plugins]], update [[Interface]]

**Done when.** A sample plugin adds a visible command. AssetLib shows at least two categories.

---

## P30 — XR

**Goal.** Enter a WebXR session and render the scene to the headset or AR where the browser allows.

**Library.** Three.js WebXR on WebGPU path — confirm support at phase start; stop and document if WebGPU XR is blocked, with a recorded fallback.

**Files.**

- XR module
- Editor or runtime entry button

**Steps.**

1. Request session, set XR loop, restore non-XR on exit.
2. Controllers as optional follow-up inside the same phase only if time remains after present/exit works.

**Wiki.** New [[XR]]

**Done when.** Enter and exit XR without breaking the editor canvas on return.

---

## P31 — AI helpers

**Goal.** A small behavior-tree or state utility drives NPC choices on top of navigation (P12) and character (P7).

**Library.** Custom, or a tiny BT helper if one is clearly smaller than custom. No large AI middleware.

**Files.**

- `src/webgl/ai/` 
- Example component

**Steps.**

1. Selector / sequence / action nodes.
2. Demo NPC: idle, walk to point via nav path, wait.
3. Wire to P12 `findPath` when present.

**Wiki.** New [[AI]]

**Done when.** Demo NPC reaches a point using the tree and nav path without player input.

---

## Maintenance rules

- After each phase: checkbox here, wiki page in human-readable language, [GODOT.md](GODOT.md) move from Not yet to Already in place when applicable.
- Do not rewrite this whole file for style. Append facts to the phase you finish.
- If a library choice in a late phase is wrong at implementation time, fix the phase section with the real choice and a one-line reason, then continue.
- Wiki language is for humans. Skills that agents read stay in STE100.
