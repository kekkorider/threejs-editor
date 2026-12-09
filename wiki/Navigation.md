# Navigation

The runtime can bake a **navmesh** from walkable meshes and ask for a path between two points.
That work lives in `NavigationModule` (`modules.navigation` in `src/webgl/modules/Navigation.ts`).
It uses Recast / Detour through `recast-navigation` (WASM), not the crashcat physics world.

There is no Create Node for a navigation region or agent yet.
You call the module from boot or gameplay code.
See [GODOT.md](../GODOT.md) for how this maps to Godot’s navigation ideas.

## What you can do

1. Wait until Recast is ready: `await modules.navigation.ready`, then check `isReady`.
2. Bake from one or more `Mesh` objects: `bakeFromMeshes(meshes)`.
3. Query a path: `findPath(from, to)` returns a `Vector3[]` of waypoints, or `[]` when the query fails.
4. Optionally draw the last path: `drawPath(path)` adds a yellow debug line in the scene.

The boot scene adds a 20×20 **Floor** plane at `y = 0`, bakes it, draws an on-floor path, and logs an off-floor miss.

## Where it lives

| Piece | Location |
| --- | --- |
| Module | `src/webgl/modules/Navigation.ts` |
| Registration | `starter.addModules` in `src/webgl/index.ts` and `src/types.d.ts` |
| Boot demo | Floor mesh + bake + `findPath` / `drawPath` in `bootOnce` |

Access the module as `modules.navigation` after three-start has started.

## How paths behave

- Start and end are snapped to the navmesh with Recast’s closest-point query.
- On-floor points that connect on the mesh return waypoints (often a short straight corridor).
- Points far off the mesh return `[]` without throwing.
- Paths are **not** followed automatically. `CharacterController` is unchanged. Later AI work (roadmap P31) can walk the waypoints.

## Bake defaults

Cell size and height are `0.2` world units.
Walkable radius is `2` voxels (~0.4 m), height `10` voxels (~2 m), climb `2` voxels.
Tune those through the optional config on `bakeFromMeshes` when your character scale differs.

## Limits

- No `NavigationRegion` / `NavigationAgent` Create Node kinds and no inspector bake UI.
- No saved `.navmesh` asset under `res://`.
- No crowd agents, dynamic obstacles, or off-mesh links.
- Full teardown of the bake and debug line runs through `disposeResources` (also hooked into `ctx.dispose`). Canvas remount keeps the bake and path line.
- Physics collision and the navmesh are separate systems. Baking a floor does not create a crashcat body.

## See also

[[Architecture]]
[[Input]]
[[Play mode]]
[[Limits]]
[[Roadmap]]
