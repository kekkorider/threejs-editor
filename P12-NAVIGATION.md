# P12 — Recast navigation plan

This document is the implementation plan for roadmap phase **P12**.
Agents must tick checklist boxes here as soon as a step finishes so later sessions know what is already true.

**Roadmap source.** [ROADMAP.md](ROADMAP.md) section **P12 — Recast navigation**.

**Library (allow-list)**

- `recast-navigation` — package entry that re-exports `init` (and related APIs).
- `@recast-navigation/core` — `NavMesh`, `NavMeshQuery`, WASM runtime.
- `@recast-navigation/generators` — `generateSoloNavMesh` (and related bake helpers).

Confirm versions against the registry at install time (ecosystem is currently around `0.44.x`). Installed types win if they differ from sketches in this file.

**Not on the P12 allow-list**

- `@recast-navigation/three` — convenient Three mesh → positions helpers and debug drawers. Useful, but **not** named in `ROADMAP.md`. Prefer extracting positions/indices in-repo for P12. Revisit only if the human expands the allow-list.
- Crowd / crowd agents / TileCache obstacles / off-mesh links — later depth, not done-when.
- Auto-driving `CharacterController` along the path — explicitly out of scope (P31 and later AI own that).

**Branch**

- Work on `roadmap/p12-recast-nav` (create before any code). Do not implement on `main`.

**Done when (whole phase)**

- An on-floor query returns a `Vector3[]` path with waypoints.
- An off-floor (unreachable / not on navmesh) query fails cleanly: empty array `[]`, no throw.
- Path is drawn or logged so a human can verify it.

**Out of scope for P12**

- Create Node kinds (`NavigationRegion`, `NavigationAgent`, …) and inspector bake UI.
- Saving a baked `.navmesh` asset under `res://`.
- Crowd simulation, dynamic obstacles, off-mesh links.
- Wiring path following into `CharacterController` or Koota systems.
- Editor dock / Godot NavigationServer parity beyond a thin runtime module.
- P13+ phases.

---

## What this feature is

### Recast / Detour in one paragraph

**Recast** voxelizes input triangle geometry and builds a walkable **navigation mesh** (navmesh): polygons that cover floors and slopes an agent of a given radius/height can stand on. **Detour** queries that mesh: closest point, raycast on mesh, and **pathfinding** between two points. The JS port (`recast-navigation-js`) ships Recast + Detour as WASM plus thin TypeScript wrappers.

### What peers ship

| Peer | Rough equivalent | What authors do |
| --- | --- | --- |
| Unity | NavMesh / NavMeshAgent | Mark walkable geometry, bake, agents request paths |
| Unreal | Recast NavMesh + AI MoveTo | Place NavMeshBoundsVolume, bake, AI Controllers follow |
| Godot 4 | `NavigationRegion3D` + `NavigationMesh` + `NavigationAgent3D` | Assign meshes to a region, bake, agents query the server |

This engine has none of that today (`wiki/Limits.md` still lists navmesh under missing). P12 adds the **runtime spine**: bake once from geometry, expose `findPath`, prove it visually. Editor/Godot node parity stays later unless a later phase names it.

### How this engine benefits

1. **Peer gap closed.** Gap map row “Navigation → NavMesh, Recast → Missing → P12”. Without it, levels cannot express walkable space for AI.
2. **Foundation for P31 (AI helpers).** Roadmap P31 explicitly wires a demo NPC to `findPath` when P12 is present. Shipping P12 without follower code still unblocks that phase.
3. **Gameplay authoring later.** Once bake + query exist, future work can add regions, agents, and saved bake data without reinventing Detour.
4. **Keeps physics separate.** crashcat/`CharacterController` remains collision and player locomotion. Navmesh answers “where can I walk?” not “did I hit a wall this frame?”. Same split Unity/Unreal/Godot use.

### Mental model in this repo

```
Floor / walkable Mesh geometry
        │
        ▼
NavigationModule.bake(...)   →  Recast generateSoloNavMesh
        │
        ▼
NavMesh + NavMeshQuery        →  findPath(from, to) → Vector3[]
        │
        ▼
Debug draw / console log      (P12)
        │
        ▼
(later) NPC / P31 follow path with CharacterController or ECS
```

Do **not** fold navigation into `PhysicsModule` or `EcsModule`. It is its own `ContextModule`, same pattern as `AudioModule` / `EcsModule`.

---

## How peers map → this codebase

| Peer concept | P12 deliverable |
| --- | --- |
| NavMesh bake | `NavigationModule.bakeFromMeshes` / bake from a named floor mesh |
| Navigation query / agent path | `findPath(from: Vector3, to: Vector3): Vector3[]` |
| NavigationServer (Godot) | Module owns WASM init + one query object; not a full server API |
| Agent follow | **Deferred** (P31); P12 only returns waypoints |
| Region / agent nodes | **Deferred**; half-wired Create Node stays off (`translate-godot`) |

Godot naming note for later (not P12): visible editor kinds drop the `3D` suffix (`NavigationRegion`, `NavigationAgent`). P12 runtime class is `NavigationModule` / register key `navigation` — library-agnostic name, matches the gap map.

---

## API sketch (confirm against installed package)

Installed package signatures win.

```ts
import { init, NavMesh, NavMeshQuery } from '@recast-navigation/core'
// or: import { init, NavMeshQuery } from 'recast-navigation'
import { generateSoloNavMesh } from '@recast-navigation/generators'
import { Vector3, type Mesh } from 'three/webgpu'

export class NavigationModule extends ContextModule {
  /** Resolves after first successful `await init()`. */
  ready!: Promise<void>
  private _ready = false
  private navMesh: NavMesh | null = null
  private query: NavMeshQuery | null = null

  onAwake(): void {
    this.ready = this.bootstrap()
  }

  private async bootstrap(): Promise<void> {
    await init()
    this._ready = true
  }

  get isReady(): boolean {
    return this._ready
  }

  /**
   * Bake a solo navmesh from walkable meshes (typically a floor plane).
   * Replaces any previous bake.
   */
  bakeFromMeshes(meshes: Mesh[], config?: Partial<SoloNavMeshConfig>): boolean

  /**
   * Straight corridor path. Empty array if not ready, not baked, or unreachable.
   * Never throws for ordinary miss cases.
   */
  findPath(from: Vector3, to: Vector3): Vector3[]

  /** Optional: Line / helper object for the last path. */
  drawPath(path: Vector3[]): void

  onDestroy(): void {
    // dispose navMesh / query / debug helpers per package dispose APIs
  }
}
```

**Library call shape (current docs):**

```ts
await init()

const { success, navMesh } = generateSoloNavMesh(positions, indices, {
  cs: 0.2,
  ch: 0.2,
  walkableRadius: /* cell units; confirm against docs */,
  // ...other SoloNavMeshGeneratorConfig fields as needed
})

const query = new NavMeshQuery(navMesh)
const { success, path } = query.computePath(
  { x: from.x, y: from.y, z: from.z },
  { x: to.x, y: to.y, z: to.z },
)
```

Wrap `computePath` as module `findPath`. Roadmap name is `findPath`; keep that public name even if Detour’s method is `computePath`.

**Fail cleanly**

- Not initialized → `[]`.
- No bake → `[]`.
- `success === false` or missing path → `[]`.
- Start/end far from mesh: optionally `findClosestPoint` first with modest half-extents; if closest fails → `[]`. Do not throw.

**Vite**

Docs recommend excluding the package from optimizeDeps:

```ts
// vite.config.ts
optimizeDeps: { exclude: ['recast-navigation'] }
```

Apply the same idea to `@recast-navigation/core` / `generators` / wasm if Vite prebundles them and breaks WASM load. Verify in Milestone 1.

**Geometry extraction (in-repo)**

For each `Mesh`:

1. Read `geometry` attributes (`position`, `index`).
2. Apply `mesh.matrixWorld` so bake matches world space.
3. Flatten into `positions: number[]` and `indices: number[]` (OpenGL / CCW winding as Recast expects).
4. Merge multiple meshes into one position/index pair before `generateSoloNavMesh`.

Put helpers in `src/webgl/modules/Navigation.ts` or a tiny sibling `src/webgl/navigation/geometry.ts` only if the module file grows too large. Prefer one file until size forces a split.

---

## Current codebase hooks

| Piece | Path / note |
| --- | --- |
| Module registration | `starter.addModules` in `src/webgl/index.ts` |
| Module types | `ThreeStartRegister.modules` in `src/types.d.ts` |
| Module template | Prefer `Audio.ts` / `Ecs.ts` (non-physics `ContextModule`) |
| Boot demo scene | `bootOnce` in `src/webgl/index.ts` — currently Cube + EcsCube; **no Floor** |
| Editor floor lookup | `EditorState` looks up `world.getObjectByName('Floor')` for `groundY` — runtime boot should add an explicit Floor mesh for bake demos |
| Character controller | `src/webgl/behaviors/physics/CharacterController.ts` — **do not** auto-drive in P12 |
| Conventions | `.cursor/skills/threejs-game-conventions/SKILL.md` already names Recast packages for navmesh |
| Wiki | New `wiki/Navigation.md`; link from `_Sidebar.md` + `Home.md`; drop Limits claim |
| Downstream | `ROADMAP.md` P31 steps call `findPath` when present |

**Dependency on earlier phases.** P12 needs three-start modules registration (F0) only. It does not require P11 ECS or P7 character for the done-when. Character and ECS stay untouched.

---

## Implementation approach in this codebase

1. **New `NavigationModule`** at `src/webgl/modules/Navigation.ts`.
2. **Register** as `navigation: new NavigationModule()` in `src/webgl/index.ts` and `navigation: NavigationModule` in `src/types.d.ts`.
3. **`await init()` once** in module bootstrap; expose `ready` / `isReady`.
4. **Demo floor** in `bootOnce`: a large horizontal plane named `Floor` (or bake the plane without requiring editor scene load). Keep it simple: static mesh, Y = 0, size large enough for a visible path (e.g. 20×20).
5. **Bake** after `ready` from that floor mesh (and optionally ignore non-walkable cubes so the navmesh stays flat).
6. **`findPath`** between two on-floor points (e.g. (−4, 0, −4) → (4, 0, 4)); convert Detour points to `THREE.Vector3`.
7. **Debug**: `THREE.Line` / `Line2` through waypoints, or `console.log` of coordinates. Prefer a visible line parented under the scene so play mode proves the done-when without opening the console.
8. **Off-floor check**: call `findPath` with a point high above the floor or outside the mesh; expect `[]`.
9. **Docs**: wiki [[Navigation]], tick P12 in `ROADMAP.md`, update `wiki/Limits.md`, note runtime nav under Simulation (or a short Navigation bullet) in `GODOT.md` without claiming full Godot NavigationRegion nodes.

---

## Main steps (foundations → finish)

Ordered from foundations. Each milestone has an exit check. Prefer **one milestone per coding session** unless the human asks to combine.

### Milestone 0 — Plan locked (this file)

**Status.** Done.

**Work**

- [x] Investigate Recast role, peer mapping, engine benefit
- [x] Map to `NavigationModule` + registration + bake/`findPath`/debug
- [x] Record agent orchestration recommendation
- [x] Human acknowledges plan (or amends package / Floor / debug choices)

**Exit check.** Plan file in project root; no code required.

---

### Milestone 1 — Dependencies and Vite

**Status.** Done.

**Goal.** Packages install; WASM `init()` runs in the Vite app without a broken prebundle.

**Files**

- `package.json` / lockfile
- `vite.config.ts` (`optimizeDeps.exclude` as needed)
- `scripts/smokeRecast.mjs` (M1 smoke; kept out of boot)

**Installed.** `recast-navigation@0.44.0`, `@recast-navigation/core@0.44.0`, `@recast-navigation/generators@0.44.0`. `init` imports from `recast-navigation` (re-exports core).

**Work**

- [x] `pnpm add recast-navigation @recast-navigation/core @recast-navigation/generators` (or the minimal set the meta-package already pulls — avoid duplicate versions)
- [x] Confirm import paths from installed types (`init` from `recast-navigation` vs `@recast-navigation/core`)
- [x] Add Vite exclude / assets config so WASM loads
- [x] Tiny throwaway smoke (temporary script or boot log): `await init()` then remove smoke if it clutters boot

**Exit check.** Dev server starts; `await init()` resolves once with no console WASM errors. (`node scripts/smokeRecast.mjs` → `init ok`; Vite `optimizeDeps.exclude` includes Recast packages.)

---

### Milestone 2 — Module skeleton and registration

**Status.** Done.

**Goal.** `modules.navigation` exists, types compile, lifecycle hooks are wired.

**Files**

- `src/webgl/modules/Navigation.ts` (new)
- `src/webgl/index.ts`
- `src/types.d.ts`

**Work**

- [x] Create `NavigationModule extends ContextModule`
- [x] `onAwake` starts `ready = bootstrap()` with `await init()`
- [x] Register in `addModules` and `ThreeStartRegister`
- [x] Stub `bakeFromMeshes`, `findPath` returning `[]`, empty `onDestroy`
- [x] Do not touch Physics / Ecs / CharacterController

**Exit check.** `tsc --noEmit` clean; `modules.navigation` typed; `await modules.navigation.ready` works from boot.

---

### Milestone 3 — Geometry extract + bake from floor

**Status.** Done.

**Goal.** Solo navmesh builds from a floor mesh in the boot scene.

**Files**

- `src/webgl/modules/Navigation.ts`
- `src/webgl/index.ts` (add Floor mesh; call bake after ready)

**Defaults.** `cs`/`ch` 0.2; `walkableRadius` 2 vx; `walkableHeight` 10 vx; `walkableClimb` 2 vx.

**Work**

- [x] Add world-space Floor plane mesh to boot scene
- [x] Implement positions/indices extraction (+ multi-mesh merge if needed)
- [x] Call `generateSoloNavMesh` with conservative defaults (`cs`/`ch`/walkable radius tuned for a 1-unit character scale)
- [x] Store `NavMesh` + create `NavMeshQuery`
- [x] Log bake success/failure once

**Exit check.** Bake reports success. Optional: dump polygon count or sample a random point on the mesh via query helpers if available. (Node smoke: Three `PlaneGeometry` + rotateX bake `success true`.)

---

### Milestone 4 — `findPath` + debug draw + fail-clean

**Status.** Done.

**Goal.** Satisfy the phase done-when.

**Files**

- `src/webgl/modules/Navigation.ts`
- `src/webgl/index.ts` (demo query + draw)

**Work**

- [x] Implement `findPath(from, to): Vector3[]` around `computePath` (+ closest-point if needed)
- [x] On-floor demo: non-empty waypoint list
- [x] Off-floor / unreachable demo: `[]`, no throw
- [x] Draw path (preferred) or log waypoints
- [x] Dispose debug geometry in `destroyDebug` via `disposeResources` / `ctx.dispose` (kept across remount; not dead `onDestroy`)

**Exit check.** Human or agent can see an on-floor path in the viewport (or logged waypoints). Off-floor returns `[]`. (Node smoke: on-floor 2 waypoints; off-floor closest fails → `[]`.)

---

### Milestone 5 — Docs close-out

**Status.** Not started.

**Goal.** Roadmap, wiki, GODOT, Limits match shipped behaviour.

**Files**

- `ROADMAP.md` (check P12)
- `wiki/Navigation.md` (new)
- `wiki/_Sidebar.md`, `wiki/Home.md` (links)
- `wiki/Limits.md` (remove “Navmesh (P12)” from missing list)
- `GODOT.md` (runtime note only — no fake Create Node claims)
- This file (mark milestones complete)

**Work**

- [ ] Mark **P12** checkbox in `ROADMAP.md`
- [ ] Write human-readable [[Navigation]] wiki page (what user/dev can do, where it lives, Limits note)
- [ ] Link wiki from sidebar / home
- [ ] Update Limits
- [ ] GODOT: short “Already in place” note for runtime navmesh bake/query; keep region/agent nodes under Not yet if not built
- [ ] STE100 session report when coding session ends

**Exit check.** Done-when true; wiki does not claim navmesh is missing; no claim of full Godot NavigationRegion UI unless it exists.

---

## Recommended defaults (bake)

Tune after first bake if paths are empty or jaggy. Starting point for a meter-scale scene:

| Param | Suggested start | Why |
| --- | --- | --- |
| `cs` / `ch` | `0.2` | Cell size/height; fine enough for a 20×20 floor |
| Walkable radius | Match ~`CharacterController` radius (`0.3`) in Recast’s expected units | Agent clearance |
| Walkable height | ~`2 * halfHeight + something` (~1.0–2.0 m) | Capsule fit |
| Walkable climb / slope | Library defaults first | Avoid over-tuning in P12 |

Document final values in the wiki Limits note if they are non-default.

---

## Orchestration: one agent vs many

### Recommendation: **one agent, sequential milestones**

P12 is a thin vertical slice: one dependency family, one module file, registration, a floor mesh, a path draw, wiki. Parallel agents collide on `index.ts`, `types.d.ts`, `package.json`, and Vite config for little gain.

| Approach | When |
| --- | --- |
| **Single agent, sequential milestones** | Default. Preferred. |
| Two agents | Only if the human wants parallel docs vs runtime **after** Milestone 4 API is stable |
| Many agents | Not warranted for roadmap done-when |

### How to run sessions

1. **Read first:** `ROADMAP.md` P12, this file’s next unchecked milestone, installed Recast types, `Ecs.ts` / `Audio.ts` as module templates.
2. **Branch:** `roadmap/p12-recast-nav` before code (Milestone 1+).
3. **One milestone per coding session** (1 alone; 2+3 may combine if still small; 4 alone for done-when proof; 5 docs).
4. After each exit check: update checklists in **this file**. Commit only if the human asks.
5. **Do not** start P13 in the same session.
6. **Do not** merge into `main` until the human approves.

### If the human insists on parallel agents

Split only with **non-overlapping** ownership after Milestone 2 skeleton exists:

| Agent | Owns | Must not touch |
| --- | --- | --- |
| A — runtime | `Navigation.ts`, geometry helper if any, boot Floor + demo path in `index.ts` | Wiki, GODOT, unrelated modules |
| B — docs | `wiki/Navigation.md`, `_Sidebar`, `Home`, `Limits`, `GODOT.md`, `ROADMAP` checkbox | Runtime TS until A’s API is merged |
| C — (optional) Vite/WASM only | `vite.config.ts`, package install | Everything else |

Never give two agents the same file. Prefer A then B sequentially over true parallel unless wall-clock matters.

### Agent prompt seed (single agent)

```
Implement the next unchecked milestone in P12-NAVIGATION.md only.
Branch roadmap/p12-recast-nav. Do not implement on main.
Follow ROADMAP.md P12 and threejs-game-conventions.
Confirm Recast APIs against installed package types.
Do not auto-drive CharacterController. Do not start P13.
Tick the milestone checklist when the exit check passes.
```

---

## Risk notes

| Risk | Mitigation |
| --- | --- |
| Vite + WASM prebundle breaks `init` | `optimizeDeps.exclude`; verify early in Milestone 1 |
| Empty paths because points are off-mesh | Snap with `findClosestPoint`; raise half-extents slightly; keep Floor large and Y-aligned |
| Winding / transform wrong → empty navmesh | Apply `matrixWorld`; verify index winding; start with one PlaneGeometry |
| Temptation to add `@recast-navigation/three` | Stay on roadmap allow-list unless human expands it |
| Temptation to drive the character | Roadmap forbids; leave for P31 |
| Godot Create Node half-wire | Leave editor nodes out; wiki/GODOT state runtime-only honestly |

---

## Close-out checklist (phase)

- [ ] On-floor `findPath` returns waypoints
- [ ] Off-floor returns `[]` without throw
- [ ] Path drawn or logged
- [ ] `ROADMAP.md` P12 checked
- [ ] Wiki [[Navigation]] written and linked
- [ ] `wiki/Limits.md` updated
- [ ] `GODOT.md` updated without overclaiming editor nodes
- [ ] This file milestones marked done
- [ ] Feature branch merged to `main` only after human approval
