# Roadmap

This page is the human-readable overview of where the engine is going.
The working checklist agents follow lives in [`ROADMAP.md`](../ROADMAP.md) at the repo root.
When a feature ships, that file gets a checked box, and this wiki gains or updates a page in normal English.

## What already works

The editor already covers the spine that Unity, Unreal, and Godot all share at the start of a project:

- Godot-like docks, menus, and screens
- A scene tree with meshes, lights, cameras, environment, and physics bodies
- An inspector, undo history, and play / pause / stop
- Project files under `res://`
- TSL materials and a node-based material editor
- Components (TypeScript behaviours), groups, and signals
- Koota ECS through `EcsModule` (traits sync to meshes; not Create Component)
- Recast navigation through `NavigationModule` (bake + `findPath`; not Create Node region/agent)

Details live under [[Home]] and in [GODOT.md](../GODOT.md).

## What comes next

Work moves from correctness and import tools, into gameplay systems, then into deeper physics, rendering, and optional products.

| Stage | Examples | Roadmap ids |
| --- | --- | --- |
| Correctness and project tools | Pause/stop fix, Project Settings, import, Meshopt assets | P1–P4 |
| Gameplay runtime | Input, follow camera, character, animation, audio, ECS, nav, particles, HUD, level flow | P5–P15 |
| Polish | Frame stats, material conventions, Make Unique everywhere | P16–P18 |
| Physics depth | Raycasts, joints, fixed timestep | P19–P21 |
| Rendering depth | Game post-processing, instancing/LOD, probes | P22–P24 |
| Advanced products | Terrain, timeline, netcode, export, plugins, XR, AI | P25–P31 |

## How to use this with feature work

1. Pick the next open phase in [`ROADMAP.md`](../ROADMAP.md) (or name one).
2. Create and switch to a new git branch before editing (`roadmap/<phase-id>-<short-slug>`). Do not implement a brand-new feature on `main`.
3. Implement only that phase.
4. Check the box in `ROADMAP.md`.
5. Update the matching wiki page here in plain language.
6. If the feature mirrors Godot, move it in [GODOT.md](../GODOT.md) from **Not yet** to **Already in place**.
7. After the human approves the feature, merge the feature branch into `main`. Do not merge before that approval.

## Compared to other engines

Unity, Unreal, and Godot already ship animation, audio buses, navmesh, particles, richer physics, profiling, and (to varying degrees) networking and XR.
This engine has the authoring shell and a thin runtime.
The roadmap closes those gaps in dependency order so each phase can stand on the last one.

## See also

[[Limits]]
[[Architecture]]
[[Home]]
[[Getting started]]
