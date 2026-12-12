<template>
  <Section
    v-if="node?.kind === 'Trail' && trail && sectionOn"
    title="Trail"
    section-key="trail"
    tone="sub component"
  >
    <PropRow v-if="rowOn('Enabled')" label="Enabled" :reset="() => store.resetTrail(node!.id, 'enabled')">
      <label class="check">
        <input
          type="checkbox"
          :checked="trail.settings.enabled"
          @change="edit('Enabled', (settings) => { settings.enabled = ($event.target as HTMLInputElement).checked })"
        />
      </label>
    </PropRow>
    <PropRow v-if="rowOn('Target')" label="Target" :reset="() => store.resetTrail(node!.id, 'targetPath')">
      <NodePathField
        :model-value="trail.settings.targetPath"
        @update:model-value="edit('Target', (settings) => { settings.targetPath = $event })"
      />
    </PropRow>
    <PropRow v-if="rowOn('Max Points')" label="Max Points" :reset="() => store.resetTrail(node!.id, 'maxPoints')">
      <input
        type="number"
        min="2"
        max="256"
        step="1"
        :value="trail.settings.maxPoints"
        @change="onNumber('Max Points', 'maxPoints', $event)"
      />
    </PropRow>
    <PropRow v-if="rowOn('Width')" label="Width" :reset="() => store.resetTrail(node!.id, 'width')">
      <input
        type="number"
        min="0.01"
        step="0.01"
        :value="formatNumber(trail.settings.width)"
        @change="onNumber('Width', 'width', $event)"
      />
    </PropRow>
    <PropRow v-if="rowOn('Min Distance')" label="Min Distance" :reset="() => store.resetTrail(node!.id, 'minDistance')">
      <input
        type="number"
        min="0"
        step="0.01"
        :value="formatNumber(trail.settings.minDistance)"
        @change="onNumber('Min Distance', 'minDistance', $event)"
      />
    </PropRow>
    <PropRow v-if="rowOn('Color')" label="Color" :reset="() => store.resetTrail(node!.id, 'color')">
      <input
        type="color"
        :value="trail.settings.color"
        @input="edit('Color', (settings) => { settings.color = ($event.target as HTMLInputElement).value })"
      />
    </PropRow>
  </Section>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { formatNumber } from '../../lib/format'
import type { TrailSettings } from '../../trailSettings'
import { useEditorStore } from '../../stores/editor'
import NodePathField from './NodePathField.vue'
import PropRow from './PropRow.vue'
import Section from './Section.vue'

const store = useEditorStore()
const node = computed(() => store.selected)
const trail = computed(() => node.value?.trail ?? null)
const query = computed(() => store.inspectorFilter.trim().toLowerCase())

const labels = ['Enabled', 'Target', 'Max Points', 'Width', 'Min Distance', 'Color']

const sectionOn = computed(() => {
  if (!query.value) return true
  if ('trail'.includes(query.value) || 'ribbon'.includes(query.value)) return true
  return labels.some((label) => label.toLowerCase().includes(query.value))
})

function rowOn(label: string): boolean {
  if (!query.value) return true
  if ('trail'.includes(query.value)) return true
  return label.toLowerCase().includes(query.value)
}

function edit(label: string, mutate: (settings: TrailSettings) => void): void {
  const current = node.value?.id
  if (!current) return
  store.editTrail(current, label, mutate)
}

function onNumber(label: string, key: keyof TrailSettings, event: Event): void {
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isFinite(value)) return
  edit(label, (settings) => {
    ;(settings as Record<string, unknown>)[key] = value
  })
}
</script>

<style scoped>
.check {
  display: inline-flex;
  align-items: center;
}
</style>
