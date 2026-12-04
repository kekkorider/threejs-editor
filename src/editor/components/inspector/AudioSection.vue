<template>
  <Section
    v-if="node?.kind === 'AudioListener' && listenerOn"
    title="AudioListener"
    section-key="audio-listener"
    tone="sub audio"
  >
    <p class="hint">This node is the active ear in play mode. When missing, the runtime listener stays on the camera.</p>
  </Section>

  <Section v-if="node && audio && playerOn" title="AudioPlayer" section-key="audio-player" tone="sub audio">
    <PropRow v-if="rowOn('Stream')" label="Stream" :reset="() => store.resetAudio(node.id, 'stream')">
      <input
        type="text"
        :value="audio.settings.stream"
        placeholder="res://assets/demo.wav"
        @change="edit('Stream', (settings) => { settings.stream = ($event.target as HTMLInputElement).value.trim() })"
      />
    </PropRow>
    <PropRow v-if="rowOn('Bus')" label="Bus" :reset="() => store.resetAudio(node.id, 'bus')">
      <select :value="audio.settings.bus" @change="edit('Bus', (settings) => { settings.bus = ($event.target as HTMLSelectElement).value as AudioBusName })">
        <option value="music">music</option>
        <option value="ui">ui</option>
      </select>
    </PropRow>
    <PropRow v-if="rowOn('Autoplay')" label="Autoplay" :reset="() => store.resetAudio(node.id, 'autoplay')">
      <label class="check">
        <input type="checkbox" :checked="audio.settings.autoplay" @change="edit('Autoplay', (settings) => { settings.autoplay = ($event.target as HTMLInputElement).checked })" />
      </label>
    </PropRow>
    <PropRow v-if="rowOn('Volume')" label="Volume" :reset="() => store.resetAudio(node.id, 'volume')">
      <input
        type="number"
        min="0"
        max="1"
        step="0.05"
        :value="formatNumber(audio.settings.volume)"
        @change="onVolume($event)"
      />
    </PropRow>
    <PropRow v-if="rowOn('Loop')" label="Loop" :reset="() => store.resetAudio(node.id, 'loop')">
      <label class="check">
        <input type="checkbox" :checked="audio.settings.loop" @change="edit('Loop', (settings) => { settings.loop = ($event.target as HTMLInputElement).checked })" />
      </label>
    </PropRow>
    <PropRow v-if="rowOn('Playing')" label="Playing" :reset="() => store.resetAudio(node.id, 'playing')">
      <label class="check">
        <input type="checkbox" :checked="audio.settings.playing" @change="edit('Playing', (settings) => { settings.playing = ($event.target as HTMLInputElement).checked })" />
      </label>
    </PropRow>
  </Section>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { formatNumber } from '../../lib/format'
import type { AudioBusName, AudioSettings } from '../../audioSettings'
import { useEditorStore } from '../../stores/editor'
import PropRow from './PropRow.vue'
import Section from './Section.vue'

const store = useEditorStore()
const node = computed(() => store.selected)
const audio = computed(() => node.value?.audio ?? null)
const query = computed(() => store.inspectorFilter.trim().toLowerCase())

const labels = ['Stream', 'Bus', 'Autoplay', 'Volume', 'Loop', 'Playing']

const listenerOn = computed(() => {
  if (!query.value) return true
  return 'audio'.includes(query.value) || 'listener'.includes(query.value)
})

const playerOn = computed(() => {
  if (!audio.value) return false
  if (!query.value) return true
  if ('audio'.includes(query.value) || 'player'.includes(query.value)) return true
  return labels.some((label) => label.toLowerCase().includes(query.value))
})

function rowOn(label: string): boolean {
  if (!query.value) return true
  if ('audio'.includes(query.value) || 'player'.includes(query.value)) return true
  return label.toLowerCase().includes(query.value)
}

function edit(label: string, mutate: (settings: AudioSettings) => void): void {
  const current = node.value?.id
  if (!current) return
  store.editAudio(current, label, mutate)
}

function onVolume(event: Event): void {
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isFinite(value)) return
  edit('Volume', (settings) => {
    settings.volume = value
  })
}
</script>
