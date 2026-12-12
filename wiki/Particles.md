# Particles

GPUParticles and Trail are Effects nodes for VFX.
They run on WebGPU with Three.js TSL.
There is no CPU particle fallback.

## GPUParticles

Create Node → Effects → GPUParticles.

The node is the emitter.
Its world position is the burst origin.
**Emitting** turns auto bursts on in the edit viewport and in Play.
The inspector also sets Capacity (default 512), Lifetime, Burst Count, Emit Interval, Speed, Size, Color, and Gravity.

Simulation runs in a TSL compute shader.
Dead slots are reused on the next emit.
When every slot is alive, new emits drop.
One draw mesh serves the whole pool for the life of the node.

### Edit preview cost

When Emitting is off and no particles are alive, the system sleeps.
In the editor, updates throttle to about 20 FPS.
Off-camera emitters skip work with a simple frustum test.

## Trail

Create Node → Effects → Trail.

Trail is an object-follow ribbon.
It is not a Godot per-particle trail.
Set **Target** with the NodePath picker to the mover you want to follow.
Leave Target empty to follow the Trail node itself.
Width, Max Points, Min Distance, Color, and Enabled live in the inspector.

## Boot demo

`src/webgl/index.ts` adds a TrailMover sphere, a Trail on that mover, and GPUParticles that auto-burst on a timer.
That proves the roadmap done-when checks: the burst dies and reuses the same mesh, and the trail follows the mover.

## Limits

- Attractors, collision, sub-emitters, and Godot particle trails are not in this phase.
- Capacity changes recreate the GPU buffers and restart the system.
- WebGPU compute must work. If it fails, the node stays inert and logs a warning.

## See also

[[Nodes]]
[[Play mode]]
[[Limits]]
[[Architecture]]
