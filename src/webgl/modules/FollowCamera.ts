import { Object3D, Vector3 } from 'three/webgpu'
import gsap from 'gsap'
import { ContextModule } from 'three-start'

const BLEND_DURATION = 0.25

export class FollowCameraModule extends ContextModule {
  private target: Object3D | null = null
  private offset = new Vector3(0, 2.5, 6)
  private lookAtHeight = 1
  private yaw = 0
  private enabled = false
  private blend = { value: 0 }
  private blendTween: gsap.core.Tween | null = null
  private fromPos = new Vector3()
  private fromLook = new Vector3()
  private desiredPos = new Vector3()
  private lookPoint = new Vector3()
  private targetPos = new Vector3()
  private blendLook = new Vector3()

  setTarget(object: Object3D | null): void {
    this.target = object
  }

  setOffset(x: number, y: number, z: number): void {
    this.offset.set(x, y, z)
  }

  setLookAtHeight(height: number): void {
    this.lookAtHeight = height
  }

  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return
    this.enabled = enabled

    const orbit = this.ctx.modules.orbitControls.controls
    const camera = this.ctx.camera
    this.blendTween?.kill()

    if (enabled) {
      orbit.enabled = false
      this.fromPos.copy(camera.position)
      this.fromLook.set(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position)
      if (this.target) {
        this.target.getWorldPosition(this.targetPos)
        const dx = camera.position.x - this.targetPos.x
        const dz = camera.position.z - this.targetPos.z
        this.yaw = Math.atan2(dx, dz)
      }
      this.blendTween = gsap.to(this.blend, {
        value: 1,
        duration: BLEND_DURATION,
        ease: 'power2.out',
      })
      return
    }

    // Editor restores orbit via syncViewCamera / orbitAllowed. Do not force-enable here.
    this.blendTween = gsap.to(this.blend, {
      value: 0,
      duration: BLEND_DURATION,
      ease: 'power2.out',
    })
  }

  onUpdate(): void {
    if (!this.target || (this.blend.value <= 0 && !this.enabled)) return

    if (this.enabled) {
      const { x } = this.ctx.modules.input.consumeLookDelta()
      this.yaw += x
    }

    this.target.getWorldPosition(this.targetPos)
    this.lookPoint.set(
      this.targetPos.x,
      this.targetPos.y + this.lookAtHeight,
      this.targetPos.z,
    )

    const cos = Math.cos(this.yaw)
    const sin = Math.sin(this.yaw)
    const { x: ox, y: oy, z: oz } = this.offset
    this.desiredPos.set(
      this.targetPos.x + ox * cos + oz * sin,
      this.targetPos.y + oy,
      this.targetPos.z - ox * sin + oz * cos,
    )

    const camera = this.ctx.camera
    const t = this.blend.value
    if (t >= 1 || !this.enabled) {
      camera.position.copy(this.desiredPos)
      camera.lookAt(this.lookPoint)
    } else if (t > 0) {
      camera.position.lerpVectors(this.fromPos, this.desiredPos, t)
      this.blendLook.lerpVectors(this.fromLook, this.lookPoint, t)
      camera.lookAt(this.blendLook)
    }

    this.ctx.modules.orbitControls.controls.target.copy(this.lookPoint)
  }

  onDestroy(): void {
    this.blendTween?.kill()
    this.blendTween = null
  }
}
