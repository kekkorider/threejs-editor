import { fileNameOf, hasFile, readCached, writeText } from './projectFs'

export type ImportKind = 'model' | 'texture' | 'audio'
export type TextureCompressionHint = 'default' | 'gpu'

export interface ModelImportSettings {
  version: 1
  kind: 'model'
  scale: number
}

export interface TextureImportSettings {
  version: 1
  kind: 'texture'
  generateMipmaps: boolean
  compressionHint: TextureCompressionHint
}

export interface AudioImportSettings {
  version: 1
  kind: 'audio'
  loop: boolean
  volume: number
}

export type ImportSettings = ModelImportSettings | TextureImportSettings | AudioImportSettings

const MODEL_EXT = new Set(['.gltf', '.glb'])
const TEXTURE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.ktx2', '.hdr', '.exr'])
const AUDIO_EXT = new Set(['.wav', '.mp3', '.ogg'])

const audioRegistry = new Map<string, AudioImportSettings>()

export function importSidecarPath(assetPath: string): string {
  return `${assetPath}.import.json`
}

export function extensionOf(path: string): string {
  const name = fileNameOf(path).toLowerCase()
  const dot = name.lastIndexOf('.')
  return dot === -1 ? '' : name.slice(dot)
}

export function importKindOf(path: string): ImportKind | null {
  const ext = extensionOf(path)
  if (MODEL_EXT.has(ext)) return 'model'
  if (TEXTURE_EXT.has(ext)) return 'texture'
  if (AUDIO_EXT.has(ext)) return 'audio'
  return null
}

export function isImportableAssetPath(path: string): boolean {
  return importKindOf(path) !== null
}

export function defaultImportSettings(kind: ImportKind): ImportSettings {
  if (kind === 'model') return { version: 1, kind: 'model', scale: 1 }
  if (kind === 'texture') {
    return { version: 1, kind: 'texture', generateMipmaps: true, compressionHint: 'default' }
  }
  return { version: 1, kind: 'audio', loop: false, volume: 1 }
}

export function readImportSettings(assetPath: string): ImportSettings | null {
  const kind = importKindOf(assetPath)
  if (!kind) return null
  const text = readCached(importSidecarPath(assetPath))
  if (!text) return defaultImportSettings(kind)
  try {
    const parsed = JSON.parse(text) as Partial<ImportSettings>
    return normalizeImportSettings(kind, parsed)
  } catch {
    return defaultImportSettings(kind)
  }
}

export function writeImportSettings(assetPath: string, settings: ImportSettings): void {
  const kind = importKindOf(assetPath)
  if (!kind || settings.kind !== kind) return
  const normalized = normalizeImportSettings(kind, settings)
  writeText(importSidecarPath(assetPath), `${JSON.stringify(normalized, null, 2)}\n`)
  if (normalized.kind === 'audio') audioRegistry.set(assetPath, normalized)
}

export function ensureImportSidecar(assetPath: string): ImportSettings | null {
  const kind = importKindOf(assetPath)
  if (!kind) return null
  const sidecar = importSidecarPath(assetPath)
  if (!hasFile(sidecar) && !readCached(sidecar)) {
    const defaults = defaultImportSettings(kind)
    writeImportSettings(assetPath, defaults)
    return defaults
  }
  return readImportSettings(assetPath)
}

export function refreshAudioImportRegistry(assetPath: string): AudioImportSettings | null {
  const settings = readImportSettings(assetPath)
  if (!settings || settings.kind !== 'audio') return null
  audioRegistry.set(assetPath, settings)
  return settings
}

export function getAudioImportSettings(assetPath: string): AudioImportSettings | null {
  const cached = audioRegistry.get(assetPath)
  if (cached) return cached
  return refreshAudioImportRegistry(assetPath)
}

function normalizeImportSettings(kind: ImportKind, value: Partial<ImportSettings>): ImportSettings {
  const defaults = defaultImportSettings(kind)
  if (kind === 'model') {
    const scale = typeof (value as ModelImportSettings).scale === 'number'
      ? Math.max(0.001, (value as ModelImportSettings).scale)
      : defaults.kind === 'model' ? defaults.scale : 1
    return { version: 1, kind: 'model', scale }
  }
  if (kind === 'texture') {
    const source = value as Partial<TextureImportSettings>
    const hint = source.compressionHint === 'gpu' ? 'gpu' : 'default'
    return {
      version: 1,
      kind: 'texture',
      generateMipmaps: source.generateMipmaps !== false,
      compressionHint: hint,
    }
  }
  const source = value as Partial<AudioImportSettings>
  const volume = typeof source.volume === 'number' ? Math.min(1, Math.max(0, source.volume)) : 1
  return {
    version: 1,
    kind: 'audio',
    loop: Boolean(source.loop),
    volume,
  }
}
