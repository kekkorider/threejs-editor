# Input

Gameplay reads named actions from `modules.input`, not raw key codes.
The module lives in `src/webgl/modules/Input.ts` and is already registered on the runtime.

## Actions

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| `moveForward` | W | Left stick up |
| `moveBack` | S | Left stick down |
| `moveLeft` | A | Left stick left |
| `moveRight` | D | Left stick right |
| `jump` | Space | Button 0 (A / Cross) |

Poll each frame:

- `actionDown(name)` — held this frame
- `actionPressed(name)` — became true this frame
- `actionReleased(name)` — became false this frame

`isPressed(code)` still reports a keyboard `event.code` such as `KeyW`.

## Pointer lock

Call `lockPointer()` from a user gesture. `pointerLocked` is true while the browser holds the lock. Escape unlocks.

Look motion accumulates on a private object, not the scene camera, so orbit still works. Read `consumeLookDelta()` once per frame for `{ x, y }` yaw and pitch deltas in radians. `modules.followCamera` consumes the yaw while a Camera node's Follow Target is active.

## Demo

In the running app, **Alt+click** the canvas to call `lockPointer()`.

## Limits

- There is no remapping UI yet. The action map is fixed in code.
- Gamepad sticks use a small deadzone. Only the first connected pad contributes.
- Pointer lock alone does not disable orbit. Enabling `modules.followCamera` turns orbit off until follow is disabled.

## See also

[[Play mode]]
[[Components]]
[[Architecture]]
[[Limits]]
[[Roadmap]]
