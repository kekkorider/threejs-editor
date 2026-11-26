<template>
  <div class="animation-panel">
    <div v-if="!view" class="empty-note">
      Select a node with an AnimationPlayer to scrub time and edit clips.
    </div>
    <template v-else>
      <div class="animation-bar">
        <span class="animation-label">{{ view.nodeName }}</span>
        <label class="animation-check">
          <input type="checkbox" :checked="view.playing" @change="onPlaying($event)" />
          Playing
        </label>
        <label class="animation-check">
          <input type="checkbox" :checked="view.loop" @change="onLoop($event)" />
          Loop
        </label>
        <label v-if="view.clipNames.length" class="animation-clip">
          Clip
          <select :value="view.clip" @change="onClip($event)">
            <option v-for="name in view.clipNames" :key="name" :value="name">{{ name }}</option>
          </select>
        </label>
        <span class="animation-meta">{{ view.trackSummary }}</span>
      </div>
      <div class="animation-scrub">
        <span class="animation-time">{{ formatTime(view.time) }}</span>
        <input
          class="animation-slider"
          type="range"
          min="0"
          :max="view.duration"
          :step="0.01"
          :value="view.time"
          @input="onScrub($event)"
        />
        <span class="animation-time">{{ formatTime(view.duration) }}</span>
        <input
          class="animation-time-input"
          type="number"
          min="0"
          step="0.01"
          :value="view.time"
          @change="onTimeInput($event)"
        />
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useEditorStore } from '../../stores/editor'

const store = useEditorStore()
const view = computed(() => store.animationPanelView)

function formatTime(value: number): string {
  return value.toFixed(2)
}

function onScrub(event: Event): void {
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isFinite(value) || !view.value) return
  store.setAnimationTime(view.value.nodeId, value, true)
}

function onTimeInput(event: Event): void {
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isFinite(value) || !view.value) return
  store.setAnimationTime(view.value.nodeId, value, true)
}

function onPlaying(event: Event): void {
  if (!view.value) return
  store.setAnimationPlaying(view.value.nodeId, (event.target as HTMLInputElement).checked)
}

function onLoop(event: Event): void {
  if (!view.value) return
  store.setAnimationLoop(view.value.nodeId, (event.target as HTMLInputElement).checked)
}

function onClip(event: Event): void {
  if (!view.value) return
  store.setAnimationClip(view.value.nodeId, (event.target as HTMLSelectElement).value)
}
</script>

<style scoped>
.animation-panel {
  display: none;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  gap: 8px;
  padding: 8px 12px 12px;
  overflow: auto;
}

.empty-note {
  color: var(--font-dim);
  font-size: 12px;
  padding: 6px 0;
}

.animation-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  flex: none;
}

.animation-label {
  font-weight: 600;
  color: var(--font);
}

.animation-check,
.animation-clip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--font-dim);
  font-size: 12px;
}

.animation-clip select {
  min-width: 120px;
}

.animation-meta {
  color: var(--font-dim);
  font-size: 11px;
}

.animation-scrub {
  display: grid;
  grid-template-columns: 48px 1fr 48px 72px;
  gap: 8px;
  align-items: center;
}

.animation-time {
  color: var(--font-dim);
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  text-align: center;
}

.animation-slider {
  width: 100%;
  accent-color: var(--accent);
}

.animation-time-input {
  width: 100%;
}
</style>
