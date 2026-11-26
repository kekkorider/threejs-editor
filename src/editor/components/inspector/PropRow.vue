<template>
  <div ref="row" class="prop" @contextmenu="onContext">
    <label
      :id="labelId"
      class="prop-label"
      :class="{ scrub }"
      :for="singleId"
      :title="reset || insertKey ? 'Right-click for property actions' : undefined"
      @pointerdown="onPointer"
    >{{ label }}</label>
    <slot />
  </div>
</template>

<script lang="ts" setup>
import { onMounted, onUpdated, ref, useId } from 'vue'
import { bindScrub } from '../../lib/scrub'
import { useEditorStore } from '../../stores/editor'

const props = defineProps<{
  label: string
  scrub?: boolean
  reset?: () => void
  insertKey?: () => void
}>()
const emit = defineEmits<{ scrub: [delta: number] }>()
const store = useEditorStore()
const row = ref<HTMLElement | null>(null)
const labelId = useId()
const singleId = ref<string | undefined>(undefined)

function nameControls(): void {
  const root = row.value
  if (!root || !props.label) {
    singleId.value = undefined
    return
  }
  const controls = [...root.querySelectorAll<HTMLElement>('input, select, textarea')]
  if (controls.length === 1) {
    const control = controls[0]
    if (!control) return
    if (!control.id) control.id = `${labelId}-control`
    singleId.value = control.id
    return
  }
  singleId.value = undefined
  for (const control of controls) {
    if (control.getAttribute('aria-label') || control.getAttribute('aria-labelledby')) continue
    const axis = control.previousElementSibling?.textContent?.trim()
    const name = axis ? `${props.label} ${axis}` : props.label
    control.setAttribute('aria-label', name)
  }
}

onMounted(nameControls)
onUpdated(nameControls)

function onPointer(event: PointerEvent): void {
  if (!props.scrub) return
  event.preventDefault()
  bindScrub(event, (delta) => emit('scrub', delta))
}

function onContext(event: MouseEvent): void {
  if (!props.reset && !props.insertKey) return
  event.preventDefault()
  store.openPropertyMenu(event.clientX, event.clientY, {
    reset: props.reset,
    insertKey: props.insertKey,
  })
}
</script>
