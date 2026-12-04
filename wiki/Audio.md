# Audio

The editor ships two Create Node kinds for sound: **AudioListener** and **AudioPlayer**.
Runtime mixing lives in `AudioModule` (`src/webgl/modules/Audio.ts`).
It uses Three.js `AudioListener`, `Audio`, and `AudioLoader` plus two Web Audio buses named **music** and **ui**.

Editor kind names do not use a `3D` suffix.
Godot’s `AudioListener3D` and `AudioStreamPlayer` map to these names in [GODOT.md](../GODOT.md).

## What each node does

### AudioListener

`AudioListener` marks which transform is the **ear** while you play.

- It is a plain scene node with a transform.
- It does not hold a stream or a bus.
- On Play, the runtime attaches the real Three.js listener to the first `AudioListener` it finds in the scene tree.
- If the scene has no `AudioListener`, the listener stays on the active camera.

You usually place one near the player camera or on the follow target.
You do not need more than one for this phase. Extra listeners are ignored after the first.

### AudioPlayer

`AudioPlayer` plays a clip through a bus when Play starts (when Autoplay or Playing is on).

| Inspector field | Meaning |
| --- | --- |
| Stream | Empty, or a `res://` path to `.wav`, `.mp3`, or `.ogg` |
| Bus | `music` or `ui` |
| Autoplay | Start this player when Play begins |
| Playing | Also start when Play begins (same trigger as Autoplay for now) |
| Volume | Per-player gain, 0–1 |
| Loop | Repeat until Stop |

Players are non-positional in this phase.
Moving the node does not pan or attenuate the sound.
Settings save in the scene file on `userData.audio`.

## How to set them up in the editor

### 1. Add the nodes

1. Open **Create Node** (Scene dock or the usual shortcut).
2. Open the **Audio** group.
3. Create **AudioListener** if you want a dedicated ear. Parent it under World or under your camera rig.
4. Create one or more **AudioPlayer** nodes. Parent them anywhere under World.

Tree icons use the purple audio tint (`--audio`).

### 2. Point a player at a file

1. Select an `AudioPlayer`.
2. In the Inspector, set **Stream** to a project path, for example `res://assets/demo.wav`.
3. A new project already seeds `demo.wav` under `res://assets/`.
4. Pick **Bus** (`music` for beds, `ui` for one-shots).
5. Turn on **Autoplay** or **Playing** so Play will start it.
6. Set **Loop** and **Volume** as needed.

Undo and redo cover these inspector edits like other node fields.

### 3. Import defaults (optional)

Select the audio file in the File system dock.
The Import panel stores **Loop** and **Volume** in `asset.ext.import.json`.
`AudioModule.play` uses those defaults when a call omits loop or volume.
Player inspector values override them for that node.
See [[Import]].

### 4. Press Play

1. Click Play (or `F5`). The click counts as the browser gesture that unlocks AudioContext.
2. The listener attaches to your `AudioListener` (or the camera).
3. Every `AudioPlayer` with a stream and Autoplay or Playing starts on its bus.
4. A built-in demo also loops `res://assets/demo.wav` on the **music** bus so you can hear music without a scene player.
5. Press **Jump** (Space, or gamepad A) for a one-shot on the **ui** bus. See [[Input]].

Stop (`F8`) ends every voice and restores edit-mode silence.
Pause Simulation freezes playback with the timescale.

### 5. Tune buses from code

There is no Audio bus dock yet.
From gameplay or the console while the runtime is up:

- `modules.audio.setGroupVolume('music', 0.5)`
- `modules.audio.setGroupVolume('ui', 1)`
- `modules.audio.setMuted(true)` — silences both buses
- `modules.audio.play('res://assets/demo.wav', 'ui')` — fire a one-shot yourself

Music and ui volumes stay independent until you mute.

## Play mode behaviour (summary)

| Event | What happens |
| --- | --- |
| Play | Unlock context. Sync listener. Start autoplay/playing players. Start demo music. Enable jump → ui. |
| Pause | Pause active Three.js voices. |
| Resume | Resume those voices. |
| Stop | Stop all voices. Disable jump demo. Put the listener back on the camera. |

Edit mode does not keep music running after Stop.

## Limits

- No bus effect rack, VU meters, or Audio bottom dock.
- No pitch, seek UI, or max polyphony controls.
- No positional `PositionalAudio` / `AudioStreamPlayer3D` yet.
- Reimport refreshes import settings. It does not hot-swap a buffer that is already playing.
- HUD mute is planned later ([[Roadmap]] P14).
- The built-in demo music and jump one-shot always use `demo.wav`. Scene `AudioPlayer` nodes are the path for your own clips.

## See also

[[Nodes]]
[[Import]]
[[Input]]
[[Play mode]]
[[Limits]]
[[Roadmap]]
