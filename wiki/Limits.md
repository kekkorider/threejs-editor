# Limits

This page lists what the editor and runtime do not do yet, and sharp edges that still exist.
The full build order is in [[Roadmap]] and in [`ROADMAP.md`](../ROADMAP.md).
The Godot-facing contributor list is also in [GODOT.md](../GODOT.md) under **Not yet**.

## Not yet

These nodes are not in the create list yet.

- A skeleton, a bone, and an animation player (roadmap **P8**, keys in **P9**).
- An audio listener and audio players (roadmap **P10**).
- A 3D label, unless a later scene needs one.

These resource tools are not finished yet.

- Import settings for a model, a texture, or audio (roadmap **P3**).
- Make Unique on every shared resource. Geometry and materials already have it (roadmap **P18**).

These viewport and inspector tools are not finished yet.

- Animation keys on a property (roadmap **P9**, needs **P8**).

These gameplay systems are not in the runtime yet.

- Action-mapped input, gamepad, and pointer lock beyond raw keys (**P5**).
- Follow camera (**P6**).
- Character controller (**P7**).
- Koota simulation (**P11**), navmesh (**P12**), particles (**P13**), HTML HUD (**P14**), level flow (**P15**).

## What does work (do not treat as missing)

- Project files live under `res://` via the project folder and `projectFs`. Scenes are not the primary store in `localStorage` anymore. An old browser copy may still be migrated once into the folder.
- Create Node → Body adds a physics body. The inspector edits motion type, collision shape (box, sphere, triangle mesh, convex hull), and rigid-body fields. The shape draws in the editor and hides while playing.
- The File system dock shows the on-disk tree for `res://`.

## History limits

The stack keeps 60 steps.
Component create, script Apply, and component-file delete are not steps.
Orbit, filters, and screen changes are not steps.
Undo is off during Play and during a gizmo drag.

## Play limits

The editor blocks save, load, and instance during Play.
Stop after Pause may leave the timescale at 0 until the next Play (fix tracked as roadmap **P1**).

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

Project Settings is in the Project menu.
The editor disables that item until roadmap **P2**.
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
