/**
 * Theme resource files under res:// (*.theme.json).
 */

import { readCached, writeText } from './projectFs'
import {
  copyHudTheme,
  defaultHudTheme,
  hudThemeFromUnknown,
  isHudTheme,
  type HudTheme,
} from '../webgl/hud/theme'

export const DEFAULT_THEME_PATH = 'res://themes/default.theme.json'

export function isThemePath(path: string | null | undefined): path is string {
  return typeof path === 'string' && path.startsWith('res://') && path.endsWith('.theme.json')
}

export function readThemeFile(path: string): HudTheme | null {
  if (!isThemePath(path)) return null
  const text = readCached(path)
  if (!text) return null
  try {
    const parsed = JSON.parse(text) as unknown
    return isHudTheme(parsed) ? copyHudTheme(parsed) : null
  } catch {
    return null
  }
}

export function themeFromPath(path: string | null | undefined): HudTheme {
  if (!path) return defaultHudTheme()
  return readThemeFile(path) ?? hudThemeFromUnknown(null)
}

export function writeThemeFile(path: string, theme: HudTheme, quiet = false): void {
  if (!isThemePath(path)) return
  writeText(path, `${JSON.stringify(theme, null, 2)}\n`, quiet)
}

/** Ensure a default theme exists in the project cache. */
export function ensureDefaultThemeFile(): string {
  const existing = readThemeFile(DEFAULT_THEME_PATH)
  if (existing) return DEFAULT_THEME_PATH
  writeThemeFile(DEFAULT_THEME_PATH, defaultHudTheme(), true)
  return DEFAULT_THEME_PATH
}
