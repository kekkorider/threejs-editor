/**
 * Godot-like Theme for the HTML HUD.
 * Values become CSS custom properties and type / variation classes.
 */

export const HUD_THEME_VARS = [
  '--hud-font-family',
  '--hud-font-size',
  '--hud-font-color',
  '--hud-font-weight',
  '--hud-bg',
  '--hud-border-color',
  '--hud-border-width',
  '--hud-radius',
  '--hud-padding',
  '--hud-opacity',
] as const

export type HudThemeVar = (typeof HUD_THEME_VARS)[number]

export interface HudThemeType {
  vars: Partial<Record<HudThemeVar, string>>
}

export interface HudThemeVariation {
  base: string
  vars: Partial<Record<HudThemeVar, string>>
}

export interface HudTheme {
  version: 1
  name?: string
  types: Record<string, HudThemeType>
  variations: Record<string, HudThemeVariation>
}

const VAR_SET = new Set<string>(HUD_THEME_VARS)

export function defaultHudTheme(): HudTheme {
  return {
    version: 1,
    name: 'Default',
    types: {
      Label: {
        vars: {
          '--hud-font-size': '14px',
          '--hud-font-color': '#f2f2f2',
          '--hud-font-weight': '600',
        },
      },
      Button: {
        vars: {
          '--hud-font-size': '12px',
          '--hud-font-color': '#f2f2f2',
          '--hud-font-weight': '600',
          '--hud-bg': 'rgba(12, 14, 18, 0.72)',
          '--hud-border-color': 'rgba(255, 255, 255, 0.28)',
          '--hud-border-width': '1px',
          '--hud-radius': '4px',
          '--hud-padding': '0.35rem 0.7rem',
        },
      },
      Panel: {
        vars: {
          '--hud-bg': 'rgba(12, 14, 18, 0.55)',
          '--hud-border-color': 'rgba(255, 255, 255, 0.18)',
          '--hud-border-width': '1px',
          '--hud-radius': '6px',
          '--hud-padding': '0.75rem',
          '--hud-font-color': '#f2f2f2',
          '--hud-font-size': '14px',
        },
      },
    },
    variations: {
      Header: {
        base: 'Label',
        vars: {
          '--hud-font-size': '20px',
          '--hud-font-weight': '700',
        },
      },
      MuteButton: {
        base: 'Button',
        vars: {
          '--hud-bg': 'rgba(28, 32, 40, 0.85)',
        },
      },
    },
  }
}

function isVarMap(value: unknown): value is Partial<Record<HudThemeVar, string>> {
  if (!value || typeof value !== 'object') return false
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (!VAR_SET.has(key)) return false
    if (typeof entry !== 'string') return false
  }
  return true
}

export function isHudTheme(value: unknown): value is HudTheme {
  if (!value || typeof value !== 'object') return false
  const theme = value as HudTheme
  if (theme.version !== 1) return false
  if (theme.name != null && typeof theme.name !== 'string') return false
  if (!theme.types || typeof theme.types !== 'object') return false
  if (!theme.variations || typeof theme.variations !== 'object') return false
  for (const type of Object.values(theme.types)) {
    if (!type || typeof type !== 'object' || !isVarMap(type.vars)) return false
  }
  for (const variation of Object.values(theme.variations)) {
    if (!variation || typeof variation !== 'object') return false
    if (typeof variation.base !== 'string' || !variation.base) return false
    if (!isVarMap(variation.vars)) return false
  }
  return true
}

export function hudThemeFromUnknown(value: unknown): HudTheme {
  return isHudTheme(value) ? copyHudTheme(value) : defaultHudTheme()
}

export function copyHudTheme(theme: HudTheme): HudTheme {
  return {
    version: 1,
    name: theme.name,
    types: Object.fromEntries(
      Object.entries(theme.types).map(([name, type]) => [name, { vars: { ...type.vars } }]),
    ),
    variations: Object.fromEntries(
      Object.entries(theme.variations).map(([name, variation]) => [
        name,
        { base: variation.base, vars: { ...variation.vars } },
      ]),
    ),
  }
}

export function mergeThemeVars(
  theme: HudTheme,
  typeName: string,
  variationName: string,
  overrides: Record<string, string>,
): Partial<Record<HudThemeVar, string>> {
  const merged: Partial<Record<HudThemeVar, string>> = {}
  const type = theme.types[typeName]
  if (type) Object.assign(merged, type.vars)
  const variation = variationName ? theme.variations[variationName] : undefined
  if (variation) {
    const base = theme.types[variation.base]
    if (base) Object.assign(merged, base.vars)
    Object.assign(merged, variation.vars)
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (VAR_SET.has(key) && typeof value === 'string') {
      merged[key as HudThemeVar] = value
    }
  }
  return merged
}

export function applyThemeClasses(
  element: HTMLElement,
  typeName: string,
  variationName: string,
): void {
  const doomed: string[] = []
  for (const name of element.classList) {
    if (name.startsWith('hud-type-') || name.startsWith('hud-var-')) doomed.push(name)
  }
  for (const name of doomed) element.classList.remove(name)
  if (typeName) element.classList.add(`hud-type-${typeName}`)
  if (variationName) element.classList.add(`hud-var-${variationName}`)
}

export function applyThemeVars(
  element: HTMLElement,
  vars: Partial<Record<HudThemeVar, string>>,
): void {
  for (const key of HUD_THEME_VARS) {
    element.style.removeProperty(key)
  }
  for (const [key, value] of Object.entries(vars)) {
    if (typeof value === 'string') element.style.setProperty(key, value)
  }
}

export function applyControlTheme(
  element: HTMLElement,
  theme: HudTheme,
  typeName: string,
  variationName: string,
  overrides: Record<string, string>,
): void {
  applyThemeClasses(element, typeName, variationName)
  applyThemeVars(element, mergeThemeVars(theme, typeName, variationName, overrides))
}
