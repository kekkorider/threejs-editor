import { AssetLoaderModule } from './webgl/modules/AssetLoader'
import { OrbitControlsModule } from './webgl/modules/OrbitControls'
import type { PhysicsModule } from './webgl/modules/Physics'
import { InspectorModule } from './webgl/modules/Inspector'
import { InputModule } from './webgl/modules/Input'
import { FollowCameraModule } from './webgl/modules/FollowCamera'
import { AudioModule } from './webgl/modules/Audio'
import { EcsModule } from './webgl/modules/Ecs'
import { NavigationModule } from './webgl/modules/Navigation'
import { HudModule } from './webgl/modules/Hud'

declare module "three-start" {
  interface ThreeStartRegister {
    modules: {
      assetLoader: AssetLoaderModule
      orbitControls: OrbitControlsModule
      physics?: PhysicsModule
      inspector: InspectorModule
      input: InputModule
      followCamera: FollowCameraModule
      audio: AudioModule
      ecs: EcsModule
      navigation: NavigationModule
      hud: HudModule
    }
  }
}
