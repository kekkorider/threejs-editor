import { defaultImportSettings, writeImportSettings } from './assetImport'
import { defaultParams } from './geometry'
import { GLOBAL_GROUPS_KEY } from './groups'
import { PHYSICS_KEY } from './physicsSettings'
import { PREVIEW_SUN_ENV_KEY } from './previewSunEnv'
import {
  clearLegacyKeys,
  hasFile,
  legacyJson,
  legacySceneBlob,
  mkdirPath,
  writeBinaryBase64,
  writeText,
} from './projectFs'
import {
  isSceneFile,
  rememberOpenPath,
  writeSceneFile,
  type SceneFile,
} from './sceneFile'
import { DEFAULT_FLAGS, presetById } from './tsl'

export interface LegacyBundle {
  scenes: string | null
  openPath: string | null
  physics: unknown
  preview: unknown
  groups: unknown
}

export function takeLegacy(): LegacyBundle {
  const scenes = legacySceneBlob()
  let openPath: string | null = null
  if (scenes) {
    try {
      const parsed = JSON.parse(scenes) as { openPath?: unknown }
      if (typeof parsed.openPath === 'string') openPath = parsed.openPath
    } catch {
      openPath = null
    }
  }
  return {
    scenes,
    openPath,
    physics: legacyJson(PHYSICS_KEY),
    preview: legacyJson(PREVIEW_SUN_ENV_KEY),
    groups: legacyJson(GLOBAL_GROUPS_KEY),
  }
}

export function clearLegacy(): void {
  clearLegacyKeys()
}

/** Copy browser scene files onto disk once. Each embedded mesh and material becomes its own file. */
export function migrateScenes(raw: string, openPath: string | null): void {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw) as unknown
  } catch {
    return
  }
  const files = (parsed as { files?: unknown }).files
  if (!Array.isArray(files)) return
  for (const file of files) {
    if (isSceneFile(file)) writeSceneFile(file)
  }
  if (openPath) rememberOpenPath(openPath)
}

/** First project: World.json, one 1x1x1 cube, and the Lit material. */
export function seedStarter(): void {
  const cubeParams = { ...defaultParams('box'), width: 1, height: 1, depth: 1 }
  const lit = presetById('lit').source
  const flags = { ...DEFAULT_FLAGS }
  const file: SceneFile = {
    version: 1,
    path: 'res://World.json',
    scene: {
      background: '#3a3a3a',
      backgroundIntensity: 1,
      environmentIntensity: 0.55,
      shadows: true,
      shadowType: 'pcf',
      environment: null,
    },
    grid: {
      visible: true,
      size: 40,
      divisions: 40,
      center: '#8a8a8a',
      color: '#2a2a2a',
      position: { x: 0, y: 0, z: 0 },
    },
    geometries: [
      { id: 'g1', name: 'Cube', type: 'box', params: cubeParams },
    ],
    materials: [
      { id: 'm1', name: 'Lit', source: lit, ...flags },
    ],
    nodes: [
      {
        id: 'root',
        name: 'World',
        kind: 'Node3D',
        parentId: null,
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        visible: true,
        castShadow: false,
        receiveShadow: false,
        geometryId: null,
        materialId: null,
        light: null,
        components: [],
        groups: [],
        signals: [],
      },
      {
        id: 'n1',
        name: 'Cube',
        kind: 'MeshInstance3D',
        parentId: 'root',
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        visible: true,
        castShadow: true,
        receiveShadow: false,
        geometryId: 'g1',
        materialId: 'm1',
        light: null,
        components: [],
        groups: [],
        signals: [],
      },
    ],
    groups: [],
    globalGroups: [],
    connections: [],
  }
  if (!isSceneFile(file)) throw new Error('Starter scene is invalid.')
  writeSceneFile(file)
}

/** Demo glTF, PNG, WAV, and skinned Fox under res://assets with import sidecars. */
export async function seedImportAssets(): Promise<void> {
  mkdirPath('res://assets')

  const gltfPath = 'res://assets/demo.gltf'
  if (!hasFile(gltfPath)) {
    writeText(gltfPath, `${JSON.stringify(demoGltf(), null, 2)}\n`)
    writeImportSettings(gltfPath, defaultImportSettings('model'))
  }

  const pngPath = 'res://assets/demo.png'
  if (!hasFile(pngPath)) {
    // 1×1 red PNG
    writeBinaryBase64(
      pngPath,
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    )
    writeImportSettings(pngPath, defaultImportSettings('texture'))
  }

  const wavPath = 'res://assets/demo.wav'
  if (!hasFile(wavPath)) {
    writeBinaryBase64(wavPath, demoWavBase64())
    writeImportSettings(wavPath, defaultImportSettings('audio'))
  }

  await seedFoxModel()
}

/** Khronos / Three.js Fox (skinned, multiple clips). Served from `/fox.glb`. */
async function seedFoxModel(): Promise<void> {
  const foxPath = 'res://assets/fox.glb'
  if (!hasFile(foxPath)) {
    try {
      const response = await fetch('/fox.glb')
      if (!response.ok) return
      const buffer = await response.arrayBuffer()
      const bytes = new Uint8Array(buffer)
      let binary = ''
      for (const value of bytes) binary += String.fromCharCode(value)
      writeBinaryBase64(foxPath, btoa(binary))
    } catch {
      return
    }
  }
  writeImportSettings(foxPath, defaultImportSettings('model'))
}

function demoGltf(): object {
  return {
    asset: { version: '2.0', generator: 'threejs-editor-seed' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: 'DemoBox' }],
    meshes: [{
      name: 'DemoBox',
      primitives: [{
        attributes: { POSITION: 0 },
        indices: 1,
      }],
    }],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 8,
        type: 'VEC3',
        max: [0.5, 0.5, 0.5],
        min: [-0.5, -0.5, -0.5],
      },
      {
        bufferView: 1,
        componentType: 5123,
        count: 36,
        type: 'SCALAR',
      },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 96 },
      { buffer: 0, byteOffset: 96, byteLength: 72 },
    ],
    buffers: [{
      byteLength: 168,
      uri: `data:application/octet-stream;base64,${demoGltfBufferBase64()}`,
    }],
  }
}

/** Positions for a unit cube, then triangle indices. */
function demoGltfBufferBase64(): string {
  const positions = new Float32Array([
    -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
    -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, -0.5,
  ])
  const indices = new Uint16Array([
    0, 1, 2, 0, 2, 3,
    1, 5, 6, 1, 6, 2,
    5, 4, 7, 5, 7, 6,
    4, 0, 3, 4, 3, 7,
    3, 2, 6, 3, 6, 7,
    4, 5, 1, 4, 1, 0,
  ])
  const bytes = new Uint8Array(positions.byteLength + indices.byteLength)
  bytes.set(new Uint8Array(positions.buffer), 0)
  bytes.set(new Uint8Array(indices.buffer), positions.byteLength)
  let binary = ''
  for (const value of bytes) binary += String.fromCharCode(value)
  return btoa(binary)
}

/** Tiny silent mono WAV (8 samples). */
function demoWavBase64(): string {
  const sampleRate = 8000
  const samples = 8
  const dataSize = samples * 2
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)
  const writeString = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) view.setUint8(offset + index, text.charCodeAt(index))
  }
  writeString(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, dataSize, true)
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (const value of bytes) binary += String.fromCharCode(value)
  return btoa(binary)
}
