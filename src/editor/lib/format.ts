import type { NodeKind } from '../state'

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return String(Math.round(value * 1000) / 1000)
}

export function kindIcon(kind: NodeKind): string {
  if (kind === 'MeshInstance3D') return 'mesh'
  if (kind === 'DirectionalLight3D') return 'light-dir'
  if (kind === 'OmniLight3D') return 'light-omni'
  if (kind === 'SpotLight3D') return 'light-spot'
  if (kind === 'HemisphereLight3D') return 'light-hemi'
  if (kind === 'Camera3D') return 'camera'
  if (kind === 'WorldEnvironment') return 'world'
  if (kind === 'Body') return 'body'
  if (kind === 'AudioListener') return 'audio-listener'
  if (kind === 'AudioPlayer') return 'audio-player'
  if (kind === 'GPUParticles') return 'particles'
  if (kind === 'Trail') return 'trail'
  if (kind === 'CanvasLayer') return 'canvas-layer'
  if (kind === 'Panel') return 'hud-panel'
  if (kind === 'Label') return 'hud-label'
  if (kind === 'Button') return 'hud-button'
  return 'node'
}

export function kindClass(kind: NodeKind): string {
  if (kind === 'MeshInstance3D') return 'mesh'
  if (kind === 'Node3D') return 'node'
  if (kind === 'Camera3D') return 'camera'
  if (kind === 'WorldEnvironment') return 'world'
  if (kind === 'Body') return 'body'
  if (kind === 'AudioListener' || kind === 'AudioPlayer') return 'audio'
  if (kind === 'GPUParticles' || kind === 'Trail') return 'component'
  if (kind === 'CanvasLayer' || kind === 'Panel' || kind === 'Label' || kind === 'Button') return 'component'
  return 'light'
}
