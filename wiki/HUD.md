# HUD

The HTML HUD is a DOM overlay on the 3D viewport.
It shows gameplay status and a mute control.
It is not drawn with Three.js meshes.

## Runtime module

`HudModule` lives at `src/webgl/modules/Hud.ts` and registers as `modules.hud`.

Call these from game code:

| Method | What it does |
| --- | --- |
| `setStatus(text)` | Updates the top-left status line |
| `setPrompt(text)` | Updates the bottom center prompt |
| `setMuted(muted)` | Toggles mute and calls `modules.audio.setMuted` |
| `setVisible(visible)` | Fades the whole overlay (GSAP; instant if reduced motion) |

The overlay root uses `pointer-events: none`.
Only interactive children (the mute button, and authored Buttons in Play) use `pointer-events: auto`.
Empty areas still reach the canvas.

## Create Node

Create Node → UI adds these kinds (no `3D` suffix):

| Kind | Role |
| --- | --- |
| `CanvasLayer` | HUD root for a layer. Optional Theme path and layer order. |
| `Panel` | Themed panel under a CanvasLayer |
| `Label` | Themed text |
| `Button` | Themed button. Action `mute` toggles audio in Play |

Parent Panel, Label, and Button under a CanvasLayer (or under another Control in that tree).
The editor previews the layout in the viewport.
Buttons steal clicks only while Play is on.

## Themes

A Theme is a `.theme.json` file under `res://`.
It sets CSS variables for types (`Label`, `Button`, `Panel`) and variations (`Header`, `MuteButton`).
Per-node overrides and Theme Type Variation live in the Inspector.
There is no StyleBox resource. Looks map to CSS.

Default tokens live in `src/webgl/hud/hud.css`.
Theme helpers live in `src/webgl/hud/theme.ts`.

## Limits

- No full Godot Control set (scroll, LineEdit, containers, nine-patch).
- No world-space or XR UI.
- 3D labels stay out of scope unless a later phase asks for them.
- Level flow (**P15**) can drive status later.

## See also

[[Audio]]
[[Play mode]]
[[Nodes]]
[[Architecture]]
