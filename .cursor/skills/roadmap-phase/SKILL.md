---
name: roadmap-phase
description: >-
  Implements exactly one phase from ROADMAP.md (P1–P31) and stops at that
  phase's done-when check. Use when the user asks to start, continue, or
  implement a roadmap phase, or names a phase such as input, follow camera,
  character controller, animation, audio, Koota, navigation, particles, HUD,
  scene flow, three-perf, or TSL materials.
---

# One roadmap phase

## Start

1. Read [ROADMAP.md](../../../ROADMAP.md) and [engine-roadmap](../engine-roadmap/SKILL.md).
2. Read [threejs-game-conventions](../threejs-game-conventions/SKILL.md) for runtime work.
3. Pick the first unchecked `P*` phase, unless the user named a phase id or topic.
4. Create and switch to a new git branch before any edits. Do not implement a brand-new phase on `main`. Use `roadmap/<phase-id>-<short-slug>` (example: `roadmap/p4-meshopt`). This matches [AGENTS.md](../../../AGENTS.md).
5. If an earlier phase's files are missing and this phase calls them, stop and name the blocking phase. Do not implement the missing phase in the same session.

F0 (editor spine) is done. The next session starts at the first unchecked phase (P10 unless the user names another).

## During the session

- Follow that phase's steps. Touch the files it names. Update [src/types.d.ts](../../../src/types.d.ts) and [src/webgl/index.ts](../../../src/webgl/index.ts) when the phase adds a runtime module or demo object.
- Add only the library that phase names. "Custom" means `package.json` gains no packages.
- Match existing style: `ContextModule` and `Object3DBehaviour`, imports from `three/webgpu`, `three/tsl`, and `three/addons/...`.
- Confirm third-party signatures against the installed package at the start of the phase. The installed types win if they differ.
- Leave rejected work undone. See "Rejected for this roadmap" in [ROADMAP.md](../../../ROADMAP.md).

## Finish

1. Run the phase's done-when check. Exercise the behaviour in the running app when the phase changes what the user sees.
2. Mark that phase's checkbox in [ROADMAP.md](../../../ROADMAP.md).
3. Update the wiki page the phase names. Use human-readable English. Follow [engine-roadmap](../engine-roadmap/SKILL.md).
4. Update [GODOT.md](../../../GODOT.md) when the feature is Godot-shaped.
5. Stop. Do not start the next phase.
6. Do not merge the feature branch into `main` until the human approves. After the human approves the feature, merge the feature branch into `main`.

## Phase index

| Id  | One-line scope                                              |
| --- | ----------------------------------------------------------- |
| F0  | Editor spine. Done                                          |
| P1  | Play pause/stop timescale. Fix Limits wiki                  |
| P2  | Project Settings panel                                      |
| P3  | Asset import settings                                       |
| P4  | Asset loader progress, unload, Meshopt                      |
| P5  | Input actions, gamepad, pointer lock                        |
| P6  | Follow camera                                               |
| P7  | Character controller via crashcat `kcc`                     |
| P8  | Skeleton and AnimationPlayer                                |
| P9  | Animation keys in the inspector                             |
| P10 | Three.js audio module and audio nodes                       |
| P11 | Koota simulation module                                     |
| P12 | Recast navigation                                           |
| P13 | TSL particles and trails                                    |
| P14 | HTML HUD                                                    |
| P15 | Scene and level flow                                        |
| P16 | `three-perf` beside the inspector                           |
| P17 | TSL material file conventions                               |
| P18 | Make Unique on every shared resource                        |
| P19 | Raycast and sensor helpers                                  |
| P20 | Joints / constraints                                        |
| P21 | Fixed timestep and interpolation                            |
| P22 | Game post-processing stack                                  |
| P23 | Instancing, BatchedMesh, LOD                                |
| P24 | Reflection / light probes                                   |
| P25 | Terrain                                                     |
| P26 | Timeline / cinematics                                       |
| P27 | Networking                                                  |
| P28 | Export and platform builds                                  |
| P29 | Plugins and AssetLib expansion                              |
| P30 | XR                                                          |
| P31 | AI helpers                                                  |
