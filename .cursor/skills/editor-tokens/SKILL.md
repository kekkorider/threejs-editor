---
name: editor-tokens
description: >-
  Applies the editor color and layout tokens in src/editor/tokens.css. Use when
  adding or changing editor CSS, colors, design tokens, dock size variables, or
  a Vue component style in threejs-starter.
---

# Editor tokens

One palette lives in [src/editor/tokens.css](../../../src/editor/tokens.css), on `:root`. [src/editor/editor.css](../../../src/editor/editor.css) imports it.

- Do not add a hex color in component CSS. Do not put a second palette on `:root`.
- `--node` is only the kind color. Layout sizes use `--dock-left`, `--dock-right`, `--dock-bottom`, `--dock-files`, `--dock-node`, `--dock-script`, and `--bar`. `EditorPage` writes the saved dock sizes onto those layout variables.
- Scene data stays in script, not in the token file. Example: default hemisphere colors in `CreateNodeDialog.vue`.
- Alpha overlays use `color-mix` from the named colors.

Roles already named:

- Surfaces: `--base`, `--chrome`, `--dock`, `--title`, `--inset`, `--code`.
- Lines: `--line`, `--edge`, `--field-line`, `--field-border`.
- Type: `--font`, `--font-dim`, `--font-mute`.
- Accent and selection: `--accent`, `--select`, `--drop`.
- Kind colors: `--mesh`, `--node`, `--light`, `--camera`, `--world`, `--body`, `--audio`, `--component`, `--scene-file`, `--folder`, `--material`.
- Syntax: `--tok-k` through `--tok-m`.
