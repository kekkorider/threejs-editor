---
name: code-structure
description: >-
  Places each editor file in one directory from a fixed table. Layout primitives
  go in src/editor/components/ui. Structural elements go in
  src/editor/components/layout. SVG icons go in
  src/editor/components/icons. Feature components go in src/editor/components/. Docks go in
  src/editor/components/docks. Panels go in src/editor/components/panels.
  Dialogs go in src/editor/components/dialogs. Inspector sections go in
  src/editor/components/inspector/. The shell page goes in src/editor/pages/.
  State modules stay in src/editor/. The store stays in src/editor/stores/.
  Helpers stay in src/editor/lib/. Scene mount code stays in src/editor/scene/.
  Use when adding, moving, or choosing a path for an editor Vue component, page,
  store, helper, icon, dock, panel, dialog, or scene module.
---

# Code structure

Use this file before you add or move an editor file. Put the file in one path from the table. Do not create a directory that the table does not list.

## Directories

| Kind               | Path                               |
| ------------------ | ---------------------------------- |
| Layout primitive   | `src/editor/components/ui`         |
| Structural element | `src/editor/components/layout`     |
| SVG icon           | `src/editor/components/icons`      |
| Feature component  | `src/editor/components/`           |
| Dock               | `src/editor/components/docks`      |
| Panel              | `src/editor/components/panels`     |
| Dialog             | `src/editor/components/dialogs`    |
| Inspector section  | `src/editor/components/inspector/` |
| Shell page         | `src/editor/pages/`                |
| State module       | `src/editor/`                      |
| Store              | `src/editor/stores/`               |
| Helper             | `src/editor/lib/`                  |
| Scene mount        | `src/editor/scene/`                |

## Terms

A **layout primitive** is a Vue component that draws a reusable frame. A frame is a box, a row, a stack, a split, or a scroll area. The component contains no editor feature and does not call the editor store. More than one screen can use the same primitive.

A **structural element** is a Vue component in the editor shell. The shell is the frame of the whole project. `TopBar.vue` is a structural element. A structural element may call the editor store. A dock, a dialog, or a control inside one feature is not a structural element.

An **SVG icon** is a reusable SVG graphic, or the Vue component that draws one by name. `Icon.vue` is that component. `icons.ts`, `cameraIcons.ts`, `lightIcons.ts`, and `environmentIcons.ts` are the graphic modules. A Vue screen is not an icon.

A **feature component** is a Vue component for one editor feature. The viewport, a warning, a menu, or a tree row is a feature component. A frame that calls the editor store is a feature component. `PopupMenu.vue` is a feature component. A dock, a panel, and a dialog are not feature components.

A **dock** is a Vue component for one side region of the editor. The region stays open while you edit. `SceneDock.vue`, `FileDock.vue`, `NodeDock.vue`, and `InspectorDock.vue` are docks.

A **panel** is a Vue component for one band or one tab of the editor. `BottomPanel.vue`, `OutputPanel.vue`, `HistoryPanel.vue`, and `PhysicsPanel.vue` are panels.

A **dialog** is a Vue component that opens over the editor and closes when the action ends. `CreateNodeDialog.vue`, `CreateComponentDialog.vue`, `SceneFileDialog.vue`, `ConnectSignalDialog.vue`, and `HelpDialog.vue` are dialogs.

An **inspector section** is a Vue component that shows one group of inspector properties, or a field that only the inspector uses. `Section.vue`, `PropRow.vue`, `Vec3Field.vue`, and `ResourceSlot.vue` are inspector sections.

A **shell page** is the Vue page the custom element mounts. `EditorPage.vue` is the shell page. There is no router.

A **state module** is a TypeScript module for editor state, the scene file, or a related editor rule. It is not a Vue component.

A **store** is the Pinia store for Vue snapshots, menus, and history.

A **helper** is a TypeScript function with no Vue component and no scene object. `src/editor/lib/format.ts` and `src/editor/lib/scrub.ts` are helpers.

**Scene mount** is the code that mounts the live scene. `src/editor/scene/useMountedScene.ts` is scene mount code.

## Rules

1. Name the kind before you create the file. Use the path for that kind.
2. Look in that directory for a file that already does the job. Use that file when it exists.
3. Do not create a directory under `src/editor/components/` that the table does not list. The directories there are `ui`, `layout`, `icons`, `docks`, `panels`, `dialogs`, and `inspector`.
4. Do not put an SVG icon in `ui` or in `layout`.
5. Do not put a layout primitive in `layout` or in `icons`.
6. Do not put a structural element in `ui` or in `icons`.
7. Do not put a feature component, a dock, a panel, a dialog, or an inspector section in `ui`, `layout`, or `icons`. Put a dock in `docks`. Put a panel in `panels`. Put a dialog in `dialogs`. Do not put a dock, a panel, or a dialog in `src/editor/components/` itself.
8. Do not put a Vue component in `src/editor/stores/`, `src/editor/lib/`, or `src/editor/scene/`.
9. Move an existing file only when the task says to move that file.

## Examples

| You are adding                                                                      | Kind               | Path                               |
| ----------------------------------------------------------------------------------- | ------------------ | ---------------------------------- |
| A split or a scroll frame that several screens use and that does not call the store | Layout primitive   | `src/editor/components/ui`         |
| `TopBar.vue` or another shell that frames the whole editor                          | Structural element | `src/editor/components/layout`     |
| An SVG graphic, `Icon.vue`, or an `*Icons.ts` module                                | SVG icon           | `src/editor/components/icons`      |
| `PopupMenu.vue`, the viewport, or a tree row                                     | Feature component  | `src/editor/components/`           |
| `SceneDock.vue`, `FileDock.vue`, `NodeDock.vue`, or `InspectorDock.vue`             | Dock               | `src/editor/components/docks`      |
| `BottomPanel.vue`, `OutputPanel.vue`, `HistoryPanel.vue`, or `PhysicsPanel.vue`     | Panel              | `src/editor/components/panels`     |
| `CreateNodeDialog.vue`, `HelpDialog.vue`, or another dialog                         | Dialog             | `src/editor/components/dialogs`    |
| `Section.vue`, `PropRow.vue`, or another inspector field                            | Inspector section  | `src/editor/components/inspector/` |
| `EditorPage.vue`                                                                    | Shell page         | `src/editor/pages/`                |
| Scene file, history, or editor state                                                | State module       | `src/editor/`                      |
| Pinia editor store                                                                  | Store              | `src/editor/stores/`               |
| `format.ts` or `scrub.ts`                                                           | Helper             | `src/editor/lib/`                  |
| `useMountedScene.ts`                                                                | Scene mount        | `src/editor/scene/`                |
