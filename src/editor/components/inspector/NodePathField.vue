<template>
  <div class="node-path">
    <select :value="modelValue || ''" @change="onChange">
      <option value="">(self)</option>
      <option v-for="entry in paths" :key="entry.path" :value="entry.path">
        {{ entry.path }}
      </option>
    </select>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useEditorStore } from '../../stores/editor'

const props = defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const store = useEditorStore()
const paths = computed(() => store.sceneNodePaths())

function onChange(event: Event): void {
  emit('update:modelValue', (event.target as HTMLSelectElement).value)
}
</script>

<style scoped>
.node-path {
  display: flex;
  min-width: 0;
  flex: 1;
}

.node-path select {
  width: 100%;
  min-width: 0;
}
</style>
