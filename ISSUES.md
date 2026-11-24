# Issues

Review of the editor against `AGENTS.md`. Resolved items are below. Open items follow.

## Resolved

### Design tokens

`--node` was both the node-kind color and the Node dock height. `editor.css` defined the color, then overwrote it with `280px`. `EditorPage` set the same variable inline from the saved dock height, so node icons lost their color.

Surface, border, selection, and syntax colors were also repeated as raw values in `editor.css`, `ScenePage.vue`, `NodeDock.vue`, `CreateNodeDialog.vue`, and `ConnectSignalDialog.vue`. `src/style.css` defined a second `:root` palette, including another `--accent`, and nothing imported it.

Tokens now live in `src/editor/tokens.css` on `:root`. Layout sizes use `--dock-left`, `--dock-right`, `--dock-bottom`, `--dock-files`, `--dock-node`, and `--dock-script`. `--node` is only the kind color. `EditorPage` writes the dock sizes onto the layout variables.

### Unused route shell

`index.html` mounts `<threejs-editor>`, which mounts `EditorPage`. `App.vue`, `router.ts`, `ScenePage.vue`, and the `vue-router` dependency are removed. `gsap` stays. `ROADMAP.md` reserves it for camera and UI motion, and `vite.lib.config.ts` still lists it as a library external.

### Dialog names and focus

Create New Node, Create Component, and Help use `role="dialog"`, `aria-modal="true"`, and a title id. Opening a dialog moves focus to it. Closing it returns focus to the control that opened it. Each close button has the name Close.

### Keyboard and dialog semantics

Scene-tree rows, file rows, and component rows accept Enter and Space. Expand buttons are named Expand or Collapse. The popup menu uses `role="menu"` and moves with the arrow keys. Viewport tool buttons expose `aria-pressed`. Toolbar selects show an accent outline on focus. Inspector labels name the color and number inputs. `NodeDock.vue`, `CreateNodeDialog.vue`, `ConnectSignalDialog.vue`, and `Icon.vue` use scoped style blocks.

### Narrow layout

The old rule under 1100px set the dock columns to 220px and 250px. `EditorPage` writes the saved widths inline, so that rule did not apply. The center track was `minmax(0, 1fr)`. A narrow window could give the 3D view no width.

The editor now stacks the docks when the window is narrower than the two saved dock widths plus 360px. The 3D view stays at least 240px tall. The docks sit under it, and the page scrolls to them. Game mode and Distraction Free Mode still hide the docks. Screen names stay hidden under 1100px.

Every mounted view is interactive editor UI inside the Vite custom element. There is no server-rendered view to separate. The views stay on the client.

## Open

### Scene tree root

Vite warns that `SceneTreeNode` has a non-element root. A runtime directive on that component does not apply. The root is a `<template v-if>` in `src/editor/components/SceneTreeNode.vue`.
