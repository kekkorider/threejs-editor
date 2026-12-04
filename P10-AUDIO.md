# P10 — Audio module milestones

This document is the implementation plan for roadmap phase **P10**.
It replaces the earlier Howler-first plan.

**Constraints from the human**

1. Prefer Three.js audio. Do not add Howler or another audio library unless Three.js cannot meet a done-when check.
2. Do not put `3D` in editor node kind names. Use `AudioListener` and `AudioPlayer`.

**Library decision**

- Use `THREE.AudioListener`, `THREE.Audio`, `THREE.PositionalAudio`, and `THREE.AudioLoader` from `three/webgpu` (same public audio API as core Three.js).
- Audio rides the Web Audio API. It does not depend on the WebGPU draw path.
- Map Godot-style **music** and **ui** buses to two `GainNode`s owned by `AudioModule`. Route each `THREE.Audio` through the chosen bus gain into the listener.
- Master mute uses `AudioListener.setMasterVolume(0)` (or an equivalent master gain). Per-bus volume stays independent when unmuted.
- Milestone 0 amends [`ROADMAP.md`](ROADMAP.md) and [`.cursor/skills/threejs-game-conventions/SKILL.md`](.cursor/skills/threejs-game-conventions/SKILL.md) to Custom (Three.js audio).

**Branch**

- Work on `roadmap/p10-audio` (already created). Do not implement on `main`.

**Done when (whole phase)**

- Music volume and UI volume are independent.
- Mute silences both.
- At least one audio node appears in Create Node.

**Out of scope for P10**

- Bus effect racks, VU meters, Audio bottom dock.
- Editable bus-layout resource.
- Pitch scale, max polyphony, seek UI.
- HUD mute button (P14 calls into this module later).
- Howler or any new `package.json` audio dependency.

---

## Engine survey (why this shape)

### Godot

- `AudioServer` owns buses, mute, and mix.
- Players (`AudioStreamPlayer`, spatial variants) send a stream to a named bus.
- `AudioListener3D` marks the ear. This editor uses the name `AudioListener` only.

### Unity

- `AudioSource` → optional mixer group → `AudioListener`.
- Category mix lives on mixer groups. Spatial falloff lives on the source.

### Unreal

- `AudioComponent` → submix graph → hardware.
- Attenuation assets control spatial behavior.

### Shared pattern

Stream or clip → player → category bus → master → hardware.
One active listener.
Spatial falloff is optional on the emitter.

### Map to this repo

| Peer concept | P10 deliverable |
| --- | --- |
| AudioServer / Mixer host | `src/webgl/modules/Audio.ts` (`AudioModule`) |
| Category buses | Web Audio `GainNode`s named `music` and `ui` |
| Non-positional player | Create Node `AudioPlayer` + `THREE.Audio` |
| Listener | Create Node `AudioListener` + `THREE.AudioListener` |
| Stream / clip | Existing `res://` audio + import loop/volume sidecars |
| Unlock AudioContext | First pointer or key |
| Spatial player | Optional later milestone inside P10 using `THREE.PositionalAudio`. Not required for done-when. |

---

## Current repo state

- P10 is unchecked. Gap map lists Audio as Missing.
- Import stubs exist for `.wav` / `.mp3` / `.ogg`, loop/volume sidecars, and seeded `res://assets/demo.wav`.
- `AudioModule` owns listener, bus gains, buffer cache, and `play` (Milestones 1–2).
- Create Node kinds `AudioListener` / `AudioPlayer` with scene IO (Milestone 3). Inspector is Milestone 4.
- No `howler` package.

---

## Milestone 0 — Align written sources

**Status.** Done.

**Goal.** Written sources match the Three.js-first decision before code lands.

**Work**

1. Update P10 **Library** in `ROADMAP.md` to Custom (Three.js audio). Keep the same done-when and node goals. Rename step wording from Howler groups to Three.js listener, `Audio`, and bus gains.
2. Update the Music/UI audio row in `.cursor/skills/threejs-game-conventions/SKILL.md` to Three.js audio.
3. Update the P10 one-line scope in `.cursor/skills/roadmap-phase/SKILL.md`.
4. Keep this file as the milestone checklist for the phase.

**Exit check.** Roadmap and conventions no longer name Howler for P10.

---

## Milestone 1 — Runtime `AudioModule` core

**Status.** Done.

**Goal.** A registered module owns the listener, two bus gains, mute, and gesture unlock.

**Files**

- `src/webgl/modules/Audio.ts` (new)
- `src/webgl/index.ts`
- `src/types.d.ts`

**Work**

1. Create `AudioModule` extends `ContextModule`.
2. On awake (or first use), create `THREE.AudioListener`. Attach it to the active camera until an editor `AudioListener` node exists.
3. Create `music` and `ui` `GainNode`s. Connect both into the listener input chain.
4. API: `setGroupVolume(group, value)`, `getGroupVolume(group)`, `setMuted(muted)`, `get muted`, `getListener()`.
5. Resume / unlock `AudioContext` on first window pointerdown or keydown.
6. On destroy: stop owned sounds, disconnect bus nodes, remove unlock listeners.
7. Register as `modules.audio` in `types.d.ts` and `starter.addModules`.

**Exit check.** From a temporary boot call, set music and ui volumes apart. Mute silences both. No new npm package.

---

## Milestone 2 — Buffer load from `res://`

**Status.** Done.

**Goal.** Decode project audio into `AudioBuffer`s without a third-party library.

**Work**

1. Use `THREE.AudioLoader` with URLs from the existing asset URL resolver (`res://` → `/__editor/fs/raw/...`).
2. Cache buffers by `res://` path inside `AudioModule` (or a small helper used only by that module).
3. Apply import defaults from `getAudioImportSettings(path)` for loop and volume when the caller omits overrides.
4. Do not expand AssetLoader into a full audio resource system in this milestone. Reimport may keep refreshing settings only. Document that a playing buffer does not hot-swap mid-play.

**Exit check.** `demo.wav` loads once and plays through a bus via `THREE.Audio`.

---

## Milestone 3 — Create Node kinds and scene IO

**Status.** Done.

**Goal.** Editor can create and save `AudioListener` and `AudioPlayer`.

**Names (locked)**

- `AudioListener` — not `AudioListener3D`.
- `AudioPlayer` — not `AudioStreamPlayer` / `AudioStreamPlayer3D` / `AudioPlayer3D`.

**Files (expected)**

- `src/editor/state.ts` — `NodeKind`, labels, `NODE_TYPES` group `Audio`, create/load/clone
- `src/editor/sceneFile.ts` — allow-list and optional `audio` record fields
- `src/editor/stores/editor.ts` — create draft dispatch and snapshots
- `src/editor/components/dialogs/CreateNodeDialog.vue`
- `src/editor/lib/format.ts` + icons under `src/editor/components/icons/`

**Work**

1. Add both kinds to the kind union, Create Node list, and scene validator.
2. `AudioPlayer` settings on `userData.audio`: stream path, bus (`music` \| `ui`), autoplay, volume, loop, playing.
3. `AudioListener` needs kind + transform. At most one active listener in play mode. Prefer the scene `AudioListener` node. Else keep the module listener on the active camera.
4. Wire serialize / deserialize / clone like Camera and Body.

**Exit check.** Create Node shows an Audio group. Save and reload keep player fields.

---

## Milestone 4 — Inspector

**Status.** Done.

**Goal.** Selected audio nodes are editable in the inspector.

**Files**

- `src/editor/components/inspector/AudioSection.vue` (new)
- Inspector dock mount point for the selected kind

**Work**

1. `AudioPlayer`: stream path, bus, autoplay, volume, loop, playing.
2. `AudioListener`: short note that this node is the active ear in play mode. No bus layout UI.
3. Reuse existing resource-slot / prop-row patterns. Use current design tokens only.

**Exit check.** Changing bus and volume on a selected `AudioPlayer` updates `userData` and survives undo where other inspector fields do.

---

## Milestone 5 — Play-mode binding

**Status.** Done.

**Goal.** Play and Stop drive Three.js playback from scene nodes.

**Work**

1. On Play: ensure context unlock. Sync active `AudioListener` (scene node or camera). For each `AudioPlayer` with a stream, if autoplay or playing, create or reuse `THREE.Audio`, set buffer, set volume/loop, route through the chosen bus, call `play()`.
2. Track runtime audio objects per node id.
3. On Stop: stop and detach those objects. Edit mode stays silent.
4. On Pause (timescale 0): pause active sources. On unpause: resume.
5. Keep spatial `PositionalAudio` out of this milestone unless Milestone 3 already stored a flag for it.

**Exit check.** Play starts autoplay music. Stop ends it. Pause freezes playback.

---

## Milestone 6 — Demo and done-when proof

**Status.** Done.

**Goal.** Prove independent buses and Create Node in the running editor.

**Work**

1. On Play (or while playing after mount): loop music on the `music` bus from `res://assets/demo.wav` (add a second short sample under `threejs-editor/` only if music and UI must differ).
2. On `input.actionPressed('jump')`: play a one-shot on the `ui` bus.
3. Manually verify: independent volumes, mute both, Create Node lists audio kinds.

**Exit check.** All three done-when checks pass.

---

## Milestone 7 — Docs and phase close

**Status.** Done.

**Goal.** Close P10 in roadmap, wiki, and Godot mapping. Stop.

**Work**

1. Mark P10 `[x]` in `ROADMAP.md`.
2. Add `wiki/Audio.md` in human-readable English (what the user can do, where controls live, short Limits).
3. Update `wiki/Nodes.md`, `wiki/Home.md`, `wiki/_Sidebar.md`, `wiki/Limits.md`, `wiki/Import.md`.
4. Move the audio bullet in `GODOT.md` from Not yet to Already in place. Map Godot `AudioListener3D` / `AudioStreamPlayer` to editor `AudioListener` / `AudioPlayer` and Three.js `AudioListener` / `Audio`.
5. Do not start P11. Do not merge to `main` until the human approves.

**Exit check.** Wiki and GODOT match shipped behavior. Session report lists phase id, result, files, wiki titles.

---

## Milestone 8 — Optional positional player (after done-when)

**Goal.** Only if the human asks inside the same phase after Milestone 7, or as a fast follow.

**Work**

1. Add an `AudioPlayer` mode or separate behavior that uses `THREE.PositionalAudio` parented to the node.
2. Sync panner from the node world transform each frame while playing.
3. Keep bus routing if Web Audio graph allows. Else document that positional voices use master only until a later phase.

**Exit check.** A world-placed player attenuates with distance. Still no third-party audio package.

---

## Suggested session split

| Session | Milestones | Why |
| --- | --- | --- |
| 1 | 0 + 1 + 2 | Align docs. Prove buses with Three.js only. |
| 2 | 3 + 4 | Editor surface without play wiring risk. |
| 3 | 5 + 6 + 7 | Play binding, demo, close docs. |
| Later | 8 | Only on request. |

One roadmap phase may still span these sessions. Do not mark P10 done before Milestone 7 exit check.

---

## File touch list (full phase)

| Path | Role |
| --- | --- |
| `ROADMAP.md` | Library line + checkbox |
| `.cursor/skills/threejs-game-conventions/SKILL.md` | Library table |
| `src/webgl/modules/Audio.ts` | Module |
| `src/webgl/index.ts` | Register + demo hooks |
| `src/types.d.ts` | `modules.audio` |
| `src/editor/state.ts` | Kinds and play sync |
| `src/editor/sceneFile.ts` | Schema |
| `src/editor/stores/editor.ts` | Create / snapshots |
| `src/editor/components/dialogs/CreateNodeDialog.vue` | Audio group |
| `src/editor/components/inspector/AudioSection.vue` | Inspector |
| `src/editor/lib/format.ts` + icons | Kind chrome |
| `threejs-editor/` or `public/` | Extra demo sample only if needed |
| `wiki/*`, `GODOT.md` | Close-out |
| `P10-AUDIO.md` | This checklist |

---

## Report shape (when implementation ends)

1. Phase id: P10.
2. Result: done or blocked.
3. Files changed (paths only).
4. Wiki pages updated (titles only).
5. Blocker phase id if blocked.
