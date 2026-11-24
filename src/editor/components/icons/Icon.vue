<template>
  <span class="ico-wrap" v-html="markup" />
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { icon } from './icons'

const props = defineProps<{ name: string }>()
const markup = computed(() => icon(props.name))
</script>

<style scoped>
.ico-wrap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 0;
}
.ico-wrap :deep(.ico) {
  display: block;
}
</style>
