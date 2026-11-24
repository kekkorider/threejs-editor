# Issues

Review of the editor against `AI_RULES.md`. Design tokens are resolved below. The other items are still open.

## Resolved

### Design tokens

`--node` was both the node-kind color and the Node dock height. `editor.css` defined the color, then overwrote it with `280px`. `EditorPage` set the same variable inline from the saved dock height, so node icons lost their color.

Surface, border, selection, and syntax colors were also repeated as raw values in `editor.css`, `ScenePage.vue`, `NodeDock.vue`, `CreateNodeDialog.vue`, and `ConnectSignalDialog.vue`. `src/style.css` defined a second `:root` palette, including another `--accent`, and nothing imported it.

Tokens now live in `src/editor/tokens.css` on `:root`. Layout sizes use `--dock-left`, `--dock-right`, `--dock-bottom`, `--dock-files`, `--dock-node`, and `--dock-script`. `--node` is only the kind color. `EditorPage` writes the dock sizes onto the layout variables.

### Unused route shell

`index.html` mounts `<threejs-editor>`, which mounts `EditorPage`. `App.vue`, `router.ts`, `ScenePage.vue`, and the `vue-router` dependency are removed. `gsap` stays. `ROADMAP.md` reserves it for camera and UI motion, and `vite.lib.config.ts` still lists it as a library external.

### Dialog names and focus

Create New Node, Create Component, and Help use `role="dialog"`, `aria-modal="true"`, and a title id. Opening a dialog moves focus to it. Closing it returns focus to the control that opened it. Each close button has the name Close.

## Open

### Keyboard and dialog semantics

- Scene-tree rows, file rows, and component rows are click-only `div`s. Expand buttons are icon-only and have no name. The popup menu has no menu role or arrow-key behavior.
- Viewport tool buttons expose their state only through a CSS class. Toolbar `<select>` elements use `outline: none` and `border: 0`, so keyboard focus is invisible.
- Inspector labels are `div`s, so the color and number inputs are unnamed.
- `NodeDock.vue`, `CreateNodeDialog.vue`, `ConnectSignalDialog.vue`, and `Icon.vue` ship unscoped `<style>` blocks, so classes such as `.text-btn` are global.

### Narrow layout

Dock columns stay `--dock-left` and `--dock-right` (220px and 250px under 1100px). The center track is `minmax(0, 1fr)`, so a narrow window can leave the 3D view with no width. Add a breakpoint that stacks or hides the docks.

Every mounted view is interactive editor UI inside the Vite custom element, so there is no server-rendered component to split off.
