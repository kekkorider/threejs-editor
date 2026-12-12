# Godot-style editor

The editor should feel like Godot 4: the same docks, the same way a node is created and inspected, and the same idea that a scene is a tree of nodes with resources beside it. It is a Three.js editor, so names and materials follow Three.js. Behavior and layout follow Godot.

`PLAN.md` records why the scene and the editor share one canvas. This file records which Godot features already exist and which ones are still missing.

When a feature lands, move it from **Not yet** into **Already in place**. Do not add a Godot feature that the editor cannot actually use.

## Already in place

### Shell

- Top menus: Scene, Project, Debug, Editor, Help.
- Docks: Scene tree, File system, Inspector, Script, and a bottom panel with TSL, Node Editor, Output, History, and Physics.
- Screens: 3D, Script, Game, AssetLib. The 2D screen was removed on purpose. Everything in this editor is 3D.
- Draggable splitters. Dragging the File system splitter upward makes that dock taller. Dragging the Node splitter upward makes that dock taller. The sizes are saved in `settings.json`.
- Create Node dialog, grouped as Node, Mesh, Camera, Light, and Resource. Resource creates a material file or a geometry file. The dialog sets the name and every parameter for that file.
- Right-click menus on the scene tree and on inspector values.

### Scene tree

- A World root.
- Node kinds: Node, WorldEnvironment, MeshInstance, Camera, DirectionalLight, OmniLight, SpotLight, HemisphereLight. Visible names do not use a `3D` suffix.
- Add, rename, duplicate, delete, and reparent.
- Nodes created in the editor stay in the scene.

### Viewport

- `Viewport.vue` mounts the canvas in the editor.
- Grid at an editable position, with visibility, size, divisions, center color, and cell color. It hides outside the editor and while playing.
- Move, rotate, and scale gizmos, in world or local space, with optional snapping.
- Camera views: Perspective, Top, Front, Right.
- Click to select. Shift-click adds a node, and Ctrl-click toggles it. Shift-click in the scene tree selects the rows from the anchor to the clicked one. Focus frames every selected node.
- List the nodes under the cursor. The list button on the viewport toolbar opens that menu on click, and Alt+right-click opens it from any tool. One node is selected immediately. Shift adds it, and Ctrl toggles it. A row shows the node name, and its tooltip shows the type and the path. Right-drag orbits in that mode.
- Select mode drags a selection rectangle. Shift adds the nodes inside it, and Ctrl removes them. Right-drag orbits in that mode. Each selected node draws a box. Move, rotate, and scale transform the whole selection, and Delete and Duplicate do too. The inspector edits the active node, the last one selected.
- Play, pause, and stop. Play hides the grid, gizmos, and light badges.
- Orbit controls start aimed at `[0, 0, 0]`.
- Each light has a labeled badge: Directional, Omni, Spot, Hemisphere.
- A camera draws its frustum and a Camera badge. The badge hides while you look through that camera.
- A WorldEnvironment draws an Env badge so it can be selected. The badge hides while playing.
- Directional and spot lights also draw an arrow along the direction they shine (local -Z). Omni and hemisphere lights have no single aim, so they do not get an arrow.
- Spot lights also draw a cone: a ring where Angle meets Range, eight spokes back to the light, and a center line out to Range. The direction arrow stays. A Range of 0 does not end, so that cone is drawn at a fixed length.
- Shaded draws the picture. Debug Split replaces it with four labeled quadrants: shaded color (top-left), camera distance (top-right, closer is darker and anything past about 32 m stays white), view-space normals (bottom-left), and motion since the previous frame (bottom-right, still pixels gray).
- Preview sun and preview environment fill the viewport when the scene has no DirectionalLight or no WorldEnvironment. Toolbar toggles turn each on or off. The three-dot menu edits color, energy, altitude, azimuth, shadows, and environment fields. Settings are project-wide in `res://settings.json`. Play and leaving the editor hide both. Add Sun to Scene and Add Environment to Scene create real nodes from those settings. Shift on either button adds both.

### Inspector

- Property filter.
- Transform. New meshes start at position `[0, 0, 0]`, rotation `[0, 0, 0]`, scale `[1, 1, 1]`.
- Geometry type and parameters, including shared geometry.
- Mesh group on a mesh. The configuration row holds the geometry file. The Geometry row holds the primitive type and its parameters. With no geometry file, configuration shows Create Geometry. That button opens the Create Node dialog on Geometry. Drag a mesh file onto the slot to assign it. Click the slot for New, Make Unique, Clear, and the other files of that type.
- Material group on a mesh. It holds one Edit material button. The button opens that material in the Inspector: Open Node Editor, then name, preset, cull, transparency, and wireframe. Cull and Transparent stay equal to the node editor's Side and Transparent. A single click on a material file does the same, and the TSL panel shows that material's code. Cast Shadow sits under Visibility.
- Projection holds the camera frustum. Camera holds Current, Preview, Sync Viewport, and Layers. View Offset stays its own group.
- Light holds color, energy, ground, and Look at. Omni holds Range. Spot holds Range, Angle, and Penumbra.
- Light color, energy, range, spot angle, penumbra, and Look at for directional and spot lights.
- Camera projection, Perspective or Orthographic. Perspective edits FOV, aspect, focus, film gauge, film offset, and focal length, and shows effective FOV, film width, and film height. Orthographic edits left, right, top, and bottom. Both edit near, far, zoom, layers, and view offset (enabled, full width, full height, offset, width, height). Sync Viewport fits the picture to the window while that camera is the view. Current is the camera Play uses. Preview looks through it in the editor.
- Visibility holds Visible and Receive Shadow. A light keeps Cast Shadow here.
- WorldEnvironment edits the viewport environment. Background mode is Color (a flat color, scaled by energy), Sky (a sky drawn behind the scene, scaled by energy), or Canvas (no 3D background, so the panel behind the viewport shows through). Ambient source is Background, Disabled, Color, or Sky, with color, energy, and sky contribution. Fog is exponential or depth. Shadows are on or off, with type Basic, PCF, or VSM. The node has no transform. The one closest to the root is the one the viewport uses. With none in the tree, the viewport uses the preview environment when that preview is on, otherwise a bare clear. The environment map lights the scene and shows in reflections together.
- On World: the grid.
- Right-click a value and choose Reset to restore the value it was created with.

### Scene file

- Save Scene and Load Scene write the node tree, transforms, geometry, materials, light settings, camera settings, each WorldEnvironment, component parameters, and the grid. The scene block still stores the active environment, so a file from before WorldEnvironment nodes existed gains one on load. Saving after the last WorldEnvironment is removed leaves the viewport on the default environment. Ctrl+Shift+S saves the open scene, and Ctrl+Shift+L loads it. The scene tab shows `(*)` until that save.
- The File system lists saved scenes. The open scene uses that path (`res://World.json` until Save Scene As), and the scene tab shows the same file. Ctrl+Alt+S saves to another `res://` path. Click a scene file to open it. An unsaved scene asks before it is replaced.
- Drag a saved scene onto a node, or choose Scene → Instance Scene (Ctrl+Shift+A), to place it as a child. The instance stays linked to that scene. Make Local copies the nodes into the open scene. A scene cannot instance itself or a scene that instances it.

### Project settings

- Project → Project Settings opens a dialog for preview sun, preview environment, and global groups. Apply writes `res://settings.json`. Physics world options stay under Project → Physics.

### Project files

- The first time the editor runs, it creates `threejs-editor/` at the project root. `res://` is that folder. The dev server reads and writes it.
- The File system dock shows that folder as a tree. A row shows the file name. The tooltip shows the `res://` path.
- New Folder, Rename, Duplicate, and Delete work from the dock. Drag a file or folder onto a folder to move it. The open scene cannot be deleted. `settings.json` cannot be deleted.
- A change in the folder updates the dock. An external change does not reload a scene that still shows `(*)`.
- A scene is `Name.json`. The File system row shows `Name`. A mesh is `meshes/Name.json`. A material is `materials/Name.json`. The File system row shows `Name` for those too. A component is `components/*.ts`. The scene stores the mesh and material paths and does not embed those resources. Save Scene writes the files. Create, Make Unique, rename, and delete write the file at once. Apply writes the component file at once. Double-click a JSON file to edit it in the Script screen. A single click selects a component file. Double-click opens it in the Script screen. Renaming a component file renames that component in the scene tree. Shift and Ctrl select file rows the same way they select scene nodes. Undo and redo include file create, rename, move, duplicate, and delete. Panel sizes are stored in `settings.json` when a splitter is released.
- `res://settings.json` stores the open scene path, physics, the preview sun, the preview environment, and global groups. The editor creates it with the defaults when it is missing. Scenes and these settings are not stored in browser storage. If the folder has no scene and the browser still has older saved scenes, the editor copies those scenes into the folder once.

### Resources

- Primitive meshes under `res://meshes`.
- TSL materials under `res://materials`, with presets (Lit, Metal, UV, Checker, and the others in the create dialog).
- Import settings for models, textures, and audio under `res://` (`*.import.json` sidecars). Select an asset in the File system to edit Scale, mipmaps, or audio loop/volume. Reimport refreshes tagged scene instances. Binary assets load through `/__editor/fs/raw`.
- Open Node Editor shows the node editor in the bottom panel, beside TSL and Output. The panel button Open in New Window moves that editor into its own window. Dock to Bottom Panel puts it back. Closing the window does the same. Double-click a material file to open the same tab. Each edit applies to every mesh that uses that material. The node graph is stored in the material JSON file. The File system lists that file without `.json`. A single click on the file shows its code in the TSL panel and its settings in the Inspector. Cull and Transparent in the Inspector are the material node's Side and Transparent. A change on either side updates the other. Wireframe stays on the Inspector.
- The starter scene is one 1×1×1 cube at `[0, 0, 0]` with the Lit material.

### Lighting

- An empty scene uses the preview sun and preview environment instead of baking default lights into the tree.
- The starter cube uses the Lit preset and casts shadows.
- Directional shadow coverage is wide enough for the floor. Spot and point lights cast shadows.
- Point and spot energy stays bright out to Range instead of falling off with inverse-square decay.

### Simulation

- Project → Physics opens the Physics panel. Enable turns the physics module on or off. The open scene is saved, then the page reloads. While physics is off, `src/webgl/index.ts` does not import `PhysicsModule`.
- The panel edits every crashcat world setting: gravity, contacts, continuous collision detection, narrowphase, solver, and sleeping. It also edits the two collision pairs, Moving / Not Moving and Moving / Moving. Changing a pair saves the scene and reloads, because those layers are fixed when the world is created.
- Turning physics off lists every object that has a physics body and asks before it reloads. Opening the editor with physics already off shows the same list. The objects stay in the scene and do not simulate.
- Create Node → Body adds a physics body. It is the root of that element: it can sit on World or a Node, and a mesh can be dragged under it. It cannot be dropped onto a mesh or onto another body.
- The inspector sets motion type (Static, Kinematic, Dynamic), the collision shape (Box, Sphere, Triangle Mesh, Convex Hull), and the rigid-body fields crashcat stores on a body. Static uses the Not Moving layer. The others use Moving. Triangle mesh and convex hull read a child mesh. The shape is drawn in the editor and hides while playing.
- Play steps the world. Stop removes the simulated bodies, puts each body back to the transform it had in the editor, and leaves the nodes. Pause still sets the timescale to 0.
- Optional ECS (Koota) lives in a dedicated `EcsModule` (`modules.ecs`), not inside `PhysicsModule`. Traits and systems under `src/webgl/ecs/` can drive an `Object3D` (boot demo: `EcsCube`). Godot itself is not ECS-first; this matches a Unity DOTS / Unreal Mass hybrid beside the node tree. There is no Create Node for ECS entities. Bodies stay on crashcat.

### Navigation

- Runtime `NavigationModule` (`modules.navigation`) bakes a solo Recast navmesh from meshes and returns `findPath(from, to)` as `Vector3[]` (or `[]` off-mesh).
- Boot demos a Floor bake and a yellow debug path line. Paths are not auto-followed.
- Godot `NavigationRegion3D` / `NavigationMesh` / `NavigationAgent3D` Create Node kinds are not in the editor yet.
- Human setup guide: [wiki/Navigation.md](wiki/Navigation.md).

### Animation

- Built-in `AnimationPlayer` component on an imported glTF root (or ancestor with `importPath`). Inspector picks clip, playing, loop, time, and showBones (`SkeletonHelper`).
- Stop restores the pose captured when Play started.
- Sample skinned model: `res://assets/fox.glb` when `/fox.glb` is available.
- Transform keying on the host node: right-click Position / Rotation / Scale → Insert Key at the player's `time`; scrub `time` to lerp. Tracks save in the scene with the component.
- There is no Create Node Skeleton3D / bone tree yet. No AnimationLibrary resource files or multi-node path tracks yet.

### Audio

- Create Node → `AudioListener` and `AudioPlayer` (no `3D` suffix in editor kinds).
- Godot `AudioListener3D` → editor `AudioListener` → Three.js `AudioListener` on that node (or the camera when none exists).
- Godot `AudioStreamPlayer` → editor `AudioPlayer` → Three.js `Audio` routed through Web Audio `GainNode` buses named `music` and `ui`.
- Import sidecars store loop/volume defaults. Play starts autoplay/playing players, demo music on `music`, and jump → one-shot on `ui`. Mute silences both buses.
- No Audio bus dock, bus effects, or `AudioStreamPlayer3D` / `PositionalAudio` yet.
- Human setup guide: [wiki/Audio.md](wiki/Audio.md).

### Particles / trails

- Create Node → Effects → `GPUParticles` and `Trail` (no `3D` suffix).
- Godot `GPUParticles3D` → editor `GPUParticles` → WebGPU TSL compute pool (`src/webgl/vfx/Particles.ts`). **Emitting** previews in the edit viewport and in Play. Capacity defaults to 512. Full pool drops new emits.
- Trail is an object-follow ribbon with a NodePath **Target** (Babylon-style). It is not Godot per-particle `trail_enabled` / RibbonTrailMesh.
- No CPUParticles, attractors, collision, or particle trails yet.
- Human setup guide: [wiki/Particles.md](wiki/Particles.md).

### HUD / UI

- Runtime `HudModule` (`modules.hud`) owns a DOM overlay: status, prompt, mute. Mute calls `AudioModule.setMuted`. Overlay uses `pointer-events: none` with interactive children opting in.
- Create Node → UI → `CanvasLayer`, `Panel`, `Label`, `Button` (no `3D` suffix). Markers are empty `Object3D`s; layout is CSS anchors on the overlay.
- Themes are `.theme.json` resources applied as CSS variables and type / variation classes (not StyleBox resources). Inheritance follows the CSS cascade.
- Buttons are interactive in Play only. Full Godot Control set, StyleBox, and 3D UI are not shipped.
- Human setup guide: [wiki/HUD.md](wiki/HUD.md).

### Components

- Components are three-start behaviors (`Object3DBehaviour`) stored as TypeScript files under `res://components`.
- Create one from Scene → Create Component, Ctrl/Cmd+C, or a scene-tree right click → Add Component. The dialog matches Create New Node, lists components that already exist, and can add the selected one to the current object.
- A new component file includes `onAwake`, `onStart`, `onEnable`, `onDisable`, `onUpdate`, `onBeforeRender`, `onAfterRender`, and `onDestroy`.
- Drag a component from the File system, or from that dialog, onto any object in the scene tree to attach it. Drag it from one object onto another to move it.
- Delete a component from the create dialog or the File system. If any object uses it, a warning lists those components before it is removed.
- Double-click a component in the scene tree, or right-click it and choose Edit, to open it in the Script tab. Open scripts are listed on the left. Closing one removes it from that list and leaves the file in the project.
- Apply writes the open TypeScript file and stays disabled until the source changes. Enter keeps the current indentation. The Applied label fades out after a second.
- The inspector edits a component's parameters, such as Spin's axis and speed.

### Scripts

- TSL stays the material script in the bottom panel.
- Double-click a component in the scene tree, or its script icon, to edit it in the Script screen. A single click selects the component. The screen lists open scripts. Closing one removes it from that list and leaves the file in the project.
- A node with a script shows an icon on its scene-tree row. Clicking it opens that script in the dock and leaves the inspector on the node. Several scripts open a list. Right-click the node and choose Open Script to do the same.

### Groups and signals

- The Node dock sits under the Inspector. It has Signals and Groups.
- A group is Local or Global. A local group belongs to the open scene and is saved in the scene file. A global group is stored in `res://settings.json` and is available in every scene.
- Check a group to put the selected node in it. Component scripts call `isInGroup`, `isInLocalGroup`, and `isInGlobalGroup` to test that membership. `nodesInGroup` returns the objects in a group. Those names are already in scope in a component script.
- Built-in signals are ready (play starts), tree_entered (a node is added), tree_exiting (a node is deleted), renamed, and visibility_changed. Scene load does not emit them, because the tree is rebuilt.
- Add a custom signal and connect it to a method on a component. The connection is saved in the scene. eventemitter3 delivers every signal. Scripts call `emitSignal`, `connectSignal`, `disconnectSignal`, and `isSignalConnected`.

### History

- Undo and redo for inspector edits, transforms, create, delete, and reparent. Ctrl+Z undoes. Ctrl+Shift+Z and Ctrl+Y redo. Scene → Undo and Scene → Redo, and the back and forward buttons on the Scene dock, do the same.
- The History panel lists each step. Pick one to jump back or forward. A gizmo drag, a number scrub, or a color drag is a single step.
- Duplicate, instancing, Make Local, and adding, moving, or removing a component are steps too. Loading or opening a scene clears the list.

## Not yet

Build these in the order in [ROADMAP.md](ROADMAP.md). A half-wired Godot feature is worse than leaving it off. The human overview is [wiki/Roadmap.md](wiki/Roadmap.md).

### Nodes still missing

- Skeleton3D / bone Create Node tree (`ROADMAP` P8 shipped AnimationPlayer + bone visibility only).
- NavigationRegion / NavigationAgent Create Node kinds (`ROADMAP` P12 shipped runtime bake + `findPath` only).
- Labels and other 3D UI, only if a scene needs them (screen HUD Labels are HTML via P14).
- Full Control set, StyleBox resources, and theme editor UI beyond CSS-variable Themes.

### Resources and import

- Make Unique already exists for geometry and materials. Extend that pattern to every shared resource (`ROADMAP` P18).

### Inspector

- Keying non-transform properties for animation (transform keys shipped with `ROADMAP` P9).

## Conventions

- Editor UI lives in `src/editor/` as Vue single-file components, TypeScript, and plain CSS. Pinia is the store. The custom element mounts `EditorPage`. `Viewport.vue` mounts the canvas.
- Three.js objects stay in `EditorState`. The store keeps plain snapshots.
- Match Godot's names when the idea is the same (Energy, Look at, File system). Use the Three.js name when Godot has no equivalent (TSL, MeshStandardNodeMaterial).
