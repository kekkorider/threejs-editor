<template>
  <Section
    v-if="node?.kind === 'GPUParticles' && particles && sectionOn"
    title="GPUParticles"
    section-key="gpu-particles"
    tone="sub component"
  >
    <PropRow v-if="rowOn('Emitting')" label="Emitting" :reset="() => store.resetParticles(node!.id, 'emitting')">
      <label class="check">
        <input
          type="checkbox"
          :checked="particles.settings.emitting"
          @change="edit('Emitting', (settings) => { settings.emitting = ($event.target as HTMLInputElement).checked })"
        />
      </label>
    </PropRow>
    <PropRow v-if="rowOn('Capacity')" label="Capacity" :reset="() => store.resetParticles(node!.id, 'capacity')">
      <input
        type="number"
        min="1"
        max="8192"
        step="1"
        :value="particles.settings.capacity"
        @change="onNumber('Capacity', 'capacity', $event)"
      />
    </PropRow>
    <PropRow v-if="rowOn('Lifetime')" label="Lifetime" :reset="() => store.resetParticles(node!.id, 'lifetime')">
      <input
        type="number"
        min="0.05"
        step="0.05"
        :value="formatNumber(particles.settings.lifetime)"
        @change="onNumber('Lifetime', 'lifetime', $event)"
      />
    </PropRow>
    <PropRow v-if="rowOn('Burst Count')" label="Burst Count" :reset="() => store.resetParticles(node!.id, 'burstCount')">
      <input
        type="number"
        min="0"
        step="1"
        :value="particles.settings.burstCount"
        @change="onNumber('Burst Count', 'burstCount', $event)"
      />
    </PropRow>
    <PropRow v-if="rowOn('Emit Interval')" label="Emit Interval" :reset="() => store.resetParticles(node!.id, 'emitInterval')">
      <input
        type="number"
        min="0.05"
        step="0.05"
        :value="formatNumber(particles.settings.emitInterval)"
        @change="onNumber('Emit Interval', 'emitInterval', $event)"
      />
    </PropRow>
    <PropRow v-if="rowOn('Speed')" label="Speed" :reset="() => store.resetParticles(node!.id, 'speed')">
      <input
        type="number"
        step="0.1"
        :value="formatNumber(particles.settings.speed)"
        @change="onNumber('Speed', 'speed', $event)"
      />
    </PropRow>
    <PropRow v-if="rowOn('Size')" label="Size" :reset="() => store.resetParticles(node!.id, 'size')">
      <input
        type="number"
        min="0.01"
        step="0.01"
        :value="formatNumber(particles.settings.size)"
        @change="onNumber('Size', 'size', $event)"
      />
    </PropRow>
    <PropRow v-if="rowOn('Color')" label="Color" :reset="() => store.resetParticles(node!.id, 'color')">
      <input
        type="color"
        :value="particles.settings.color"
        @input="edit('Color', (settings) => { settings.color = ($event.target as HTMLInputElement).value })"
      />
    </PropRow>
    <PropRow v-if="rowOn('Gravity')" label="Gravity" :reset="() => store.resetParticles(node!.id, 'gravity')">
      <div class="vec">
        <input
          type="number"
          step="0.1"
          :value="formatNumber(particles.settings.gravity[0])"
          @change="onGravity(0, $event)"
        />
        <input
          type="number"
          step="0.1"
          :value="formatNumber(particles.settings.gravity[1])"
          @change="onGravity(1, $event)"
        />
        <input
          type="number"
          step="0.1"
          :value="formatNumber(particles.settings.gravity[2])"
          @change="onGravity(2, $event)"
        />
      </div>
    </PropRow>
  </Section>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { formatNumber } from '../../lib/format'
import type { ParticlesSettings } from '../../particlesSettings'
import { useEditorStore } from '../../stores/editor'
import PropRow from './PropRow.vue'
import Section from './Section.vue'

const store = useEditorStore()
const node = computed(() => store.selected)
const particles = computed(() => node.value?.particles ?? null)
const query = computed(() => store.inspectorFilter.trim().toLowerCase())

const labels = ['Emitting', 'Capacity', 'Lifetime', 'Burst Count', 'Emit Interval', 'Speed', 'Size', 'Color', 'Gravity']

const sectionOn = computed(() => {
  if (!query.value) return true
  if ('particles'.includes(query.value) || 'gpu'.includes(query.value) || 'emitting'.includes(query.value)) return true
  return labels.some((label) => label.toLowerCase().includes(query.value))
})

function rowOn(label: string): boolean {
  if (!query.value) return true
  if ('particles'.includes(query.value) || 'gpu'.includes(query.value)) return true
  return label.toLowerCase().includes(query.value)
}

function edit(label: string, mutate: (settings: ParticlesSettings) => void): void {
  const current = node.value?.id
  if (!current) return
  store.editParticles(current, label, mutate)
}

function onNumber(label: string, key: keyof ParticlesSettings, event: Event): void {
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isFinite(value)) return
  edit(label, (settings) => {
    ;(settings as Record<string, unknown>)[key] = value
  })
}

function onGravity(axis: 0 | 1 | 2, event: Event): void {
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isFinite(value)) return
  edit('Gravity', (settings) => {
    settings.gravity[axis] = value
  })
}
</script>

<style scoped>
.vec {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  width: 100%;
}

.check {
  display: inline-flex;
  align-items: center;
}
</style>
