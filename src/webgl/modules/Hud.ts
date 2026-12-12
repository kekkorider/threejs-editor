import gsap from 'gsap'
import { ContextModule } from 'three-start'
import '../hud/hud.css'
import {
  applyControlTheme,
  copyHudTheme,
  defaultHudTheme,
  type HudTheme,
} from '../hud/theme'

export type HudAnchor =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'full'
  | 'center'

export type HudControlKind = 'Panel' | 'Label' | 'Button'

export interface HudControlSpec {
  id: string
  kind: HudControlKind
  visible: boolean
  text: string
  action: '' | 'mute'
  themeTypeVariation: string
  overrides: Record<string, string>
  anchor: HudAnchor
  offsetLeft: number
  offsetTop: number
  offsetRight: number
  offsetBottom: number
  children: HudControlSpec[]
}

export interface HudLayerSpec {
  id: string
  layer: number
  visible: boolean
  theme: HudTheme
  children: HudControlSpec[]
}

const INTERACTIVE_EVENTS = ['pointerdown', 'pointerup', 'click', 'wheel', 'keydown', 'keyup'] as const

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

export class HudModule extends ContextModule {
  readonly root = document.createElement('div')
  private chrome = document.createElement('div')
  private layersHost = document.createElement('div')
  private statusEl = document.createElement('div')
  private promptEl = document.createElement('div')
  private muteBtn = document.createElement('button')
  private statusText = ''
  private promptText = ''
  private muted = false
  private visible = true
  private interactive = false
  private fadeTween: gsap.core.Tween | null = null
  private theme = defaultHudTheme()
  private layerFingerprint = ''
  private stopInteractive = (event: Event) => {
    event.stopPropagation()
  }

  onAwake(): void {
    this.root.className = 'hud-root'
    this.root.setAttribute('data-hud-root', '1')
    this.root.setAttribute('aria-hidden', 'false')

    this.chrome.className = 'hud-chrome'
    this.statusEl.className = 'hud-status hud-type-Label'
    this.statusEl.dataset.hud = 'status'
    this.promptEl.className = 'hud-prompt hud-type-Label'
    this.promptEl.dataset.hud = 'prompt'
    this.muteBtn.type = 'button'
    this.muteBtn.className = 'hud-mute hud-interactive hud-type-Button hud-var-MuteButton'
    this.muteBtn.dataset.hud = 'mute'
    this.muteBtn.textContent = 'Mute'
    this.bindInteractive(this.muteBtn)
    this.muteBtn.addEventListener('click', () => {
      this.setMuted(!this.muted)
    })

    this.chrome.append(this.statusEl, this.promptEl, this.muteBtn)
    this.layersHost.className = 'hud-layers'
    this.root.append(this.chrome, this.layersHost)

    applyControlTheme(this.statusEl, this.theme, 'Label', '', {})
    applyControlTheme(this.promptEl, this.theme, 'Label', '', {})
    applyControlTheme(this.muteBtn, this.theme, 'Button', 'MuteButton', {})

    this.mountRoot()
    this.setInteractive(false)
    this.refreshMuteLabel()
  }

  onUpdate(): void {
    // Remount after canvas container moves between routes / editor remounts.
    if (!this.root.isConnected) this.mountRoot()
  }

  onDestroy(): void {
    this.fadeTween?.kill()
    this.fadeTween = null
    this.unbindInteractive(this.muteBtn)
    this.root.remove()
  }

  /** Enable clickable HUD controls (Play). Edit mode keeps layout preview without stealing input. */
  setInteractive(enabled: boolean): void {
    this.interactive = enabled
    this.root.dataset.interactive = enabled ? '1' : '0'
    this.applyInteractiveState(this.muteBtn, enabled)
    for (const button of this.layersHost.querySelectorAll<HTMLElement>('button.hud-type-Button')) {
      this.applyInteractiveState(button, enabled)
    }
  }

  setStatus(text: string): void {
    const next = text ?? ''
    if (next === this.statusText) return
    this.statusText = next
    this.statusEl.textContent = next
  }

  setPrompt(text: string): void {
    const next = text ?? ''
    if (next === this.promptText) return
    this.promptText = next
    this.promptEl.textContent = next
  }

  setMuted(muted: boolean): void {
    const next = !!muted
    if (next === this.muted) {
      this.refreshMuteLabel()
      return
    }
    this.muted = next
    this.ctx.modules.audio?.setMuted(next)
    this.refreshMuteLabel()
  }

  getMuted(): boolean {
    return this.muted
  }

  setVisible(visible: boolean): void {
    const next = !!visible
    if (next === this.visible) return
    this.visible = next
    this.fadeTween?.kill()
    this.root.setAttribute('aria-hidden', next ? 'false' : 'true')

    if (prefersReducedMotion()) {
      this.root.style.opacity = next ? '1' : '0'
      return
    }

    this.fadeTween = gsap.to(this.root, {
      opacity: next ? 1 : 0,
      duration: 0.2,
      ease: 'power2.out',
      onComplete: () => {
        this.fadeTween = null
      },
    })
  }

  applyTheme(theme: HudTheme | null): void {
    this.theme = theme ? copyHudTheme(theme) : defaultHudTheme()
    applyControlTheme(this.statusEl, this.theme, 'Label', '', {})
    applyControlTheme(this.promptEl, this.theme, 'Label', '', {})
    applyControlTheme(this.muteBtn, this.theme, 'Button', 'MuteButton', {})
  }

  /** Rebuild authored CanvasLayer trees. No-ops when the fingerprint is unchanged. */
  syncTree(layers: HudLayerSpec[]): void {
    const fingerprint = JSON.stringify(layers)
    if (fingerprint === this.layerFingerprint) return
    this.layerFingerprint = fingerprint
    this.layersHost.replaceChildren()

    const ordered = [...layers].sort((a, b) => a.layer - b.layer)
    for (const layer of ordered) {
      if (!layer.visible) continue
      const host = document.createElement('div')
      host.className = 'hud-layer'
      host.dataset.layerId = layer.id
      host.style.zIndex = String(10 + layer.layer)
      for (const child of layer.children) {
        const node = this.buildControl(child, layer.theme)
        if (node) host.append(node)
      }
      this.layersHost.append(host)
    }
  }

  clearTree(): void {
    this.layerFingerprint = ''
    this.layersHost.replaceChildren()
  }

  private mountRoot(): void {
    const container = this.ctx.canvasContainer
    if (!container) return
    const style = getComputedStyle(container)
    if (style.position === 'static') container.style.position = 'relative'
    if (!this.root.isConnected) container.append(this.root)
  }

  private refreshMuteLabel(): void {
    this.muteBtn.textContent = this.muted ? 'Unmute' : 'Mute'
    this.muteBtn.setAttribute('aria-pressed', this.muted ? 'true' : 'false')
  }

  private bindInteractive(element: HTMLElement): void {
    for (const type of INTERACTIVE_EVENTS) {
      element.addEventListener(type, this.stopInteractive)
    }
  }

  private unbindInteractive(element: HTMLElement): void {
    for (const type of INTERACTIVE_EVENTS) {
      element.removeEventListener(type, this.stopInteractive)
    }
  }

  private applyInteractiveState(element: HTMLElement, enabled: boolean): void {
    if (enabled) {
      element.classList.add('hud-interactive')
      element.style.pointerEvents = 'auto'
    } else {
      element.classList.remove('hud-interactive')
      element.style.pointerEvents = 'none'
    }
  }

  private buildControl(spec: HudControlSpec, theme: HudTheme): HTMLElement | null {
    if (!spec.visible) return null

    let element: HTMLElement
    if (spec.kind === 'Button') {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = spec.text
      this.bindInteractive(button)
      this.applyInteractiveState(button, this.interactive)
      if (spec.action === 'mute') {
        button.addEventListener('click', () => {
          this.setMuted(!this.muted)
        })
      }
      element = button
    } else if (spec.kind === 'Label') {
      element = document.createElement('div')
      element.textContent = spec.text
    } else {
      element = document.createElement('div')
    }

    element.dataset.controlId = spec.id
    applyControlTheme(element, theme, spec.kind, spec.themeTypeVariation, spec.overrides)
    this.applyAnchor(element, spec)

    for (const child of spec.children) {
      const node = this.buildControl(child, theme)
      if (node) element.append(node)
    }
    return element
  }

  private applyAnchor(element: HTMLElement, spec: HudControlSpec): void {
    element.classList.add(`hud-anchor-${spec.anchor}`)
    if (spec.anchor === 'full') {
      element.style.top = `${spec.offsetTop}px`
      element.style.right = `${spec.offsetRight}px`
      element.style.bottom = `${spec.offsetBottom}px`
      element.style.left = `${spec.offsetLeft}px`
      return
    }
    if (spec.anchor === 'center') {
      element.style.marginLeft = `${spec.offsetLeft - spec.offsetRight}px`
      element.style.marginTop = `${spec.offsetTop - spec.offsetBottom}px`
      return
    }
    if (spec.anchor.includes('top')) element.style.top = `${spec.offsetTop}px`
    if (spec.anchor.includes('bottom')) element.style.bottom = `${spec.offsetBottom}px`
    if (spec.anchor.includes('left')) element.style.left = `${spec.offsetLeft}px`
    if (spec.anchor.includes('right')) element.style.right = `${spec.offsetRight}px`
  }
}
