# Handoff

Godot-style Three.js editor. Continue from `ISSUES.md` and `GODOT.md`. Do not re-read the tree unless a path below is wrong.

## Architecture

Vue 3 + TypeScript + Vite. Client-only. There is no server-component layer. `AI_RULES.md` line about server-side components does not apply.

Boot: `index.html` → `src/main.ts` → `src/editor/element.ts`. The custom element `<threejs-editor>` moves itself to `document.body`, creates one Pinia app, and mounts `EditorPage`. `App.vue`, `router.ts`, and `ScenePage.vue` are not imported. `wiki/Architecture.md` still describes the old `/` and `/editor` router. That page is stale.

Published entry is `src/package.ts`, which exports `ThreejsEditor`. Library build: `vite.lib.config.ts`.

| Concern | File |
| --- | --- |
| Live Three.js graph | `src/editor/state.ts` (`EditorState`) |
| Vue snapshots, menus, history | `src/editor/stores/editor.ts` (Pinia) |
| Shell page | `src/editor/pages/EditorPage.vue` |
| Docks and dialogs | `src/editor/components/` |
| Inspector sections | `src/editor/components/inspector/` |
| Chrome | `src/editor/editor.css` |
| Tokens | `src/editor/tokens.css` |
| Host element layout | `src/editor/element.css` |
| Scene runtime | `src/webgl/index.ts` (one `ThreeStart`) |
| Canvas mount | `src/editor/scene/useMountedScene.ts` (used by `Viewport.vue`) |
| Project files | `src/editor/projectFs.ts`, dev plugin `scripts/editorProjectPlugin.ts` |
| Scene document | `src/editor/sceneFile.ts` |

`res://` is the `threejs-editor/` folder at the project root. The dev server reads and writes it. Scenes are not stored in browser storage. Panel sizes live in `res://settings.json`.

Three.js objects stay in `EditorState`. The store keeps plain snapshots. History records inspector edits, transforms, create, delete, reparent, components, and file operations.

## Design tokens

Single source: `src/editor/tokens.css`, on `:root`. `editor.css` imports it. Do not add hex colors in component CSS. Do not put a second palette on `:root`.

`EditorPage` overrides layout sizes inline: `--dock-left`, `--dock-right`, `--dock-bottom`, `--dock-files`, `--dock-node`. `--node` is only the node-kind color. Defaults also include `--dock-script` and `--bar`.

Roles already named: surfaces (`--base`, `--chrome`, `--dock`, `--title`, `--inset`, `--code`), lines (`--line`, `--edge`, `--field-line`, `--field-border`), type (`--font`, `--font-dim`, `--font-mute`), accent and selection (`--accent`, `--select`, `--drop`), kind colors (`--mesh`, `--node`, `--light`, `--camera`, `--world`, `--body`, `--component`, `--scene-file`, `--folder`, `--material`), syntax (`--tok-k` through `--tok-m`). Alpha overlays use `color-mix` from those colors.

Scene data stays in script, not in the token file. Example: default hemisphere colors in `CreateNodeDialog.vue`.

## Components already implemented

Shell: `TopBar`, `EditorPage` splitters, `SceneDock`, `FileDock`, `InspectorDock`, `NodeDock`, `BottomPanel`, `Viewport`, `ViewportToolbar`, `PopupMenu`, `Icon`.

Scene tree and files: `SceneTreeNode`, `FileTreeNode`.

Create and edit: `CreateNodeDialog`, `CreateComponentDialog`, `SceneFileDialog`, `HelpDialog`, `ConnectSignalDialog`, `CodeEditor`, `ScriptScreen`, `TslEditor`, `ShaderGraphWindow`.

Inspector: `Section`, `PropRow`, `Vec3Field`, `ResourceSlot`, `TransformSection`, `GeometrySection`, `MaterialSection`, `MaterialInspector`, `VisibilitySection`, `CameraSection`, `LightSection`, `EnvironmentSection`, `GridSection`, `BodySection`, `ComponentSection`.

Other panels: `OutputPanel`, `HistoryPanel`, `PhysicsPanel`, `PhysicsBodiesWarning`, `ComponentWarning`, `PreviewSunEnvMenu`, `AssetLibrary`.

## Completed and remaining

Editor behavior that already works is the **Already in place** list in `GODOT.md`: shell, scene tree, viewport, inspector, scene file, project files, resources, lighting, physics, components, scripts, groups and signals, history.

Still missing, and only when the editor can actually use them (`GODOT.md` **Not yet**):

- Skeleton, bone, animation player. No property keying until that exists.
- Audio listener and players.
- 3D labels, only if a scene needs them.
- Import settings for models, textures, and audio.
- Make Unique for every shared resource. Geometry and materials already have it.

`ROADMAP.md` is a separate game-runtime plan. Phase 1 is done. The next unchecked phase is Phase 2 (asset loader and Meshopt). Do not start it while finishing editor issues unless the task is explicitly a roadmap phase. Read `.cursor/skills/roadmap-phase/SKILL.md` before any phase.

## Decisions

- Match Godot names when the idea is the same. Use the Three.js name when Godot has none. Visible node names have no `3D` suffix. The 2D screen was removed on purpose.
- A half-wired Godot feature stays off.
- UI is Vue SFCs, TypeScript, and plain CSS. Pinia is the only store. Prefer the existing dock, dialog, inspector, scene file, history, and signals before adding a component.
- Materials are TSL. The node graph is stored in the material JSON. Inspector Cull and Transparent mirror the material node.
- Component scripts are `Object3DBehaviour` files under `res://components`, compiled with Sucrase. Signals use eventemitter3.
- Physics is crashcat. Turning it on or off, or changing a collision pair, saves and reloads because the world is created with those layers.
- An empty scene uses the preview sun and preview environment. They are project settings in `settings.json`, not baked nodes.
- Node 24 and pnpm. `pnpm dev` fails on Node 14. The verified server is `http://127.0.0.1:5173/` with Node 24.
- `gsap` is unused in `src`, but `ROADMAP.md` keeps it for later camera and UI motion. Do not remove it as part of the dead-router cleanup.

## Known issues

Open items are in `ISSUES.md`.

- Dead route shell: `App.vue`, `router.ts`, `ScenePage.vue`, and the `vue-router` devDependency. `GODOT.md` Conventions and `wiki/Architecture.md` still describe `/` and `/editor`.
- Dialogs Create New Node, Create Component, and Help have no dialog role, name, or focus move. Close buttons and tree expand buttons are icon-only with no accessible name. Tree and file rows are click-only `div`s. The popup menu has no menu semantics. Toolbar toggles use a CSS class only. Toolbar selects hide the focus ring. Inspector labels are `div`s, so inputs are unnamed.
- `NodeDock.vue`, `CreateNodeDialog.vue`, `ConnectSignalDialog.vue`, and `Icon.vue` use unscoped `<style>`, so names such as `.text-btn` are global.
- Below 1100px the docks only shrink to 220px and 250px. The center column is `minmax(0, 1fr)` and can go to zero width.
- Vite warns that `SceneTreeNode` has a non-element root, so a runtime directive on it does not apply. Pre-existing. Not part of the token change.

## Next task

Resolve the dead route shell, then update the two stale docs in the same change.

Keep the running boot: `<threejs-editor>` always mounts `EditorPage`. Remove `App.vue`, `router.ts`, `ScenePage.vue`, and `vue-router` unless `/` and `/editor` are required again. Leave `gsap`. Point `GODOT.md` Conventions and `wiki/Architecture.md` at the custom element, and say `Viewport.vue` is what mounts the canvas.

After that, the keyboard and dialog work in `ISSUES.md` is the next editor task. Do not start skeleton, audio, or import until those issues are closed or explicitly deferred.
