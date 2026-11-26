# Animation

The editor plays glTF clips with the built-in `AnimationPlayer` component.
It uses Three.js `AnimationMixer`. There is no Create Node Skeleton or bone tree yet.

## Sample

Project seed can place `res://assets/fox.glb` (Khronos / Three.js Fox) when `/fox.glb` is available.
That model is skinned and has several clips.

## Setup

1. Import or place a skinned glTF (File system → place import, or use `res://assets/fox.glb`).
2. Select that import root (the node with `userData.importPath`).
3. Add Component → **AnimationPlayer** (same flow as Spin).
4. In the Inspector, pick a **clip**, turn on **playing**, and set **loop** / **time** / **showBones** as needed.

Clips come from the glTF that `importPath` points at (this node or an ancestor).

## Play mode

While Play runs, the mixer keeps updating.
Stop restores the pose captured when Play started (rest / last editor pose).

## Parameters

| Field | Role |
| --- | --- |
| `clip` | Clip name from the glTF. Dropdown when clips are loaded. |
| `playing` | Whether the action is playing. |
| `loop` | Repeat the clip. |
| `time` | Seek time in seconds. |
| `showBones` | Draw a `SkeletonHelper` on the first skinned mesh. |

## Limits

- No Create Node Skeleton / Bone hierarchy yet (roadmap later / Godot Skeleton3D tree).
- No inspector property keys yet (roadmap **P9**).
- No blend trees.

## See also

[[Components]]
[[Import]]
[[Nodes]]
[[Play mode]]
[[Limits]]
[[Roadmap]]
