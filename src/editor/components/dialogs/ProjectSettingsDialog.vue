<template>
  <div class="modal-back" @pointerdown="onBackdrop">
    <div
      ref="dialogEl"
      class="dialog project-settings"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-settings-title"
      tabindex="-1"
    >
      <div class="dialog-title">
        <span id="project-settings-title">Project Settings</span>
        <span class="spacer" />
        <button type="button" class="icon-btn" aria-label="Close" @click="store.closeProjectSettings()">
          <Icon name="close" />
        </button>
      </div>
      <div class="dialog-detail project-settings-body">
        <section class="settings-section">
          <h3>General</h3>
          <PropRow label="Open Scene">
            <input type="text" :value="openPath" readonly />
          </PropRow>
        </section>

        <section class="settings-section">
          <h3>Preview Sun</h3>
          <PropRow label="Enabled">
            <label class="check">
              <input v-model="draft.preview.sunEnabled" type="checkbox" />
              Fill when the scene has no DirectionalLight
            </label>
          </PropRow>
          <PropRow label="Color">
            <input v-model="draft.preview.sun.color" type="color" />
          </PropRow>
          <PropRow label="Energy">
            <input v-model.number="draft.preview.sun.energy" type="number" min="0" max="16" step="0.05" />
          </PropRow>
          <PropRow label="Altitude">
            <input v-model.number="draft.preview.sun.altitude" type="number" min="-90" max="90" step="1" />
          </PropRow>
          <PropRow label="Azimuth">
            <input v-model.number="draft.preview.sun.azimuth" type="number" min="-180" max="180" step="1" />
          </PropRow>
          <PropRow label="Shadows">
            <label class="check">
              <input v-model="draft.preview.sun.shadows" type="checkbox" />
              Enabled
            </label>
          </PropRow>
        </section>

        <section class="settings-section">
          <h3>Preview Environment</h3>
          <PropRow label="Enabled">
            <label class="check">
              <input v-model="draft.preview.envEnabled" type="checkbox" />
              Fill when the scene has no WorldEnvironment
            </label>
          </PropRow>
          <PropRow label="Mode">
            <select v-model="draft.preview.environment.backgroundMode">
              <option value="color">Color</option>
              <option value="sky">Sky</option>
              <option value="canvas">Canvas</option>
            </select>
          </PropRow>
          <PropRow v-if="draft.preview.environment.backgroundMode === 'color'" label="Color">
            <input v-model="draft.preview.environment.backgroundColor" type="color" />
          </PropRow>
          <PropRow v-if="draft.preview.environment.backgroundMode !== 'canvas'" label="Energy">
            <input v-model.number="draft.preview.environment.backgroundEnergy" type="number" min="0" max="10" step="0.05" />
          </PropRow>
          <PropRow label="Ambient">
            <select v-model="draft.preview.environment.ambientSource">
              <option value="background">Background</option>
              <option value="disabled">Disabled</option>
              <option value="color">Color</option>
              <option value="sky">Sky</option>
            </select>
          </PropRow>
          <PropRow v-if="draft.preview.environment.ambientSource === 'color'" label="Amb. Color">
            <input v-model="draft.preview.environment.ambientColor" type="color" />
          </PropRow>
          <PropRow v-if="draft.preview.environment.ambientSource !== 'disabled'" label="Amb. Energy">
            <input v-model.number="draft.preview.environment.ambientEnergy" type="number" min="0" max="10" step="0.05" />
          </PropRow>
          <PropRow
            v-if="draft.preview.environment.ambientSource === 'color' || draft.preview.environment.ambientSource === 'background'"
            label="Sky Contrib"
          >
            <input v-model.number="draft.preview.environment.ambientSkyContribution" type="number" min="0" max="1" step="0.05" />
          </PropRow>
          <PropRow label="Shadows">
            <label class="check">
              <input v-model="draft.preview.environment.shadows" type="checkbox" />
              Enabled
            </label>
          </PropRow>
          <PropRow v-if="draft.preview.environment.shadows" label="Shadow Type">
            <select v-model="draft.preview.environment.shadowType">
              <option value="basic">Basic</option>
              <option value="pcf">PCF</option>
              <option value="vsm">VSM</option>
            </select>
          </PropRow>
        </section>

        <section class="settings-section">
          <h3>Global Groups</h3>
          <p class="hint">Project-wide groups stored in settings.json. Assign nodes in the Node dock.</p>
          <div v-if="draft.globalGroups.length === 0" class="hint">No global groups yet.</div>
          <div v-for="(group, index) in draft.globalGroups" :key="`${group.name}-${index}`" class="group-row">
            <input v-model="group.name" type="text" placeholder="Name" />
            <input v-model="group.description" type="text" placeholder="Description" />
            <button type="button" class="text-btn" @click="draft.globalGroups.splice(index, 1)">Remove</button>
          </div>
          <div class="group-add">
            <input v-model="newGroupName" type="text" placeholder="Group name" @keydown.enter.prevent="addGroup" />
            <input v-model="newGroupDescription" type="text" placeholder="Description" @keydown.enter.prevent="addGroup" />
            <button type="button" class="btn" @click="addGroup">Add</button>
          </div>
          <p v-if="groupDraftError" class="node-error">{{ groupDraftError }}</p>
        </section>

        <section class="settings-section">
          <h3>Physics</h3>
          <p class="hint">World gravity, layers, and solver settings stay in the Physics panel.</p>
          <button type="button" class="btn" @click="store.openPhysicsFromProjectSettings()">Open Physics Panel</button>
        </section>
      </div>
      <div class="dialog-actions">
        <span class="spacer" />
        <button type="button" class="btn" @click="store.closeProjectSettings()">Cancel</button>
        <button type="button" class="btn primary" @click="apply">Apply</button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { copyEnvironmentSettings } from '../../environment'
import { normalizeDescription, normalizeGroupName, type GroupRecord } from '../../groups'
import { readSettings } from '../../projectFs'
import {
  copyPreviewSunSettings,
  readPreviewSunEnvState,
  type PreviewSunEnvState,
} from '../../previewSunEnv'
import Icon from '../icons/Icon.vue'
import PropRow from '../inspector/PropRow.vue'
import { useEditorStore } from '../../stores/editor'

const store = useEditorStore()
const dialogEl = ref<HTMLElement | null>(null)
const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
const openPath = readSettings().openPath
const newGroupName = ref('')
const newGroupDescription = ref('')
const groupDraftError = ref('')

function copyPreview(state: PreviewSunEnvState): PreviewSunEnvState {
  return {
    sunEnabled: state.sunEnabled,
    envEnabled: state.envEnabled,
    sun: copyPreviewSunSettings(state.sun),
    environment: copyEnvironmentSettings(state.environment),
  }
}

const draft = reactive({
  preview: copyPreview(readPreviewSunEnvState()),
  globalGroups: readSettings().globalGroups.map((record): GroupRecord => ({
    name: record.name,
    description: record.description,
  })),
})

onMounted(() => {
  void nextTick(() => dialogEl.value?.focus())
})

onBeforeUnmount(() => {
  if (returnFocus?.isConnected) returnFocus.focus()
})

function addGroup(): void {
  const name = normalizeGroupName(newGroupName.value)
  if (!name) {
    groupDraftError.value = 'Use a letter first, then letters, digits, spaces, _ or -.'
    return
  }
  if (draft.globalGroups.some((group) => group.name === name)) {
    groupDraftError.value = `Group ${name} already exists in this draft.`
    return
  }
  draft.globalGroups.push({ name, description: normalizeDescription(newGroupDescription.value) })
  newGroupName.value = ''
  newGroupDescription.value = ''
  groupDraftError.value = ''
}

function apply(): void {
  groupDraftError.value = ''
  for (const group of draft.globalGroups) {
    if (!normalizeGroupName(group.name)) {
      groupDraftError.value = `Invalid group name: ${group.name || '(empty)'}`
      return
    }
  }
  store.applyProjectSettings({
    preview: copyPreview(draft.preview),
    globalGroups: draft.globalGroups.map((group) => ({
      name: normalizeGroupName(group.name)!,
      description: normalizeDescription(group.description),
    })),
  })
}

function onBackdrop(event: PointerEvent): void {
  if (event.target === event.currentTarget) store.closeProjectSettings()
}
</script>

<style scoped>
.project-settings {
  width: min(560px, calc(100vw - 48px));
  height: auto;
  max-height: min(720px, calc(100vh - 48px));
}

.project-settings-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow: auto;
  padding: 12px 14px;
}

.settings-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.settings-section h3 {
  margin: 0;
  font-size: 13px;
  font-weight: 650;
}

.hint {
  margin: 0;
  color: var(--font-dim);
  font-size: 12px;
}

.group-row,
.group-add {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr) auto;
  gap: 6px;
  align-items: center;
}

.node-error {
  margin: 0;
  color: var(--danger, #e35);
  font-size: 12px;
}

.check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
