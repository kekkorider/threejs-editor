import {
  LoadingManager,
  TextureLoader,
  type Texture,
  type TextureParameters,
  type DataTexture,
  type CompressedTexture,
  type WebGPURenderer
} from 'three/webgpu'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { ContextModule } from "three-start"
import { EventEmitter } from 'eventemitter3'
import {
  extensionOf,
  importKindOf,
  readImportSettings,
  refreshAudioImportRegistry,
  type ImportSettings,
} from '../../editor/assetImport'
import { resUrl } from '../../editor/projectFs'

export type AssetProgressPayload = { url: string, loaded: number, total: number }

export class AssetLoaderModule extends ContextModule {
  readonly events = new EventEmitter<{ progress: [AssetProgressPayload] }>()

  private loadingManager!: LoadingManager
  private gltfLoader!: GLTFLoader
  private textureLoader!: TextureLoader
  private hdrLoader!: HDRLoader
  private exrLoader!: EXRLoader
  private ktxLoader!: KTX2Loader

  private models: Map<string, GLTF> = new Map()
  private textures: Map<string, Texture> = new Map()
  private hdrs: Map<string, Texture> = new Map()
  private exrs: Map<string, Texture> = new Map()
  private ktx: Map<string, Texture> = new Map()

  onAwake() {
    this.createLoadingManager()
    this.createTextureLoader()
    this.createGltfLoader()
    this.createHdrLoader()
    this.createExrLoader()
  }

  createLoadingManager(): void {
    this.loadingManager = new LoadingManager()

    this.loadingManager.onProgress = (url: string, loaded: number, total: number) => {
      // Progress counts can double-fire for some glTF paths; listeners should tolerate that.
      this.events.emit('progress', { url, loaded, total })
    }
  }

  createTextureLoader(): void {
    this.textureLoader = new TextureLoader(this.loadingManager)
  }

  createGltfLoader(): void {
    this.gltfLoader = new GLTFLoader(this.loadingManager)
    const dracoLoader = new DRACOLoader()
    dracoLoader.setDecoderPath('/draco/')
    this.gltfLoader.setDRACOLoader(dracoLoader)
    this.gltfLoader.setMeshoptDecoder(MeshoptDecoder)
  }

  createHdrLoader(): void {
    this.hdrLoader = new HDRLoader(this.loadingManager)
  }

  createExrLoader(): void {
    this.exrLoader = new EXRLoader(this.loadingManager)
  }

  async createKTX2Loader(): Promise<void> {
    this.ktxLoader = new KTX2Loader(this.loadingManager)
    this.ktxLoader.setTranscoderPath('/basis/')

    this.ktxLoader.detectSupport(this.ctx.renderer as WebGPURenderer)
  }

  resolveUrl(pathOrUrl: string): string {
    if (pathOrUrl.startsWith('res://')) return resUrl(pathOrUrl)
    return pathOrUrl
  }

  cacheKey(pathOrUrl: string): string {
    if (pathOrUrl.startsWith('res://')) return pathOrUrl
    return generateAssetName(pathOrUrl)
  }

  /**
   * Load a single HDR texture or an array of HDR textures.
   *
   * @param resources Single URL or array of URLs of the model(s) to load.
   * @param params The parameters to pass to the texture loader
   */
  loadHDR(resources: string, params?: TextureParameters): Promise<DataTexture>
  loadHDR(resources: string[], params?: TextureParameters): Promise<DataTexture[]>
  async loadHDR(resources: string | string[], params?: TextureParameters): Promise<DataTexture | DataTexture[]> {
    if (Array.isArray(resources)) {
      return Promise.all(resources.map(url => this.loadHDRTexture(url, params)) as Promise<DataTexture>[])
    }
    return this.loadHDRTexture(resources, params) as Promise<DataTexture>
  }

  /**
   * Load a single texture.
   *
   * @param url The URL of the texture to load
   * @param params The parameters to pass to the texture loader
   */
  private loadHDRTexture(url: string, params?: TextureParameters): Promise<DataTexture> {
    const key = this.cacheKey(url)
    const href = this.resolveUrl(url)
    const merged = this.textureParamsFor(url, params)
    return new Promise((resolve, reject) => {
      this.hdrLoader!.load(href, (texture) => {
        this.applyTextureParams(texture, merged)
        this.hdrs.set(key, texture)
        return resolve(texture)
      }, undefined, reject)
    })
  }

  /**
   * Load a single HDR texture or an array of HDR textures.
   *
   * @param resources Single URL or array of URLs of the model(s) to load.
   * @param params The parameters to pass to the texture loader
   */
  loadEXR(resources: string, params?: TextureParameters): Promise<DataTexture>
  loadEXR(resources: string[], params?: TextureParameters): Promise<DataTexture[]>
  async loadEXR(resources: string | string[], params?: TextureParameters): Promise<DataTexture | DataTexture[]> {
    if (Array.isArray(resources)) {
      return Promise.all(resources.map(url => this.loadEXRTexture(url, params)) as Promise<DataTexture>[])
    }
    return this.loadEXRTexture(resources, params) as Promise<DataTexture>
  }

  /**
   * Load a single EXR texture.
   *
   * @param url The URL of the texture to load
   * @param params The parameters to pass to the texture loader
   */
  private loadEXRTexture(url: string, params?: TextureParameters): Promise<DataTexture> {
    const key = this.cacheKey(url)
    const href = this.resolveUrl(url)
    const merged = this.textureParamsFor(url, params)
    return new Promise((resolve, reject) => {
      this.exrLoader!.load(href, (texture) => {
        this.applyTextureParams(texture, merged)
        this.exrs.set(key, texture)
        return resolve(texture)
      }, undefined, reject)
    })
  }

  /**
   * Load a single HDR texture or an array of HDR textures.
   *
   * @param resources Single URL or array of URLs of the model(s) to load.
   * @param params The parameters to pass to the texture loader
   */
  loadKTX(resources: string, params?: TextureParameters): Promise<CompressedTexture>
  loadKTX(resources: string[], params?: TextureParameters): Promise<CompressedTexture[]>
  async loadKTX(resources: string | string[], params?: TextureParameters): Promise<CompressedTexture | CompressedTexture[]> {
    if (Array.isArray(resources)) {
      return Promise.all(resources.map(url => this.loadKTXTexture(url, params)) as Promise<CompressedTexture>[])
    }
    return this.loadKTXTexture(resources, params) as Promise<CompressedTexture>
  }

  /**
   * Load a single KTX texture.
   *
   * @param url The URL of the texture to load
   * @param params The parameters to pass to the texture loader
   */
  private loadKTXTexture(url: string, params?: TextureParameters): Promise<CompressedTexture> {
    const key = this.cacheKey(url)
    const href = this.resolveUrl(url)
    const merged = this.textureParamsFor(url, params)
    return new Promise((resolve, reject) => {
      this.ktxLoader!.load(href, (texture) => {
        this.applyTextureParams(texture, merged)
        this.ktx.set(key, texture)
        return resolve(texture)
      }, undefined, reject)
    })
  }

  /**
   * Load a single texture or an array of textures.
   *
   * @param resources Single URL or array of URLs of the model(s) to load.
   * @param params The parameters to pass to the texture loader
   */
  loadTextures(resources: string, params?: TextureParameters): Promise<Texture>
  loadTextures(resources: string[], params?: TextureParameters): Promise<Texture[]>
  async loadTextures(resources: string | string[], params?: TextureParameters): Promise<Texture | Texture[]> {
    if (Array.isArray(resources)) {
      return Promise.all(resources.map(url => this.loadTexture(url, params)))
    }
    return this.loadTexture(resources, params)
  }

  /**
   * Load a single texture.
   *
   * @param url The URL of the texture to load
   * @param params The parameters to pass to the texture loader
   */
  private loadTexture(url: string, params?: TextureParameters): Promise<Texture> {
    const key = this.cacheKey(url)
    const href = this.resolveUrl(url)
    const merged = this.textureParamsFor(url, params)
    return new Promise((resolve, reject) => {
      this.textureLoader!.load(href, (texture) => {
        this.applyTextureParams(texture, merged)
        this.textures.set(key, texture)
        return resolve(texture)
      }, undefined, reject)
    })
  }

  /**
   * Load a single model or an array of models.
   *
   * @param resources Single URL or array of URLs of the model(s) to load.
   */
  loadModels(resources: string): Promise<GLTF>
  loadModels(resources: string[]): Promise<GLTF[]>
  async loadModels(resources: string | string[]): Promise<GLTF | GLTF[]> {
    if (Array.isArray(resources)) {
      return Promise.all(resources.map(url => this.loadModel(url)))
    }
    return this.loadModel(resources)
  }

  /**
   * Load a single model.
   *
   * @param url The URL of the model to load
   */
  private loadModel(url: string): Promise<GLTF> {
    const key = this.cacheKey(url)
    const href = this.resolveUrl(url)
    const settings = url.startsWith('res://') ? readImportSettings(url) : null
    return new Promise((resolve, reject) => {
      this.gltfLoader!.load(href, (gltf) => {
        if (settings?.kind === 'model') {
          gltf.scene.scale.setScalar(settings.scale)
        }
        this.models.set(key, gltf)
        return resolve(gltf)
      }, undefined, reject)
    })
  }

  unloadModel(nameOrPath: string): void {
    const key = this.cacheKey(nameOrPath)
    const model = this.models.get(key) ?? this.models.get(nameOrPath)
    if (!model) return
    model.scene.traverse((object) => {
      const mesh = object as { geometry?: { dispose: () => void }, material?: { dispose: () => void } | { dispose: () => void }[] }
      mesh.geometry?.dispose()
      if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose())
      else mesh.material?.dispose()
    })
    this.models.delete(key)
    this.models.delete(nameOrPath)
  }

  unloadTexture(nameOrPath: string): void {
    this.disposeTextureEntry(this.textures, nameOrPath)
  }

  unloadHDR(nameOrPath: string): void {
    this.disposeTextureEntry(this.hdrs, nameOrPath)
  }

  unloadEXR(nameOrPath: string): void {
    this.disposeTextureEntry(this.exrs, nameOrPath)
  }

  unloadKTX(nameOrPath: string): void {
    this.disposeTextureEntry(this.ktx, nameOrPath)
  }

  unloadRes(path: string): void {
    this.unloadModel(path)
    this.unloadTexture(path)
    this.unloadHDR(path)
    this.unloadEXR(path)
    this.unloadKTX(path)
  }

  private disposeTextureEntry(map: Map<string, Texture>, nameOrPath: string): void {
    const key = this.cacheKey(nameOrPath)
    const texture = map.get(key) ?? map.get(nameOrPath)
    if (!texture) return
    texture.dispose()
    map.delete(key)
    map.delete(nameOrPath)
  }

  /** Drop the cached asset and load it again with current import settings. */
  async reimport(path: string): Promise<GLTF | Texture | ImportSettings | null> {
    const kind = importKindOf(path)
    if (!kind) return null
    this.unloadRes(path)
    if (kind === 'model') return this.loadModels(path)
    if (kind === 'audio') return refreshAudioImportRegistry(path)
    const ext = extensionOf(path)
    if (ext === '.hdr') return this.loadHDR(path)
    if (ext === '.exr') return this.loadEXR(path)
    if (ext === '.ktx2') return this.loadKTX(path)
    return this.loadTextures(path)
  }

  /**
   * Get a texture by name.
   *
   * @param name The name of the texture to get
   */
  getTexture(name: string): Texture | undefined {
    return this.textures.get(name)
  }

  /**
   * Get a HDR texture by name.
   *
   * @param name The name of the HDR texture to get
   */
  getHDR(name: string): DataTexture | undefined {
    return this.hdrs.get(name) as DataTexture | undefined
  }

  /**
   * Get a EXR texture by name.
   *
   * @param name The name of the EXR texture to get
   */
  getEXR(name: string): DataTexture | undefined {
    return this.exrs.get(name) as DataTexture | undefined
  }

  /**
   * Get a KTX texture by name.
   *
   * @param name The name of the KTX texture to get
   */
  getKTX(name: string): CompressedTexture | undefined {
    return this.ktx.get(name) as CompressedTexture | undefined
  }

  /**
   * Get a model by name.
   *
   * @param name The name of the model to get
   */
  getModel(name: string): GLTF | undefined {
    return this.models.get(this.cacheKey(name)) ?? this.models.get(name)
  }

  /**
   * Apply texture parameters to a loaded texture.
   *
   * @param texture The texture to apply parameters to
   * @param params The parameters to apply
   */
  private applyTextureParams(texture: Texture, params?: TextureParameters): void {
    if (!params) return

    for (const [key, value] of Object.entries(params)) {
      (texture as any)[key] = value
    }
  }

  private textureParamsFor(url: string, params?: TextureParameters): TextureParameters | undefined {
    if (!url.startsWith('res://')) return params
    const settings = readImportSettings(url)
    if (!settings || settings.kind !== 'texture') return params
    return {
      ...params,
      generateMipmaps: settings.generateMipmaps,
    }
  }
}

function generateAssetName(url: string): string {
  const clean = url.split('?')[0] ?? url
  return clean.split('/').pop()!.split('.').shift()!
}
