<template>
  <div
    ref="root"
    class="editor"
    :class="{ distraction: store.distraction, 'bottom-collapsed': store.bottomCollapsed, 'layout-narrow': narrow }"
    :data-screen="store.screen"
    :style="styleVars()"
  >
    <TopBar />
    <div class="workspace">
      <aside class="docks left">
        <SceneDock />
        <div
          class="splitter h"
          @pointerdown="onSplit($event, 'y', (delta) => { metrics.files = clamp(metrics.files - delta, 90, 420) })"
        />
        <FileDock />
      </aside>
      <div
        class="splitter x"
        @pointerdown="onSplit($event, 'x', (delta) => { metrics.left = clamp(metrics.left + delta, 180, 520) })"
      />
      <div class="center">
        <div class="scene-tabs">
          <button type="button" class="scene-tab active" :title="store.scenePath">
            <Icon name="scene" /> {{ store.sceneLabel }}
          </button>
          <span class="spacer" />
          <button type="button" class="icon-btn distraction" title="Distraction Free Mode" @click="store.distraction = !store.distraction">
            <Icon name="expand" />
          </button>
        </div>
        <div class="center-body">
          <div class="stage">
            <Viewport />
            <div class="placeholder script-stage screen-script">
              <ScriptScreen />
            </div>
            <AssetLibrary />
          </div>
          <div
            class="splitter y"
            @pointerdown="onSplit($event, 'y', (delta) => { store.bottomCollapsed = false; metrics.bottom = clamp(metrics.bottom - delta, 120, 520) })"
          />
          <BottomPanel />
        </div>
      </div>
      <div
        class="splitter x"
        @pointerdown="onSplit($event, 'x', (delta) => { metrics.right = clamp(metrics.right - delta, 220, 560) })"
      />
      <aside class="docks right">
        <InspectorDock />
        <div
          class="splitter h"
          @pointerdown="onSplit($event, 'y', (delta) => { metrics.node = clamp(metrics.node - delta, 120, nodeMax()) })"
        />
        <NodeDock />
      </aside>
    </div>
    <PopupMenu
      v-if="store.popup"
      :x="store.popup.x"
      :y="store.popup.y"
      :align-start="store.popup.alignStart"
      :items="store.popup.items"
    />
    <SceneFileDialog />
    <ConnectSignalDialog />
    <CreateNodeDialog v-if="store.createOpen" :key="store.createNonce" />
    <CreateComponentDialog v-if="store.componentOpen" :key="store.componentNonce" />
    <ComponentWarning />
    <PhysicsBodiesWarning />
    <HelpDialog v-if="store.helpTopic" />
    <ProjectSettingsDialog v-if="store.projectSettingsOpen" />
  </div>
</template>

<script lang="ts" setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { readSettings, writePanelLayout } from '../projectFs'
import AssetLibrary from '../components/AssetLibrary.vue'
import BottomPanel from '../components/panels/BottomPanel.vue'
import ComponentWarning from '../components/ComponentWarning.vue'
import PhysicsBodiesWarning from '../components/PhysicsBodiesWarning.vue'
import CreateComponentDialog from '../components/dialogs/CreateComponentDialog.vue'
import CreateNodeDialog from '../components/dialogs/CreateNodeDialog.vue'
import FileDock from '../components/docks/FileDock.vue'
import HelpDialog from '../components/dialogs/HelpDialog.vue'
import ProjectSettingsDialog from '../components/dialogs/ProjectSettingsDialog.vue'
import Icon from '../components/icons/Icon.vue'
import ConnectSignalDialog from '../components/dialogs/ConnectSignalDialog.vue'
import InspectorDock from '../components/docks/InspectorDock.vue'
import NodeDock from '../components/docks/NodeDock.vue'
import PopupMenu from '../components/PopupMenu.vue'
import SceneDock from '../components/docks/SceneDock.vue'
import SceneFileDialog from '../components/dialogs/SceneFileDialog.vue'
import ScriptScreen from '../components/ScriptScreen.vue'
import TopBar from '../components/layout/TopBar.vue'
import Viewport from '../components/Viewport.vue'
import { useEditorStore } from '../stores/editor'
import '../editor.css'

const store = useEditorStore()
const root = ref<HTMLElement | null>(null)
const metrics = reactive({ ...readSettings().layout })
const MIN_VIEW_WIDTH = 360
const narrow = ref(isNarrow(window.innerWidth))
let layoutObserver: ResizeObserver | null = null

function isNarrow(width: number): boolean {
  return width < metrics.left + metrics.right + 10 + MIN_VIEW_WIDTH
}

function updateLayout(): void {
  const width = root.value?.clientWidth ?? window.innerWidth
  if (width < 1) return
  narrow.value = isNarrow(width)
}

function styleVars(): Record<string, string> {
  return {
    '--dock-left': `${metrics.left}px`,
    '--dock-right': `${metrics.right}px`,
    '--dock-bottom': `${metrics.bottom}px`,
    '--dock-files': `${metrics.files}px`,
    '--dock-node': `${metrics.node}px`,
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function saveLayout(): void {
  writePanelLayout({
    left: metrics.left,
    right: metrics.right,
    bottom: metrics.bottom,
    files: metrics.files,
    node: metrics.node,
  })
}

function nodeMax(): number {
  return Math.max(160, window.innerHeight - 180)
}

function onSplit(event: PointerEvent, axis: 'x' | 'y', apply: (delta: number) => void): void {
  if (event.button !== 0) return
  event.preventDefault()
  let last = axis === 'x' ? event.clientX : event.clientY
  const move = (ev: PointerEvent) => {
    if (axis === 'x' && narrow.value) return
    const now = axis === 'x' ? ev.clientX : ev.clientY
    apply(now - last)
    last = now
    updateLayout()
  }
  const up = () => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    document.body.style.cursor = ''
    saveLayout()
  }
  document.body.style.cursor = axis === 'x' ? 'col-resize' : 'row-resize'
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
}

function onKey(event: KeyboardEvent): void {
  store.onKeyDown(event)
}

function onPointer(event: PointerEvent): void {
  store.onPointerDown(event)
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('pointerdown', onPointer)
  if (root.value) {
    layoutObserver = new ResizeObserver(() => updateLayout())
    layoutObserver.observe(root.value)
  }
  updateLayout()
})

onBeforeUnmount(() => {
  layoutObserver?.disconnect()
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('pointerdown', onPointer)
})
</script>
