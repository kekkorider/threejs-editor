<template>
  <div class="import-inspector">
    <div class="node-head">
      <span class="kind-icon mesh">
        <Icon :name="icon" />
      </span>
      <input :value="fileName" disabled />
    </div>
    <div class="inherits">Import · {{ kind }}</div>
    <p class="hint">{{ path }}</p>

    <Section title="Import" section-key="import">
      <template v-if="draft.kind === 'model'">
        <PropRow label="Scale">
          <input v-model.number="draft.scale" type="number" min="0.001" step="0.1" />
        </PropRow>
      </template>
      <template v-else-if="draft.kind === 'texture'">
        <PropRow label="Mipmaps">
          <label class="check">
            <input v-model="draft.generateMipmaps" type="checkbox" />
            Generate
          </label>
        </PropRow>
        <PropRow label="Compression">
          <select v-model="draft.compressionHint">
            <option value="default">Default</option>
            <option value="gpu">GPU</option>
          </select>
        </PropRow>
      </template>
      <template v-else-if="draft.kind === 'audio'">
        <PropRow label="Loop">
          <label class="check">
            <input v-model="draft.loop" type="checkbox" />
            Enabled
          </label>
        </PropRow>
        <PropRow label="Volume">
          <input v-model.number="draft.volume" type="number" min="0" max="1" step="0.05" />
        </PropRow>
      </template>
    </Section>

    <div class="import-actions">
      <button type="button" class="btn" @click="apply">Apply</button>
      <button type="button" class="btn primary" @click="reimport">Reimport</button>
      <button v-if="kind === 'model' || kind === 'texture'" type="button" class="btn" @click="place">
        Place in Scene
      </button>
    </div>
    <p v-if="status" class="hint">{{ status }}</p>
  </div>
</template>

<script lang="ts" setup>
import { computed, reactive, ref, watch } from 'vue'
import {
  defaultImportSettings,
  importKindOf,
  readImportSettings,
  type ImportSettings,
} from '../../assetImport'
import { fileNameOf } from '../../projectFs'
import { useEditorStore } from '../../stores/editor'
import Icon from '../icons/Icon.vue'
import PropRow from './PropRow.vue'
import Section from './Section.vue'

const store = useEditorStore()
const status = ref('')

const path = computed(() => store.importTargetPath ?? '')
const kind = computed(() => importKindOf(path.value))
const fileName = computed(() => fileNameOf(path.value))
const icon = computed(() => {
  if (kind.value === 'texture') return 'mesh'
  if (kind.value === 'audio') return 'node'
  return 'scene'
})

const draft = reactive(defaultImportSettings('model') as ImportSettings)

watch(
  path,
  (next) => {
    status.value = ''
    if (!next) return
    const settings = readImportSettings(next) ?? defaultImportSettings(importKindOf(next) ?? 'model')
    Object.assign(draft, settings)
  },
  { immediate: true },
)

function apply(): void {
  if (!path.value) return
  store.applyImportSettings(path.value, { ...draft } as ImportSettings)
  status.value = 'Import settings saved.'
}

async function reimport(): Promise<void> {
  if (!path.value) return
  store.applyImportSettings(path.value, { ...draft } as ImportSettings)
  status.value = 'Reimporting…'
  await store.reimportAsset(path.value)
  status.value = 'Reimported.'
}

async function place(): Promise<void> {
  if (!path.value) return
  store.applyImportSettings(path.value, { ...draft } as ImportSettings)
  status.value = 'Placing…'
  const id = await store.placeImportedAsset(path.value)
  status.value = id ? 'Placed in the scene.' : 'Could not place this asset.'
}
</script>

<style scoped>
.import-inspector {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 0 12px;
}

.hint {
  margin: 0;
  color: var(--font-dim);
  font-size: 12px;
  word-break: break-all;
}

.import-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 0 10px;
}

.check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
