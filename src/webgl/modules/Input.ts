import { Object3D } from 'three/webgpu'
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'
import { ContextModule } from 'three-start'

export type InputAction =
  | 'moveForward'
  | 'moveBack'
  | 'moveLeft'
  | 'moveRight'
  | 'jump'

const ACTIONS: readonly InputAction[] = [
  'moveForward',
  'moveBack',
  'moveLeft',
  'moveRight',
  'jump',
]

const KEY_ACTIONS: Readonly<Record<string, InputAction>> = {
  KeyW: 'moveForward',
  KeyS: 'moveBack',
  KeyA: 'moveLeft',
  KeyD: 'moveRight',
  Space: 'jump',
}

const STICK_DEADZONE = 0.15

export class InputModule extends ContextModule {
  private keys = new Set<string>()
  private down = new Set<InputAction>()
  private pressed = new Set<InputAction>()
  private released = new Set<InputAction>()
  private lookProxy = new Object3D()
  private pointerLock: PointerLockControls | null = null
  private lookDeltaX = 0
  private lookDeltaY = 0
  private lastLookYaw = 0
  private lastLookPitch = 0
  private onKeyDown = (event: KeyboardEvent) => {
    this.keys.add(event.code)
  }
  private onKeyUp = (event: KeyboardEvent) => {
    this.keys.delete(event.code)
  }

  onAwake() {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)

    // Private proxy so OrbitControls keeps the scene camera; FollowCamera places it when enabled.
    this.pointerLock = new PointerLockControls(this.lookProxy as never, this.ctx.renderer.domElement)
    this.lastLookYaw = this.lookProxy.rotation.y
    this.lastLookPitch = this.lookProxy.rotation.x
  }

  onUpdate() {
    const next = new Set<InputAction>()

    for (const [code, action] of Object.entries(KEY_ACTIONS)) {
      if (this.keys.has(code)) next.add(action)
    }

    this.pollGamepad(next)

    this.pressed.clear()
    this.released.clear()
    for (const action of ACTIONS) {
      const was = this.down.has(action)
      const is = next.has(action)
      if (is && !was) this.pressed.add(action)
      if (!is && was) this.released.add(action)
    }
    this.down = next

    this.lookDeltaX = this.lookProxy.rotation.y - this.lastLookYaw
    this.lookDeltaY = this.lookProxy.rotation.x - this.lastLookPitch
    this.lastLookYaw = this.lookProxy.rotation.y
    this.lastLookPitch = this.lookProxy.rotation.x
  }

  onDestroy() {
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    this.pointerLock?.disconnect()
    this.pointerLock = null
  }

  isPressed(code: string) {
    return this.keys.has(code)
  }

  actionDown(name: InputAction): boolean {
    return this.down.has(name)
  }

  actionPressed(name: InputAction): boolean {
    return this.pressed.has(name)
  }

  actionReleased(name: InputAction): boolean {
    return this.released.has(name)
  }

  lockPointer(): void {
    this.pointerLock?.lock()
  }

  unlockPointer(): void {
    this.pointerLock?.unlock()
  }

  get pointerLocked(): boolean {
    return this.pointerLock?.isLocked ?? false
  }

  /** Yaw / pitch deltas since the previous frame (radians). Cleared after read. */
  consumeLookDelta(): { x: number, y: number } {
    const delta = { x: this.lookDeltaX, y: this.lookDeltaY }
    this.lookDeltaX = 0
    this.lookDeltaY = 0
    return delta
  }

  private pollGamepad(next: Set<InputAction>): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return
    const pads = navigator.getGamepads()
    for (const pad of pads) {
      if (!pad) continue
      const x = pad.axes[0] ?? 0
      const y = pad.axes[1] ?? 0
      if (y < -STICK_DEADZONE) next.add('moveForward')
      if (y > STICK_DEADZONE) next.add('moveBack')
      if (x < -STICK_DEADZONE) next.add('moveLeft')
      if (x > STICK_DEADZONE) next.add('moveRight')
      if (pad.buttons[0]?.pressed) next.add('jump')
    }
  }
}
