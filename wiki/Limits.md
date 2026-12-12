# Limits

This page lists what the editor and runtime do not do yet, and sharp edges that still exist.
The full build order is in [[Roadmap]] and in [`ROADMAP.md`](../ROADMAP.md).
The Godot-facing contributor list is also in [GODOT.md](../GODOT.md) under **Not yet**.

## Not yet

These nodes are not in the create list yet.

- A Skeleton / Bone Create Node tree (roadmap later; **P8** ships AnimationPlayer + bone visibility only).
- A 3D label, unless a later scene needs one. Screen HUD Labels are HTML (see [[HUD]]).

These resource tools are not finished yet.

- Make Unique on every shared resource. Geometry and materials already have it (roadmap **P18**).

These viewport and inspector tools are not finished yet.

- Animation keys on non-transform properties, and keys on nodes other than the AnimationPlayer host (transform host keys shipped with **P9**).

These gameplay systems are not in the runtime yet.

- Level flow (**P15**).

## What does work (do not treat as missing)

- Project files live under `res://` via the project folder and `projectFs`. Scenes are not the primary store in `localStorage` anymore. An old browser copy may still be migrated once into the folder.
- Create Node → Body adds a physics body. The inspector edits motion type, collision shape (box, sphere, triangle mesh, convex hull), and rigid-body fields. The shape draws in the editor and hides while playing.
- Built-in `CharacterController` (crashcat `kcc`) attaches like `Spin` and walks with [[Input]] actions when physics is on. There is no Create Node Character kind yet.
- Create Node → Audio adds `AudioListener` and `AudioPlayer`. Play mixes music and ui buses through Three.js audio. See [[Audio]].
- Koota ECS via `EcsModule` (`modules.ecs`). Boot shows a spinning `EcsCube` driven by traits. There is no Create Node for ECS entities yet. See [[Architecture]] and [[Components]].
- Recast navmesh via `NavigationModule` (`modules.navigation`). Boot bakes the Floor mesh and draws a debug path. There is no Create Node for navigation regions or agents yet. See [[Navigation]].
- HTML HUD via `HudModule` (`modules.hud`). Status and mute work from code. Create Node → UI adds CanvasLayer, Panel, Label, and Button. Themes use CSS variables. See [[HUD]].
- The File system dock shows the on-disk tree for `res://`.

## History limits

The stack keeps 60 steps.
Component create, script Apply, and component-file delete are not steps.
Orbit, filters, and screen changes are not steps.
Undo is off during Play and during a gizmo drag.

## Play limits

The editor blocks save, load, and instance during Play.

## Scene and instance limits

A mesh with several materials keeps the first material on save.
The editor warns.
A scene cannot instance itself.
A scene cannot instance a scene that instances it back.
You cannot edit an instanced child until you Make Local or open that scene.

## Signal limits

A custom signal has at most 8 arguments.
Nested `emitSignal` stops after 8 calls.
The log text is `Signal emit stopped after 8 nested calls.`
`connectSignal` from a script is not saved.
Scene load does not emit `ready` or `tree_entered`.

## UI that is present but idle

Camera preview is not saved.
Script drafts are not saved across a full project reset beyond the component file on disk after Apply.
The AssetLib screen only shows TSL presets until roadmap **P29**.

## See also

[[Roadmap]]
[[Getting started]]
[[Components]]
[[History]]
[[Play mode]]
[[Home]]
