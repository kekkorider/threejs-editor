import { Object3DBehaviour } from 'three-start'
import { capsule, filter, kcc } from 'crashcat'
import type { Filter, KCC } from 'crashcat'

type UpdateSettings = ReturnType<typeof kcc.createDefaultUpdateSettings>

export type CharacterControllerParams = {
  radius?: number
  halfHeight?: number
  speed?: number
  jumpSpeed?: number
}

const DEFAULT_RADIUS = 0.3
const DEFAULT_HALF_HEIGHT = 0.5
const DEFAULT_SPEED = 5
const DEFAULT_JUMP = 6

/**
 * Kinematic character via crashcat `kcc`. Not a rigid `Body`.
 */
export class CharacterController extends Object3DBehaviour {
  radius: number
  halfHeight: number
  speed: number
  jumpSpeed: number

  private _character: KCC | null = null
  private _collideFilter: Filter | null = null
  private _updateSettings: UpdateSettings | null = null
  private _gravity: [number, number, number] = [0, -9.81, 0]
  private _position: [number, number, number] = [0, 0, 0]
  private _quaternion: [number, number, number, number] = [0, 0, 0, 1]

  constructor(params?: CharacterControllerParams) {
    super()
    this.radius = params?.radius ?? DEFAULT_RADIUS
    this.halfHeight = params?.halfHeight ?? DEFAULT_HALF_HEIGHT
    this.speed = params?.speed ?? DEFAULT_SPEED
    this.jumpSpeed = params?.jumpSpeed ?? DEFAULT_JUMP
  }

  onAwake(): void {
    const physics = this.ctx.modules.physics
    if (!physics) return

    const shape = capsule.create({
      radius: this.radius,
      halfHeightOfCylinder: this.halfHeight,
    })
    const offsetY = this.radius + this.halfHeight
    this._position[0] = this.object.position.x
    this._position[1] = this.object.position.y
    this._position[2] = this.object.position.z
    this._quaternion[0] = this.object.quaternion.x
    this._quaternion[1] = this.object.quaternion.y
    this._quaternion[2] = this.object.quaternion.z
    this._quaternion[3] = this.object.quaternion.w

    this._character = kcc.create(
      {
        shape,
        shapeOffset: [0, offsetY, 0],
      },
      this._position,
      this._quaternion,
    )
    this._collideFilter = filter.forWorld(physics.world)
    this._updateSettings = kcc.createDefaultUpdateSettings()
    this._gravity[0] = physics.settings.gravity[0]
    this._gravity[1] = physics.settings.gravity[1]
    this._gravity[2] = physics.settings.gravity[2]
  }

  onUpdate(): void {
    const physics = this.ctx.modules.physics
    const character = this._character
    const collideFilter = this._collideFilter
    const updateSettings = this._updateSettings
    if (!physics?.simulating || !character || !collideFilter || !updateSettings) return

    const input = this.ctx.modules.input
    let wishX = 0
    let wishZ = 0
    if (input.actionDown('moveRight')) wishX += 1
    if (input.actionDown('moveLeft')) wishX -= 1
    if (input.actionDown('moveForward')) wishZ -= 1
    if (input.actionDown('moveBack')) wishZ += 1

    const len = Math.hypot(wishX, wishZ)
    if (len > 1e-6) {
      wishX = (wishX / len) * this.speed
      wishZ = (wishZ / len) * this.speed
    } else {
      wishX = 0
      wishZ = 0
    }

    const supported = kcc.isSupported(character)
    let vy = character.linearVelocity[1]
    if (supported) {
      vy = 0
      if (input.actionPressed('jump')) vy = this.jumpSpeed
    } else {
      const dt = this.ctx.getDeltaTime()
      vy += this._gravity[1] * dt
    }

    character.linearVelocity[0] = wishX
    character.linearVelocity[1] = vy
    character.linearVelocity[2] = wishZ

    kcc.update(
      physics.world,
      character,
      this.ctx.getDeltaTime(),
      this._gravity,
      updateSettings,
      undefined,
      collideFilter,
    )

    this.object.position.set(
      character.position[0],
      character.position[1],
      character.position[2],
    )
  }

  onDestroy(): void {
    this._character = null
    this._collideFilter = null
    this._updateSettings = null
  }
}
