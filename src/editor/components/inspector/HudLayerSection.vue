<template>
  <Section
    v-if="node?.kind === 'CanvasLayer' && control && sectionOn"
    title="CanvasLayer"
    section-key="canvas-layer"
    tone="sub component"
  >
    <PropRow v-if="rowOn('Layer')" label="Layer" :reset="() => store.resetControl(node!.id, 'layer')">
      <input
        type="number"
        step="1"
        :value="control.settings.layer"
        @change="onNumber('Layer', 'layer', $event)"
      />
    </PropRow>
    <PropRow v-if="rowOn('Theme')" label="Theme" :reset="() => store.resetControl(node!.id, 'themePath')">
      <ResourceSlot
        :path="control.settings.themePath"
        accept=".theme.json"
        @click="pickTheme"
        @drop-path="(path) => edit('Theme', (settings) => { settings.themePath = path })"
      />
    </PropRow>
  </Section>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import type { ControlSettings } from '../../controlSettings'
import { useEditorStore } from '../../stores/editor'
import PropRow from './PropRow.vue'
import ResourceSlot from './ResourceSlot.vue'
import Section from './Section.vue'

const store = useEditorStore()
const node = computed(() => store.selected)
const control = computed(() => node.value?.control ?? null)
const query = computed(() => store.inspectorFilter.trim().toLowerCase())

const labels = ['Layer', 'Theme']

const sectionOn = computed(() => {
  if (!query.value) return true
  if ('canvas'.includes(query.value) || 'hud'.includes(query.value) || 'theme'.includes(query.value)) return true
  return labels.some((label) => label.toLowerCase().includes(query.value))
})

function rowOn(label: string): boolean {
  if (!query.value) return true
  if ('canvas'.includes(query.value) || 'hud'.includes(query.value)) return true
  return label.toLowerCase().includes(query.value)
}

function edit(label: string, mutate: (settings: ControlSettings) => void): void {
  const current = node.value?.id
  if (!current) return
  store.editControl(current, label, mutate)
}

function onNumber(label: string, key: keyof ControlSettings, event: Event): void {
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isFinite(value)) return
  edit(label, (settings) => {
    ;(settings as Record<string, unknown>)[key] = value
  })
}

function pickTheme(): void {
  const path = window.prompt('Theme path (res://…theme.json)', control.value?.settings.themePath ?? 'res://themes/default.theme.json')
  if (path == null) return
  const trimmed = path.trim()
  edit('Theme', (settings) => {
    settings.themePath = trimmed.length > 0 ? trimmed : null
  })
}
</script>
