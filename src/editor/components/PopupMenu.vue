<template>
  <div
    ref="root"
    class="menu-pop"
    role="menu"
    :style="{ left: `${left}px`, top: `${top}px` }"
    @keydown="onMenuKey"
  >
    <template v-for="(item, index) in items" :key="index">
      <div v-if="item.separator" class="menu-sep" role="separator" />
      <button
        v-else
        type="button"
        class="menu-item"
        role="menuitem"
        :class="{ disabled: item.disabled }"
        :disabled="item.disabled"
        :title="item.title"
        @click="choose(item, $event)"
      >
        <span class="menu-label">
          <span v-if="item.icon" class="kind-icon" :class="item.iconClass">
            <Icon :name="item.icon" />
          </span>
          <span>{{ item.label }}</span>
        </span>
        <span v-if="item.shortcut" class="shortcut">{{ item.shortcut }}</span>
      </button>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { nextTick, onMounted, ref } from 'vue'
import { useEditorStore, type MenuItem } from '../stores/editor'
import Icon from './icons/Icon.vue'

const props = defineProps<{
  x: number
  y: number
  alignStart: boolean
  items: MenuItem[]
}>()

const store = useEditorStore()
const root = ref<HTMLDivElement | null>(null)
const left = ref(props.x)
const top = ref(props.y + 4)

onMounted(() => {
  void nextTick(() => {
    const menu = root.value
    if (!menu) return
    const width = menu.offsetWidth
    const height = menu.offsetHeight
    const margin = 8
    const maxLeft = window.innerWidth - width - margin
    const aligned = props.alignStart ? props.x : Math.min(props.x, maxLeft)
    left.value = Math.max(margin, aligned)
    const below = props.y + 4
    const above = props.y - height - 4
    if (below + height <= window.innerHeight - margin) top.value = below
    else if (above >= margin) top.value = above
    else top.value = Math.max(margin, window.innerHeight - height - margin)
    menu.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus()
  })
})

function menuItems(): HTMLButtonElement[] {
  return [...(root.value?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [])]
}

function onMenuKey(event: KeyboardEvent): void {
  const buttons = menuItems()
  if (buttons.length === 0) return
  const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    event.stopPropagation()
  }
  if (event.key === 'ArrowDown') {
    const next = current < 0 ? 0 : (current + 1) % buttons.length
    buttons[next]?.focus()
  } else if (event.key === 'ArrowUp') {
    const next = current < 0 ? buttons.length - 1 : (current - 1 + buttons.length) % buttons.length
    buttons[next]?.focus()
  }
  else if (event.key === 'Home') buttons[0]?.focus()
  else if (event.key === 'End') buttons[buttons.length - 1]?.focus()
  else if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    store.closePopups()
  }
}

function choose(item: MenuItem, event: MouseEvent): void {
  event.stopPropagation()
  if (item.disabled || item.separator) return
  store.closePopups()
  item.action()
}
</script>
