# P11 — Koota ECS milestones

This document is the implementation plan for roadmap phase **P11**.
Agents must tick checklist boxes here as soon as a step finishes so later sessions know what is already true.

**Library**

- Add `koota` (npm; confirm version against the registry at install time — currently `0.6.x`).
- Rejected alternative: `bitECS` (see `ROADMAP.md` “Rejected for this roadmap”).

**Branch**

- Work on `roadmap/p11-koota` (already created). Do not implement on `main`.

**Naming rule (hard)**

- Do **not** put this feature in `SimulationModule` / `modules/Simulation.ts` / `modules.simulation`.
- “Simulation” in this editor already means physics play/pause (`Pause Simulation`, `PhysicsModule.simulating`). That word stays with crashcat physics.
- Koota ECS gets its **own** dedicated `ContextModule`, register key, and folder. Physics never imports it.

**Done when (whole phase)**

- A demo mesh moves because Koota traits + systems write its `Object3D` transform.
- Removing the dedicated ECS module from registration leaves physics and input working.

**Out of scope for P11**

- Moving `CharacterController`, `Body*`, Input, FollowCamera, or Audio into Koota.
- Editor Create Node kinds for ECS entities.
- Fixed timestep / interpolation (P21).
- Mass spawning, jobs, Burst-style multithreading, networking replication.
- Replacing three-start behaviours with ECS for all gameplay.
- Any rename of `PhysicsModule` or the editor “Pause Simulation” label.

---

## Module name — pick one before Milestone 2

Human must choose. Paths below use **Option A** as the working default until that choice is recorded here.

| Option | Class | Register key | Module file | Traits folder | Why |
| --- | --- | --- | --- | --- | --- |
| **A (working default)** | `EcsModule` | `ecs` | `src/webgl/modules/Ecs.ts` | `src/webgl/ecs/` | Matches gap map “ECS”. Library-agnostic if APIs stay Koota. Short `modules.ecs`. |
| **B** | `KootaModule` | `koota` | `src/webgl/modules/Koota.ts` | `src/webgl/koota/` | Honest about the package. Same pattern as naming a module after its stack. |
| **C** | `EntitiesModule` | `entities` | `src/webgl/modules/Entities.ts` | `src/webgl/entities/` | Unreal Mass / Unity Entities flavor. Clear “entity world” vs physics world. |

**Chosen name.** **A — `EcsModule`** (`modules.ecs`, `src/webgl/modules/Ecs.ts`, `src/webgl/ecs/`).

Amend `ROADMAP.md` P11 **Files** (it still lists `Simulation.ts`) in Milestone 2 when coding starts.

Rejected name: `SimulationModule` — physics-colliding.

---

## How it should work in general

### What ECS is

Entity–Component–System splits three concerns:

| Piece | Role |
| --- | --- |
| **Entity** | Opaque id. No logic. |
| **Component / trait** | Pure data (position, health, tags). |
| **System** | Stateless (or world-scoped) function that queries matching entities and mutates their data each tick. |

The scene graph (`Object3D` tree) stays the render and editor authoring surface.
ECS state lives in a **separate Koota world** (not the crashcat physics world) and syncs into meshes when needed.

### How peer engines do it

#### Unity (DOTS / Entities)

- Optional data-oriented stack beside GameObjects.
- **Components** = structs in archetype chunks (SoA).
- **Systems** = scheduled jobs; Burst for hot paths.
- GameObjects remain authoring; conversion or hybrid sync feeds entities.
- Lesson for us: ECS is **opt-in beside** the existing object model, not a full rewrite of the editor tree.

#### Unreal (Mass Entity)

- **Fragments** = data; **Tags** = empty markers; **Processors** = systems; **EntityQuery** batches by archetype.
- **Traits** (authoring) bundle fragments at spawn time (name collision with Koota’s runtime `trait()` — different layer).
- Composition changes go through a command buffer so processors do not invalidate in-flight queries.
- Lesson for us: keep spawn/query APIs small; defer structural changes if we ever batch hard. P11 does not need a command buffer.

#### Godot

- Engine is **not** ECS-first. Nodes own data + logic (OOP scene tree).
- Godot’s blog: composition happens at the node level; Servers isolate subsystems.
- Third-party Godot ECS packs (e.g. GECS) still bridge entities back to Nodes for the editor.
- Lesson for us: this editor already mirrors Godot’s node + behaviour model (`Object3DBehaviour`). Koota is an **extra ECS lane**, same spirit as Unity hybrid / Mass beside Actors — not a replacement for Create Node or components, and not folded into physics.

### Shared peer pattern → this repo

```
Author / editor graph (nodes, behaviours)     Koota world (traits)
                \                               /
                 \                             /
                  sync systems write Object3D
                 /
          three-start render loop

PhysicsModule (crashcat) stays on its own path — no shared module name.
```

| Peer concept | P11 deliverable (Option A names) |
| --- | --- |
| World / Entity Manager | `createWorld()` owned by `EcsModule` |
| Component / Fragment | Koota `trait(...)` under `src/webgl/ecs/` |
| Processor / System | Plain functions run from `EcsModule.onUpdate` |
| Hybrid sync | Trait → `Object3D.position` / rotation (demo mesh) |
| Physics simulation | **Unchanged** — `PhysicsModule` only |
| GameObject / Node behaviours | Stay on three-start; **not** migrated this phase |

### Koota API shape (confirm against installed package)

Installed types win if they differ from this sketch.

```ts
import { createWorld, trait } from 'koota'

const Position = trait({ x: 0, y: 0, z: 0 })
const SpinSpeed = trait({ radiansPerSecond: 1 })

const world = createWorld()
world.spawn(Position({ x: 0, y: 1, z: 0 }), SpinSpeed({ radiansPerSecond: 0.8 }))

world.query(Position, SpinSpeed).updateEach(([pos, spin]) => {
  // mutate trait stores; a later sync system copies into Object3D
})
```

Traits can also hold object factories (`trait(() => new THREE.Object3D())`) when a ref to a mesh is required.
Prefer a dedicated `MeshRef` / `ObjectRef` trait for the demo sync rather than stuffing Three.js into every trait.

---

## How to implement it in this codebase

### Placement rules

Follow [threejs-game-conventions](.cursor/skills/threejs-game-conventions/SKILL.md):

- three-start owns modules, behaviours, and the render loop.
- The dedicated ECS module owns the Koota world, traits, and systems; syncs into `Object3D`.
- Modules extend `ContextModule` (`onAwake`, `onUpdate`, `onDestroy`).
- Register twice: `starter.addModules` in `src/webgl/index.ts` and `ThreeStartRegister.modules` in `src/types.d.ts`.
- `PhysicsModule` remains the only owner of crashcat `createWorld` / `updateWorld`. No ECS code lands in `Physics.ts`.

### Target layout (Option A — swap if B/C chosen)

| Path | Role |
| --- | --- |
| `src/webgl/modules/Ecs.ts` | `EcsModule`: owns Koota `world`, runs system list each `onUpdate` |
| `src/webgl/ecs/traits.ts` | Demo traits (`Position`, `SpinSpeed`, optional `ObjectRef`) |
| `src/webgl/ecs/systems.ts` | `spinSystem`, `syncObject3DSystem` (names can match code) |
| `src/webgl/ecs/index.ts` | Re-exports for clean imports |
| `src/webgl/index.ts` | Register module; spawn demo entity + mesh |
| `src/types.d.ts` | `ecs: EcsModule` |
| `package.json` / lockfile | `koota` dependency |

Optional later (still P11 if needed for clarity, not required for done-when): `src/webgl/ecs/demo.ts` that builds the demo mesh + spawn so `index.ts` stays thin.

### Module behaviour

1. **`onAwake`**
   - `this.world = createWorld()` from **koota** (not crashcat).
   - Register the ordered system list (array of `(world, delta) => void`).
   - Do not step physics here. Do not call into `modules.physics`.
2. **`onUpdate`**
   - `const dt = this.ctx.getDeltaTime()`.
   - Run each system in order: mutate traits, then sync to `Object3D`.
   - Respect pause if timescale is already 0 via three-start (no new pause flag required in P11; P15 owns flow).
3. **`onDestroy`**
   - Clear system list references; drop demo entity handles if any.
   - Do not destroy meshes that the scene still owns unless the module created them and owns them.
4. **Public surface (minimal)**
   - `world` (readonly access for demos / later phases).
   - Optional `addSystem` / `removeSystem` only if the demo needs it; otherwise a fixed array is enough for P11.

### Demo (roadmap step 3)

1. Create one `THREE.Mesh` (or a clearly named sibling of the starter cube, e.g. `EcsCube`).
2. Spawn one entity with `Position` + `SpinSpeed` (+ `ObjectRef` pointing at that mesh).
3. Systems:
   - **Spin / integrate:** update trait angles or yaw from `SpinSpeed` and `delta`.
   - **Sync:** write trait position/rotation onto `object.position` / `object.rotation`.
4. Visual proof: mesh moves or spins in play (or always-on boot demo, matching how Input/Audio demos hook today). Prefer gating behind play only if other non-physics modules already do; otherwise boot-time motion is acceptable if documented in wiki Limits.

### Isolation (done-when second half)

- Physics stays in `PhysicsModule` + `Body*` behaviours.
- Input stays in `InputModule`.
- Deleting `ecs` from `addModules` and `types.d.ts` must compile and leave those paths untouched.
- Do **not** import `EcsModule` from physics/input files.
- Do **not** add ECS hooks inside `PhysicsModule`.

### Wiki / GODOT close-out

- [[Architecture]]: note dedicated ECS module (`EcsModule` or chosen name) + `src/webgl/ecs/` beside three-start; separate from physics.
- [[Components]]: clarify behaviours remain three-start; Koota traits are a separate ECS path (not Create Component, not physics bodies).
- [[Limits]]: remove or soften “Koota simulation (P11)” missing line when done.
- `GODOT.md`: under **Simulation** keep physics bullets as they are. Add a short sibling note that optional **ECS** (Koota) can drive trait-backed motion in its own module; bodies stay crashcat. Godot itself is not ECS — say the bridge is Unity/Mass-style hybrid, not a Godot node type.

### API confirmation step (mandatory before coding systems)

```sh
pnpm add koota
```

Then open `node_modules/koota` types/README and confirm:

- [x] `createWorld` export
- [x] `trait` export
- [x] `world.spawn(...)`
- [x] `world.query(...).updateEach(...)`
- [x] Whether `createQuery` caching is needed (optional optimization; skip unless profiling says otherwise)

**Installed note (Milestone 1).** `koota@0.6.6`. Smoke test: `createWorld` + `trait` + `spawn` + `query().updateEach` + `createQuery` all work. Skip `createQuery` caching in P11 unless a hot path needs it.

---

## Work split (milestones)

Agents must flip each `- [ ]` to `- [x]` in this file when the step is done.
Do not mark the phase done in `ROADMAP.md` until Milestone 5 exit check passes.

### Milestone 0 — Plan + branch (docs only)

**Status.** In progress (this file + branch).

**Goal.** Branch exists; plan is the checklist source of truth; module name is decided.

- [x] Create and switch to `roadmap/p11-koota`
- [x] Write `P11-KOOTA.md` with peer survey, codebase map, milestones, orchestration
- [x] Reject `SimulationModule` as the ECS host; require a dedicated module name
- [x] Human picks module name: **A `EcsModule`**
- [x] Record choice under “Chosen name” above (Option A — no path retarget)
- [x] Human acknowledges plan (or says start coding) before Milestone 1 lands code

**Exit check.** Branch checked out; this file at repo root; **Chosen name** filled in.

---

### Milestone 1 — Install and confirm Koota API

**Status.** Done.

**Goal.** Dependency present; API notes match installed package.

**Files**

- `package.json`, lockfile

**Work**

- [x] `pnpm add koota` → `koota@0.6.6`
- [x] Read installed API; note under “API confirmation” above (no drift vs plan sketch)
- [x] No other new packages

**Exit check.** `import { createWorld, trait } from 'koota'` typechecks in a scratch import or the next milestone’s module. Passed via Node ESM smoke test (`spawn` / `updateEach` / `createQuery`).

---

### Milestone 2 — Dedicated ECS module shell + registration

**Status.** Done.

**Goal.** Chosen module owns an empty Koota world and runs an empty system list each frame. Physics untouched.

**Files (Option A — retarget if B/C)**

- `src/webgl/modules/Ecs.ts` (new)
- `src/webgl/index.ts`
- `src/types.d.ts`

**Work**

- [x] Confirm “Chosen name” is set (block if still pending)
- [x] `EcsModule extends ContextModule` (or B/C class name)
- [x] `onAwake`: koota `createWorld()`, store on `this.world`
- [x] `onUpdate`: iterate registered systems with `ctx.getDeltaTime()`
- [x] `onDestroy`: clear systems / world handle safely
- [x] Register `ecs: new EcsModule()` in `starter.addModules` (or `koota` / `entities`)
- [x] Add matching key to `ThreeStartRegister.modules`
- [x] Amend `ROADMAP.md` P11 **Files** lines away from `Simulation.ts` to the chosen paths
- [x] Zero edits to `Physics.ts`

**Exit check.** App boots. `modules.ecs.world` (or chosen key) exists. Physics play/pause wording unchanged. `tsc --noEmit` clean.

---

### Milestone 3 — Traits, systems, demo mesh sync

**Status.** Done.

**Goal.** Demo mesh motion comes from traits.

**Files (Option A — retarget if B/C)**

- `src/webgl/ecs/traits.ts` (new)
- `src/webgl/ecs/systems.ts` (new)
- `src/webgl/ecs/index.ts` (new, optional but preferred)
- `src/webgl/modules/Ecs.ts`
- `src/webgl/index.ts` (spawn + mesh wiring)

**Work**

- [x] Define `Position` and `SpinSpeed` traits (and `ObjectRef` or equivalent if needed)
- [x] Implement integrate/spin system
- [x] Implement sync-to-`Object3D` system
- [x] Register those systems on the ECS module
- [x] Spawn one entity + one visible mesh; prove motion (`EcsCube` at x=2)
- [x] Do not touch `CharacterController`, `Body*`, or `PhysicsModule`

**Exit check.** Watching the viewport, the demo mesh moves/spins from ECS data. Removing only the sync would freeze the mesh while systems still mutate traits (optional sanity check). `tsc --noEmit` clean.

---

### Milestone 4 — Isolation proof

**Status.** Done.

**Goal.** Satisfy the second done-when clause.

**Work**

- [x] Temporarily remove `ecs` from `addModules` + types + demo spawn; `tsc --noEmit` clean
- [x] Confirm `Physics.ts`, `Input.ts`, and `CharacterController` import neither `ecs` nor `koota`
- [x] Restore registration (`git checkout` of `index.ts` + `types.d.ts`)
- [x] Document the removal recipe in close-out notes below (wiki [[Architecture]] gets the short form in Milestone 5)

**Exit check.** Physics/input compile and stay decoupled with ECS unregistered; with ECS restored, demo spawn + systems remain. Manual play-mode click-through still recommended for the human.

---

### Isolation / removal recipe (agents)

To drop ECS without breaking physics or input:

1. Remove `ecs: new EcsModule()` from `starter.addModules` in `src/webgl/index.ts`.
2. Remove the P11 `EcsCube` block and the `./ecs` + `./modules/Ecs` imports in that file.
3. Remove `ecs: EcsModule` (and its import) from `src/types.d.ts`.
4. Leave `PhysicsModule`, `InputModule`, and all `src/webgl/behaviors/physics/*` untouched.
5. Optional: delete `src/webgl/modules/Ecs.ts` and `src/webgl/ecs/` only if abandoning the feature; otherwise keep sources unregistered.

Do **not** import `modules.ecs` from physics or input code.

---

### Milestone 5 — Docs close-out

**Status.** Not started.

**Goal.** Roadmap, wiki, GODOT, Limits match shipped behaviour and naming.

**Work**

- [ ] Mark **P11** checkbox in `ROADMAP.md`
- [ ] Ensure `ROADMAP.md` P11 files/steps name the chosen module (not `SimulationModule`)
- [ ] Update [[Architecture]] (ECS module ≠ physics)
- [ ] Update [[Components]]
- [ ] Update [[Limits]] (drop “Koota missing” claim)
- [ ] Update `GODOT.md` (ECS sibling note under Simulation section; physics bullets untouched)
- [ ] Align [threejs-game-conventions](.cursor/skills/threejs-game-conventions/SKILL.md) wording if it still says “Koota… simulation” without the module name
- [ ] Mark all milestones in this file complete
- [ ] STE100 session report (phase id, result, files, wiki titles)

**Exit check.** Done-when both clauses true; wiki does not claim Koota is missing; no `SimulationModule` for ECS.

---

## Orchestration: one agent vs many

### Recommendation: **one agent, one milestone at a time**

P11 is a thin vertical slice (one dependency, one dedicated module, a small `ecs/` folder, registration, wiki). Parallel agents fight over the same files (`index.ts`, `types.d.ts`, lockfile) and produce merge noise for little speed gain.

| Approach | When |
| --- | --- |
| **Single agent, sequential milestones** | Default for P11. Preferred. |
| Multiple agents | Only if the human expands scope mid-phase (e.g. editor entity inspector). Not warranted for the roadmap done-when. |

### How to run sessions

1. **Read first:** `ROADMAP.md` P11, this file’s next unchecked milestone, **Chosen name**, installed `koota` types, `Audio.ts` as a non-physics module template (prefer over `Physics.ts` for structure).
2. **One milestone per coding session** (Milestone 1 alone is fine; 2+3 may combine if the agent stays under ~few hundred lines and one PR mindset).
3. **Before coding:** tick nothing prematurely. After each exit check: update checklists in **this file**, then commit only if the human asks.
4. **Do not** start P12 in the same session.
5. **Do not** merge `roadmap/p11-koota` into `main` until the human approves.

### If the human insists on parallel agents later

Only split **non-overlapping** ownership:

| Agent | Owns | Must not touch |
| --- | --- | --- |
| A — runtime | Chosen module file, `ecs/*` (or koota/entities), `package.json` | Editor Vue, wiki, `Physics.ts` |
| B — docs | wiki pages, `GODOT.md`, `Limits.md` | Runtime until A’s Milestone 3 exit check |

Still serialize registration (`index.ts` / `types.d.ts`) on agent A.
Agent B starts after Milestone 3 (or 4) so docs describe real APIs.
A third “demo only” agent is unnecessary; demo is tiny.

### Suggested session table

| Session | Milestones | Why |
| --- | --- | --- |
| 0 (this) | 0 | Plan + branch + name pick |
| 1 | 1 + 2 | Install + empty dedicated module registered |
| 2 | 3 + 4 | Demo motion + isolation proof |
| 3 | 5 | Wiki / roadmap / GODOT close-out |

One roadmap phase may span these sessions. Do not mark P11 done in `ROADMAP.md` before Milestone 5.

---

## File touch list (full phase, Option A)

| Path | Role |
| --- | --- |
| `package.json` + lockfile | `koota` |
| `src/webgl/modules/Ecs.ts` | Dedicated ECS module (not physics) |
| `src/webgl/ecs/*` | Traits + systems |
| `src/webgl/index.ts` | Register + demo spawn |
| `src/types.d.ts` | `modules.ecs` |
| `ROADMAP.md` | Checkbox + rename Files away from `Simulation.ts` |
| `wiki/Architecture.md` | Module map |
| `wiki/Components.md` | Behaviours vs traits |
| `wiki/Limits.md` | Remove missing claim |
| `GODOT.md` | ECS sibling note |
| `P11-KOOTA.md` | This checklist |

---

## Report shape (when implementation ends)

1. Phase id: P11.
2. Result: done or blocked.
3. Files changed (paths only).
4. Wiki pages updated (titles only).
5. Blocker phase id if blocked.
6. Chosen module name (A/B/C).
