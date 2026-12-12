/**
 * Inspector and scene-file data for CanvasLayer / Panel / Label / Button.
 * Runtime DOM is owned by src/webgl/modules/Hud.ts.
 */

import type { HudAnchor, HudControlKind } from '../webgl/modules/Hud'
import { HUD_THEME_VARS } from '../webgl/hud/theme'

export type { HudAnchor, HudControlKind }

export type HudNodeKind = 'CanvasLayer' | HudControlKind

export interface ControlSettings {
  themeTypeVariation: string
  overrides: Record<string, string>
  anchor: HudAnchor
  offsetLeft: number
  offsetTop: number
  offsetRight: number
  offsetBottom: number
  text: string
  action: '' | 'mute'
  layer: number
  themePath: string | null
}

const ANCHORS = new Set<HudAnchor>([
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
  'full',
  'center',
])

const ACTIONS = new Set<'' | 'mute'>(['', 'mute'])
const VAR_SET = new Set<string>(HUD_THEME_VARS)

export function defaultControlSettings(kind: HudNodeKind = 'Label'): ControlSettings {
  return {
    themeTypeVariation: '',
    overrides: {},
    anchor: kind === 'CanvasLayer' ? 'full' : kind === 'Panel' ? 'top-left' : 'top-left',
    offsetLeft: kind === 'CanvasLayer' ? 0 : 16,
    offsetTop: kind === 'CanvasLayer' ? 0 : 48,
    offsetRight: 0,
    offsetBottom: 0,
    text: kind === 'Label' ? 'Label' : kind === 'Button' ? 'Button' : '',
    action: kind === 'Button' ? '' : '',
    layer: 0,
    themePath: null,
  }
}

export function copyControlSettings(settings: ControlSettings): ControlSettings {
  return {
    ...settings,
    overrides: { ...settings.overrides },
  }
}

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isOverrides(value: unknown): value is Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (!VAR_SET.has(key) || typeof entry !== 'string') return false
  }
  return true
}

export function isControlSettings(value: unknown): value is ControlSettings {
  if (!value || typeof value !== 'object') return false
  const c = value as ControlSettings
  return typeof c.themeTypeVariation === 'string'
    && isOverrides(c.overrides)
    && ANCHORS.has(c.anchor)
    && finite(c.offsetLeft)
    && finite(c.offsetTop)
    && finite(c.offsetRight)
    && finite(c.offsetBottom)
    && typeof c.text === 'string'
    && ACTIONS.has(c.action)
    && finite(c.layer)
    && (c.themePath === null || (typeof c.themePath === 'string' && c.themePath.startsWith('res://')))
}

export function controlFromUnknown(value: unknown, kind: HudNodeKind = 'Label'): ControlSettings {
  return isControlSettings(value) ? copyControlSettings(value) : defaultControlSettings(kind)
}

export function readControl(object: { userData: Record<string, unknown> }, kind: HudNodeKind = 'Label'): ControlSettings {
  return controlFromUnknown(object.userData.control, kind)
}

export function sanitizeControl(settings: ControlSettings): void {
  const defaults = defaultControlSettings()
  if (typeof settings.themeTypeVariation !== 'string') settings.themeTypeVariation = defaults.themeTypeVariation
  if (!isOverrides(settings.overrides)) settings.overrides = {}
  if (!ANCHORS.has(settings.anchor)) settings.anchor = defaults.anchor
  if (!finite(settings.offsetLeft)) settings.offsetLeft = defaults.offsetLeft
  if (!finite(settings.offsetTop)) settings.offsetTop = defaults.offsetTop
  if (!finite(settings.offsetRight)) settings.offsetRight = defaults.offsetRight
  if (!finite(settings.offsetBottom)) settings.offsetBottom = defaults.offsetBottom
  if (typeof settings.text !== 'string') settings.text = defaults.text
  if (!ACTIONS.has(settings.action)) settings.action = defaults.action
  if (!finite(settings.layer)) settings.layer = defaults.layer
  else settings.layer = Math.max(-100, Math.min(100, Math.floor(settings.layer)))
  if (settings.themePath != null && (typeof settings.themePath !== 'string' || !settings.themePath.startsWith('res://'))) {
    settings.themePath = null
  }
}

export function resetControlField(
  settings: ControlSettings,
  defaults: ControlSettings,
  key: keyof ControlSettings,
): void {
  if (key === 'overrides') {
    settings.overrides = { ...defaults.overrides }
    return
  }
  Object.assign(settings, { [key]: defaults[key] })
}
