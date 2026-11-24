# Handoff

Godot-style Three.js editor. Continue from `ISSUES.md` and `GODOT.md`. Do not re-read the tree unless a path below is wrong.

## Architecture

Vue 3 + TypeScript + Vite. Client-only. There is no server-component layer.

Boot: `index.html` → `src/main.ts` → `src/editor/element.ts`. The custom element `<threejs-editor>` moves itself to `document.body`, creates one Pinia app, and mounts `EditorPage`. `Viewport.vue` mounts the canvas. There is no router.

Published entry is `src/package.ts`, which exports `ThreejsEditor`. Library build: `vite.lib.config.ts`.

| Concern | File |
| --- | --- |
| Live Three.js graph | `src/editor/state.ts` (`EditorState`) |
| Vue snapshots, menus, history | `src/editor/stores/editor.ts` (Pinia) |
| Shell page | `src/editor/pages/EditorPage.vue` |
| Docks | `src/editor/components/docks/` |
| Panels | `src/editor/components/panels/` |
| Dialogs | `src/editor/components/dialogs/` |
| Inspector sections | `src/editor/components/inspector/` |
| Chrome | `src/editor/editor.css` |
| Tokens | `src/editor/tokens.css` |
| Host element layout | `src/editor/element.css` |
| Scene runtime | `src/webgl/index.ts` (one `ThreeStart`) |
| Canvas mount | `src/editor/scene/useMountedScene.ts` (used by `Viewport.vue`) |
| Project files | `src/editor/projectFs.ts`, dev plugin `scripts/editorProjectPlugin.ts` |
| Scene document | `src/editor/sceneFile.ts` |

## Components already implemented

Shell: `TopBar`, `EditorPage` splitters, `SceneDock`, `FileDock`, `InspectorDock`, `NodeDock`, `BottomPanel`, `Viewport`, `ViewportToolbar`, `PopupMenu`, `Icon`.

Scene tree and files: `SceneTreeNode`, `FileTreeNode`.

Create and edit: `CreateNodeDialog`, `CreateComponentDialog`, `SceneFileDialog`, `HelpDialog`, `ConnectSignalDialog`, `CodeEditor`, `ScriptScreen`, `TslEditor`, `ShaderGraphWindow`.

Inspector: `Section`, `PropRow`, `Vec3Field`, `ResourceSlot`, `TransformSection`, `GeometrySection`, `MaterialSection`, `MaterialInspector`, `VisibilitySection`, `CameraSection`, `LightSection`, `EnvironmentSection`, `GridSection`, `BodySection`, `ComponentSection`.

Other panels: `OutputPanel`, `HistoryPanel`, `PhysicsPanel`, `PhysicsBodiesWarning`, `ComponentWarning`, `PreviewSunEnvMenu`, `AssetLibrary`.

## Decisions

- Component scripts under `res://components` are compiled with Sucrase.
- Node 24 and pnpm. `pnpm dev` fails on Node 14. The verified server is `http://localhost:5173/` with Node 24.

## Known issues

Open items are in `ISSUES.md`.
