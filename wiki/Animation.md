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

## Animation panel

The bottom dock has an **Animation** tab.
Select a node that has `AnimationPlayer`, or select the AnimationPlayer component (that opens the tab).
Use the scrub slider (or the time field) to seek. Playing / Loop / Clip controls sit on the same bar.

## Transform keys

With an `AnimationPlayer` on the selected node, right-click **Position**, **Rotation**, or **Scale** in the Transform section and choose **Insert Key**.
The key is stored on that player at the current `time` (host node only).
Scrub the Animation panel (or change `time`) to lerp between keys.
Rotation keys use degrees, same as the inspector fields.
Tracks save with the scene as JSON on the component parameters.

## Play mode

While Play runs, the mixer keeps updating and host tracks still sample at `time`.
Stop restores the pose captured when Play started (rest / last editor pose).

## Parameters

| Field | Role |
| --- | --- |
| `clip` | Clip name from the glTF. Dropdown when clips are loaded. |
| `playing` | Whether the action is playing. |
| `loop` | Repeat the clip. |
| `time` | Seek time in seconds (also scrubs host transform keys). |
| `showBones` | Draw a `SkeletonHelper` on the first skinned mesh. |

## Limits

- No Create Node Skeleton / Bone hierarchy yet.
- Keys apply only to the node that owns the AnimationPlayer (no path tracks yet).
- No AnimationLibrary resource files or blend trees.

## See also

[[Components]]
[[Inspector]]
[[Import]]
[[Nodes]]
[[Play mode]]
[[Limits]]
[[Roadmap]]
