<template>
  <Section
    v-if="isControl && control && sectionOn"
    :title="node!.kind"
    section-key="hud-control"
    tone="sub component"
  >
    <PropRow
      v-if="rowOn('Text') && showsText"
      label="Text"
      :reset="() => store.resetControl(node!.id, 'text')"
    >
      <input
        type="text"
        :value="control.settings.text"
        @change="edit('Text', (settings) => { settings.text = ($event.target as HTMLInputElement).value })"
      />
    </PropRow>
    <PropRow
      v-if="rowOn('Action') && node?.kind === 'Button'"
      label="Action"
      :reset="() => store.resetControl(node!.id, 'action')"
    >
      <select
        :value="control.settings.action"
        @change="edit('Action', (settings) => { settings.action = ($event.target as HTMLSelectElement).value as '' | 'mute' })"
      >
        <option value="">(none)</option>
        <option value="mute">mute</option>
      </select>
    </PropRow>
    <PropRow
      v-if="rowOn('Variation')"
      label="Theme Type Variation"
      :reset="() => store.resetControl(node!.id, 'themeTypeVariation')"
    >
      <input
        type="text"
        :value="control.settings.themeTypeVariation"
        placeholder="Header, MuteButton…"
        @change="edit('Variation', (settings) => { settings.themeTypeVariation = ($event.target as HTMLInputElement).value.trim() })"
      />
    </PropRow>
    <PropRow
      v-if="rowOn('Anchor')"
      label="Anchor"
      :reset="() => store.resetControl(node!.id, 'anchor')"
    >
      <select
        :value="control.settings.anchor"
        @change="edit('Anchor', (settings) => { settings.anchor = ($event.target as HTMLSelectElement).value as ControlSettings['anchor'] })"
      >
        <option value="top-left">top-left</option>
        <option value="top-right">top-right</option>
        <option value="bottom-left">bottom-left</option>
        <option value="bottom-right">bottom-right</option>
        <option value="center">center</option>
        <option value="full">full</option>
      </select>
    </PropRow>
    <PropRow v-if="rowOn('Offset Left')" label="Offset Left" :reset="() => store.resetControl(node!.id, 'offsetLeft')">
      <input type="number" step="1" :value="control.settings.offsetLeft" @change="onNumber('Offset Left', 'offsetLeft', $event)" />
    </PropRow>
    <PropRow v-if="rowOn('Offset Top')" label="Offset Top" :reset="() => store.resetControl(node!.id, 'offsetTop')">
      <input type="number" step="1" :value="control.settings.offsetTop" @change="onNumber('Offset Top', 'offsetTop', $event)" />
    </PropRow>
    <PropRow v-if="rowOn('Offset Right')" label="Offset Right" :reset="() => store.resetControl(node!.id, 'offsetRight')">
      <input type="number" step="1" :value="control.settings.offsetRight" @change="onNumber('Offset Right', 'offsetRight', $event)" />
    </PropRow>
    <PropRow v-if="rowOn('Offset Bottom')" label="Offset Bottom" :reset="() => store.resetControl(node!.id, 'offsetBottom')">
      <input type="number" step="1" :value="control.settings.offsetBottom" @change="onNumber('Offset Bottom', 'offsetBottom', $event)" />
    </PropRow>
    <PropRow
      v-if="rowOn('Font Color')"
      label="Font Color"
      :reset="() => clearOverride('--hud-font-color')"
    >
      <input
        type="color"
        :value="overrideColor('--hud-font-color', '#f2f2f2')"
        @input="setOverride('--hud-font-color', ($event.target as HTMLInputElement).value)"
      />
    </PropRow>
  </Section>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import type { ControlSettings } from '../../controlSettings'
import { useEditorStore } from '../../stores/editor'
import PropRow from './PropRow.vue'
import Section from './Section.vue'

const store = useEditorStore()
const node = computed(() => store.selected)
const control = computed(() => node.value?.control ?? null)
const query = computed(() => store.inspectorFilter.trim().toLowerCase())
const isControl = computed(() => {
  const kind = node.value?.kind
  return kind === 'Panel' || kind === 'Label' || kind === 'Button'
})
const showsText = computed(() => node.value?.kind === 'Label' || node.value?.kind === 'Button')

const labels = [
  'Text',
  'Action',
  'Variation',
  'Anchor',
  'Offset Left',
  'Offset Top',
  'Offset Right',
  'Offset Bottom',
  'Font Color',
]

const sectionOn = computed(() => {
  if (!query.value) return true
  if ('hud'.includes(query.value) || 'control'.includes(query.value) || 'theme'.includes(query.value)) return true
  return labels.some((label) => label.toLowerCase().includes(query.value))
})

function rowOn(label: string): boolean {
  if (!query.value) return true
  if ('hud'.includes(query.value) || 'control'.includes(query.value)) return true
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

function overrideColor(key: string, fallback: string): string {
  const value = control.value?.settings.overrides[key]
  return typeof value === 'string' && value.startsWith('#') ? value : fallback
}

function setOverride(key: string, value: string): void {
  edit('Override', (settings) => {
    settings.overrides = { ...settings.overrides, [key]: value }
  })
}

function clearOverride(key: string): void {
  edit('Override', (settings) => {
    const next = { ...settings.overrides }
    delete next[key]
    settings.overrides = next
  })
}
</script>
