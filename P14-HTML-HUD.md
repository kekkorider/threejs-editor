---
name: P14 HTML HUD
overview: >-
  Ship a DOM overlay HudModule (pointer-events none, interactive children opt in)
  with setStatus / setPrompt / setMuted / setVisible, mute wired to AudioModule,
  and Godot-like Themes as CSS variables + classes. Minimal Create Node kinds
  CanvasLayer, Panel, Label, Button. Theme resource JSON applies type defaults,
  variations, inheritance, and per-node overrides. Done when status updates from
  code and mute clicks without blocking the canvas elsewhere.
todos:
  - id: scaffold-hud-module
    content: >-
      Add src/webgl/modules/Hud.ts (ContextModule). Mount overlay root on
      canvasContainer. Register in index.ts + types.d.ts. Import hud.css.
      Root pointer-events none. Safe-area + resize. No Create Node yet.
    status: pending
  - id: hud-api-chrome
    content: >-
      Built-in chrome: status, prompt, mute button. Implement setStatus,
      setPrompt, setMuted, setVisible (GSAP fade). Dirty-check text writes.
      Mute → modules.audio.setMuted. stopPropagation on interactive hits.
      Depends: scaffold-hud-module.
    status: pending
  - id: theme-css-model
    content: >-
      Theme JSON schema + applyThemeToElement (CSS vars + type/variation
      classes). Default embedded theme. Inheritance via CSS cascade on the
      overlay tree. Per-node override map → element style vars. No StyleBox
      objects. Files: src/webgl/hud/theme.ts + hud.css tokens. Depends:
      scaffold-hud-module.
    status: pending
  - id: theme-resource-file
    content: >-
      res:// theme files (.theme.json) via projectFs read/write helpers.
      Optional project default theme path (settings or first CanvasLayer).
      ResourceSlot accept .theme.json. Depends: theme-css-model.
    status: pending
  - id: create-node-kinds
    content: >-
      NodeKind CanvasLayer | Panel | Label | Button (no 3D suffix). NODE_TYPES
      group UI. Empty Object3D markers. create* in state.ts. CreateNodeDialog
      hints. Icons/format. Parent rule: Panel/Label/Button under CanvasLayer
      (or under another Control). Depends: scaffold-hud-module.
    status: pending
  - id: control-dom-sync
    content: >-
      EditorState syncs CanvasLayer subtree → HudModule DOM (create/update/
      reorder/remove). Anchor/margins as CSS. Visible flag. Layer order from
      CanvasLayer.layer. Edit preview visible. Interactive mute/button only in
      Play (or when playing). Depends: create-node-kinds, theme-css-model.
    status: pending
  - id: inspector-serialize
    content: >-
      controlSettings.ts + CanvasLayer/Panel/Label/Button inspector sections.
      SceneNodeRecord.control? fields. sceneFile NODE_KINDS. capture/apply.
      Theme path + themeTypeVariation + overrides. Depends: control-dom-sync,
      theme-resource-file.
    status: pending
  - id: boot-demo-binding
    content: >-
      index.ts demo: setStatus/setPrompt, mute toggle proves audio silence.
      Optional scene CanvasLayer with Label+Button if Create Node ships same
      PR. Depends: hud-api-chrome. Soft-depends: inspector-serialize.
    status: pending
  - id: done-when-wiki
    content: >-
      Done-when: status from code; mute without blocking canvas. Mark ROADMAP
      P14. wiki/HUD.md + Sidebar/Home/Limits/Nodes/Architecture. GODOT.md.
      Stop. No P15. Depends: hud-api-chrome, boot-demo-binding. Soft-depends:
      inspector-serialize.
    status: pending
---

# P14 — HTML HUD

**Phase.** **P14** — HTML HUD module.

**Status.** Implemented on `roadmap/p14-html-hud`. This document remains the design plan.

**Branch.** `roadmap/p14-html-hud`.

**Base.** Latest `origin/main` (P13 merged).

**Roadmap source.** `ROADMAP.md` → **P14 — HTML HUD**.

**Library.** Custom only. Rejected: `troika-three-text` as default HUD. No new UI npm packs (no Babylon GUI, no CSS-in-JS runtime). Use DOM + CSS. `gsap` already in tree for fade.

**User constraints (locked in this plan).**

1. Keep the system **as simple as possible** for a web engine.
2. Prefer **DOM/CSS** over a canvas GUI.
3. Support **Godot-style Themes** via **CSS variables and classes**, not a heavy StyleBox engine.
4. Decide editor authoring + runtime wiring (below).

**Roadmap done-when (unchanged gate).**

1. Status updates from code.
2. Mute clicks without blocking the canvas elsewhere.

Create Node, Theme resource, and Control tree are **added scope** so Themes have a tree. They do not replace the done-when checks. Agents may ship **scaffold + API + mute** first and land Create Node / Theme file in the same PR before marking P14 done.

**Out of scope for P14.**

- Full Godot Control set (containers, scroll, LineEdit, RichText, Tree, TextureRect, nine-patch).
- StyleBox / StyleBoxFlat / StyleBoxTexture as first-class resources (map looks to CSS).
- World-space / diegetic / XR UI.
- Vue components inside the **runtime** HUD overlay (plain DOM under HudModule).
- Flow pause wiring (P15 consumes HUD status).
- Input remapping UI, health bars bound to ECS, screen-space follow labels.
- `troika-three-text` or canvas text.

**Open questions.** See §9 (few; each has a recommended answer).

---

## 1. What the feature does

1. **HudModule** — `ContextModule` that owns one full-bleed DOM overlay on the game canvas container.
2. **Built-in chrome** — status line, prompt line, mute control. Code calls `setStatus`, `setPrompt`, `setMuted`, `setVisible`.
3. **Mute** — toggles `modules.audio.setMuted` (P10). Click hits the button only. Empty overlay areas pass through to the canvas.
4. **Themes** — a Theme resource sets CSS custom properties and type/variation classes. Inheritance follows the DOM/CSS cascade down the HUD tree. Per-node overrides win.
5. **Minimal UI nodes** — Create Node → `CanvasLayer`, `Panel`, `Label`, `Button`. Scene tree + inspector + save/load. Runtime sync builds DOM under the overlay.
6. **Binding** — game code talks to HudModule API. Authored Labels/Buttons update from inspector fields. Mute Button (built-in or authored) calls audio.

---

## 2. How Godot 4 does it

| Piece | Godot | Web mapping here |
| --- | --- | --- |
| Overlay root | `CanvasLayer` (2D draw layer over 3D) | `CanvasLayer` node → DOM subtree under HudModule |
| Widgets | `Control` and subclasses | DOM elements (`div`/`button`/`span`) |
| Skin | `Theme` resource | `.theme.json` → CSS vars + classes |
| Type defaults | Theme type = class name (`Button`, `Label`) | `.hud-type-Button`, `.hud-type-Label` |
| Variations | `theme_type_variation` + `Theme.set_type_variation` | `.hud-var-<Name>` with `base` in JSON |
| Per-node | `add_theme_*_override` | `overrides` map → element `style` vars |
| Inheritance | Theme on Control applies down Control chain until break | CSS vars inherit on the overlay subtree |
| StyleBox | Panel/button backgrounds as resources | CSS `background`, `border`, `border-radius`, `padding` |
| Project theme | `gui/theme/custom` | Default theme embedded + optional project path |

Godot lookup order (branch → root Theme → project → default) becomes: **node overrides → variation class → type class → ancestor Theme vars → default theme CSS**.

A non-Control / non-CanvasLayer ancestor does not break CSS inheritance on the DOM side. Scene parenting rule still requires Controls under a `CanvasLayer` so the editor knows which overlay root owns them.

---

## 3. Peer engines (what suits the web)

| Engine | Approach | Takeaway |
| --- | --- | --- |
| **Unity uGUI** | Canvas + RectTransform + EventSystem. Mesh rebuild on dirty canvas. | Anchors ≈ CSS absolute + insets. Avoid “dirty whole tree” by not recreating DOM every frame. |
| **Unity UI Toolkit** | UXML + USS (HTML/CSS-like), retained mode. | Closest mental model for web Themes. We use real CSS instead of USS. |
| **Unreal UMG** | Widget tree + Style / Style Set. | Keep widget set tiny. Style = Theme. |
| **Babylon GUI** | Canvas2D or fullscreen texture ADTs. | Reject for P14. Extra GPU text path. ROADMAP wants HTML HUD. |
| **PlayCanvas** | Screen/Element **or** HTML/CSS overlay. Docs: `pointer-events: none` on overlay, `auto` on controls; stopPropagation on interactive; prefer `transform` for motion. | **Primary reference for web performance.** |

**Choice.** PlayCanvas-style HTML overlay + Godot-shaped Theme names + Unity UI Toolkit–like CSS variables. Not a canvas GUI.

---

## 4. Chosen design

### 4.1 HudModule (foundation)

```ts
// src/webgl/modules/Hud.ts
export class HudModule extends ContextModule {
  /** Overlay root: position absolute; inset 0; pointer-events: none; z-index above canvas. */
  readonly root: HTMLElement
  setStatus(text: string): void
  setPrompt(text: string): void
  setMuted(muted: boolean): void
  setVisible(visible: boolean): void  // GSAP opacity fade allowed
  applyTheme(theme: HudTheme | null): void
  /** Sync authored Control tree (called from EditorState / play mount). */
  syncTree(layers: HudLayerSpec[]): void
  onAwake(): void   // create root, mount, bind mute
  onDestroy(): void // remove root, kill tweens
}
```

**Mount.** Append `root` to `this.ctx.canvasContainer` (same host as the canvas). Style container `position: relative` if needed so the overlay covers the canvas only, not the editor docks.

**Pointer policy.**

- `root { pointer-events: none }`
- Interactive children `{ pointer-events: auto }`
- On interactive: `pointerdown` / `click` / `wheel` / `keydown` → `stopPropagation()` so Input / Orbit do not see the hit (PlayCanvas pattern).
- Empty areas do not receive events → canvas keeps them.

**Built-in chrome** (always present; satisfies done-when without scene nodes):

| Slot | Role | Selector / data |
| --- | --- | --- |
| Status | Short gameplay line | `[data-hud="status"]` |
| Prompt | Hint / “press …” | `[data-hud="prompt"]` |
| Mute | Toggle button | `[data-hud="mute"]` |

Mute click → `modules.audio.setMuted(!audio.muted)` and refresh button label/pressed state.

**Visibility.** `setVisible(false)` fades opacity to 0 and sets `aria-hidden`. Keep `pointer-events` none while hidden. GSAP only for this fade (conventions already allow HUD fades).

### 4.2 Theme model (CSS-first)

**File.** `res://themes/default.theme.json` (ship a default in code; write to project on first need optional).

```ts
export interface HudTheme {
  version: 1
  /** Optional display name. */
  name?: string
  /** Per-type CSS variables (Godot theme type). */
  types: Record<string, { vars: Record<string, string> }>
  /** Variations extend a base type name. */
  variations: Record<string, { base: string, vars: Record<string, string> }>
}
```

**Apply.**

1. Put type class `hud-type-<Type>` on the element (`Label` → `hud-type-Label`).
2. If `themeTypeVariation` set, add `hud-var-<Variation>` and merge variation vars after type vars.
3. Write merged vars onto the element with `element.style.setProperty('--hud-…', value)` **or** inject a scoped `<style>` block for the Theme once on the layer root.
4. Prefer **layer-root stylesheet** for type/variation defaults (one style tag per Theme). Prefer **element style** only for per-node overrides (small map).

**Token names** (fixed allow-list in `hud.css` / theme.ts — do not invent free-form StyleBox keys):

| Var | Maps Godot idea |
| --- | --- |
| `--hud-font-family` | font |
| `--hud-font-size` | font_size |
| `--hud-font-color` | font_color |
| `--hud-font-weight` | constants / bold |
| `--hud-bg` | StyleBox bg |
| `--hud-border-color` | StyleBox border |
| `--hud-border-width` | StyleBox border width |
| `--hud-radius` | StyleBox corner radius |
| `--hud-padding` | content margin |
| `--hud-opacity` | modulate-ish |

**Inheritance.** Children inherit CSS variables from ancestors. A child Theme path on a nested Panel swaps the stylesheet for that subtree (Godot child Theme merge — keep simple: child Theme **replaces** type defaults for that subtree).

**Per-node overrides.** `overrides: Record<string, string>` on the Control settings (keys = var names without inventing a second system). Highest priority.

**Variations.** Inspector string `themeTypeVariation` (e.g. `Header`, `MuteButton`). Must exist in the active Theme `variations` map; unknown name → type defaults only (document in Limits).

### 4.3 Create Node / scene tree

| Kind | Group | Scene object | DOM |
| --- | --- | --- | --- |
| `CanvasLayer` | UI | Empty `Object3D` | Overlay host (`div.hud-layer`) |
| `Panel` | UI | Empty `Object3D` | `div.hud-type-Panel` |
| `Label` | UI | Empty `Object3D` | `span`/`div.hud-type-Label` |
| `Button` | UI | Empty `Object3D` | `button.hud-type-Button` |

**Rules.**

1. Names have **no `3D` suffix** (AGENTS / translate-godot).
2. `Panel` / `Label` / `Button` must live under a `CanvasLayer` (directly or via other Controls). If not, show them in the scene tree but **do not mount DOM** (log once). Matches Godot “Control under CanvasLayer” practice for screen HUD.
3. 3D transform on these nodes is **ignored for layout** in P14 (anchors/CSS only). Optional: hide transform rows in inspector for UI kinds later; not required.
4. `CanvasLayer.layer` (int) sets `z-index` among layers.
5. `CanvasLayer.themePath` (`res://…theme.json` or empty = default).

**Why Create Node is in scope.** Themes need a tree for inheritance, variations, and overrides. Built-in chrome alone cannot demonstrate per-type Theme application. Keep the set to **four kinds**.

### 4.4 Control data model + serialization

```ts
// src/editor/controlSettings.ts (name may be hudSettings.ts)
export type HudControlKind = 'CanvasLayer' | 'Panel' | 'Label' | 'Button'

export interface ControlSettings {
  /** Theme type variation name. Empty = base type. */
  themeTypeVariation: string
  /** CSS var overrides. */
  overrides: Record<string, string>
  /** Anchor preset-ish: top-left, top-right, bottom-left, bottom-right, full. */
  anchor: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'full' | 'center'
  /** CSS pixel offsets from anchored corner. */
  offsetLeft: number
  offsetTop: number
  offsetRight: number
  offsetBottom: number
  /** Label / Button text. */
  text: string
  /** Button action. P14: '' | 'mute'. Extensible later. */
  action: '' | 'mute'
  /** CanvasLayer only. */
  layer: number
  themePath: string | null
}
```

`SceneNodeRecord` gains `control?: ControlSettings | null` (same pattern as `particles?` / `audio?`).

**Inspector sections** under `src/editor/components/inspector/`:

- `HudLayerSection.vue` — layer, themePath (`ResourceSlot` accept `.theme.json`)
- `HudControlSection.vue` — shared variation, overrides (simple key/value or few common props), anchor, offsets, text, action

Follow `ParticlesSection` / `TrailSection` + `PropRow` patterns from P13.

### 4.5 Runtime binding

| Source | Target |
| --- | --- |
| Game / Flow (later P15) | `modules.hud.setStatus(state)` |
| Game code | `setPrompt`, `setVisible` |
| Mute button / `action: 'mute'` | `setMuted` ↔ `audio.setMuted` |
| Authored Label `text` | DOM textContent on sync |
| Theme file change | re-apply Theme on layer |

No per-frame binding bus in P14. Callers push when values change. Dirty-check inside setters.

**Editor vs Play.**

- **Edit:** show Control DOM for layout/Theme preview. Buttons do not steal editor input (`pointer-events: none` on interactive in edit), **or** only enable mute in Play. Recommend: interactive `auto` only while `playing`.
- **Play:** built-in chrome + authored tree interactive where marked.

### 4.6 Files / modules to add or change

| Path | Action |
| --- | --- |
| `src/webgl/modules/Hud.ts` | **New** ContextModule |
| `src/webgl/hud/theme.ts` | **New** Theme types, parse, apply |
| `src/webgl/hud/hud.css` | **New** overlay layout, tokens, type styles |
| `src/webgl/index.ts` | Register module + boot demo status/mute |
| `src/types.d.ts` | `hud: HudModule` |
| `src/editor/controlSettings.ts` | **New** defaults / sanitize / copy |
| `src/editor/state.ts` | NodeKind, create*, sync DOM, play hooks |
| `src/editor/sceneFile.ts` | `control?`, NODE_KINDS |
| `src/editor/stores/editor.ts` | Create draft routing, edit helpers |
| `src/editor/components/dialogs/CreateNodeDialog.vue` | UI group hints |
| `src/editor/components/inspector/HudLayerSection.vue` | **New** |
| `src/editor/components/inspector/HudControlSection.vue` | **New** |
| `src/editor/components/inspector/ResourceSlot.vue` | Reuse (accept `.theme.json`) |
| `src/editor/lib/format.ts` + icons | Kind chrome |
| `src/editor/tokens.css` | **Do not** put gameplay HUD tokens here (editor chrome only). Game HUD vars live in `hud.css`. |
| `ROADMAP.md` / `wiki/HUD.md` / `GODOT.md` / Limits / Nodes / Architecture / Sidebar / Home | Finish |

**code-structure.** Inspector sections → `src/editor/components/inspector/`. Runtime → `src/webgl/modules/` + small `src/webgl/hud/` helper folder (theme + css). Do not invent new editor component directories.

### 4.7 Performance

1. **No layout thrash.** Setters compare previous string/bool before writing DOM.
2. **Batch sync.** `syncTree` rebuilds only when scene UI nodes change (create/delete/reorder/inspector edit), not every frame.
3. **Motion.** If fade/slide: `opacity` / `transform` only (PlayCanvas). No animating `top`/`left` every frame.
4. **Pointer.** Default none; interactive opt-in. Prevents canvas loss and reduces hit-testing cost.
5. **Safe area.** `padding: env(safe-area-inset-*)` on overlay root.
6. **Resize.** Overlay is `inset: 0` on the canvas container. No manual pixel resize loop. `ResizeObserver` only if anchor math needs container size (prefer CSS anchors).
7. **High DPI.** Browser paints HTML. Prefer `rem` / `px` CSS. Do not multiply layout by `devicePixelRatio`.
8. **Compositing.** Keep overlay mostly opaque small widgets. Avoid huge semi-transparent full-screen blurs over the canvas on mobile.

### 4.8 Registration

```ts
starter.addModules({
  // …
  hud: new HudModule(),
})
```

```ts
// types.d.ts
hud: HudModule
```

---

## 5. Risks

| Risk | Mitigation |
| --- | --- |
| Overlay covers editor chrome | Mount only on `canvasContainer` inside Viewport, not `document.body`. |
| Mute / button steals Orbit in edit | Interactive `pointer-events: auto` only while playing. |
| Theme system becomes StyleBox clone | Fixed CSS var allow-list. No StyleBox resources. |
| Create Node scope blows past done-when | Ship API+mute first. Create Node is same phase but ordered after foundation. Done-when does not require authored Button if built-in mute works. |
| Audio module missing mute API | Already exists: `setMuted` / `muted` on `AudioModule`. |
| Double HUD (built-in + authored mute) | Built-in mute always available. Authored `action: 'mute'` optional. Wiki: prefer one mute control. |
| CSS inheritance vs Godot Theme chain break | Document: DOM cascade ≠ Godot non-Control break. Scene rule still requires CanvasLayer parent. |
| GSAP vs reduced motion | Honor `prefers-reduced-motion` → instant visibility toggle. |

---

## 6. Verification

**Done-when (required)**

1. From code (boot demo or console): `modules.hud.setStatus('…')` updates the overlay text.
2. Mute click silences audio (`audio.muted === true`) and empty overlay regions still rotate/orbit / receive canvas input.

**Theme / Create Node (phase completeness)**

3. Create Node → UI → CanvasLayer / Panel / Label / Button.
4. Theme path on CanvasLayer changes Label/Button look via CSS vars.
5. `themeTypeVariation` + per-node override change one control without breaking siblings.
6. Save / reload scene restores `control` fields and Theme path.
7. No new HUD npm dependencies. No `troika-three-text`.

**Docs**

8. `ROADMAP.md` P14 `[x]`. New wiki **HUD**. Limits no longer lists HUD as missing. GODOT.md moves HUD/Theme bullets as far as shipped.

---

## 7. Ordered implementation steps

Independently executable todos are in frontmatter. Dependency notes:

```
scaffold-hud-module
 ├─► hud-api-chrome ─────────────────────────────┐
 ├─► theme-css-model ─► theme-resource-file ─┐   │
 └─► create-node-kinds ─► control-dom-sync ──┼───┤
                          inspector-serialize ◄──┘   │
                              │                      │
                              ▼                      ▼
                         boot-demo-binding ◄── hud-api-chrome
                              │
                              ▼
                         done-when-wiki
```

**Agent split suggestion.**

| Agent | Todos |
| --- | --- |
| A (runtime) | `scaffold-hud-module`, `hud-api-chrome`, `theme-css-model`, `boot-demo-binding` |
| B (editor) | `create-node-kinds`, `control-dom-sync`, `theme-resource-file`, `inspector-serialize` |
| Either | `done-when-wiki` after A+B merge |

Agent B waits on `scaffold-hud-module` + `theme-css-model` types/exports before DOM sync.

---

## 8. Godot comparison summary (for implementers)

- Match **names**: CanvasLayer, Panel, Label, Button, Theme, theme type variation.
- Match **behaviors** that fit the web: overlay layer, Theme inheritance, mute → audio bus master mute.
- **Do not** port StyleBox drawing, full Control layout min/size flags, or focus neighbor graphs in P14.
- Visible node names: no `3D` suffix.

---

## 9. Open questions (for the user)

1. **Create Node UI kinds in P14?**  
   **Recommend: yes** — only `CanvasLayer`, `Panel`, `Label`, `Button`. Needed for Theme inheritance demos. Built-in chrome still covers the roadmap done-when if editor work slips.

2. **Theme file format?**  
   **Recommend: JSON** (`.theme.json`) that sets CSS variables + variation map. Easier inspector and ResourceSlot than freeform `.css` uploads. Optional later: import raw CSS.

3. **Mute / Button interaction in the edit viewport?**  
   **Recommend: Play only.** Edit shows layout and Theme preview with `pointer-events: none` on interactive controls so the editor keeps the canvas.

---

## 10. STE100 status summary

- Phase: P14 (planning only).
- Branch: `roadmap/p14-html-hud`.
- Plan: `/cursor/stores/bc-457daec7-8801-49da-8065-0079774e1e51/plans/p14-html-hud.plan.md`.
- Result: plan written. No code. No commit.
