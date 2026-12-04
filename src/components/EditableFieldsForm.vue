<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FieldType, LeafField } from '../types'
import FieldRow from './FieldRow.vue'

const props = withDefaults(
  defineProps<{
    fields: LeafField[]
    tokenField: string | null
    errors?: Record<string, string>
  }>(),
  { errors: () => ({}) },
)

const emit = defineEmits<{
  'update:tokenField': [label: string | null]
}>()

/** Campos que pueden participar: todos menos el campo del token (su check está deshabilitado). */
const participableFields = computed(() =>
  props.fields.filter((field) => field.label !== props.tokenField),
)

const participatingCount = computed(
  () => participableFields.value.filter((field) => field.participates).length,
)

/** true cuando todos los campos participantes están marcados. */
const allParticipates = computed(
  () =>
    participableFields.value.length > 0 &&
    participatingCount.value === participableFields.value.length,
)

/** true cuando hay algunos marcados pero no todos (para el estado indeterminado). */
const someParticipates = computed(
  () => participatingCount.value > 0 && !allParticipates.value,
)

const selectAllInput = ref<HTMLInputElement | null>(null)

// Sincroniza el estado visual (marcado / indeterminado) del check superior.
watch(
  [allParticipates, someParticipates],
  () => {
    const input = selectAllInput.value
    if (input !== null) input.indeterminate = someParticipates.value
  },
  { immediate: true },
)

function toggleAllParticipates(event: Event) {
  const checked = (event.target as HTMLInputElement).checked
  for (const field of participableFields.value) {
    field.participates = checked
  }
}

function setValue(field: LeafField, value: string) {
  field.value = value
}

function setType(field: LeafField, type: FieldType) {
  field.type = type
}

function setParticipates(field: LeafField, participates: boolean) {
  field.participates = participates
}

function setToken(label: string | null) {
  emit('update:tokenField', label)
}
</script>

<template>
  <div class="fields">
    <div
      class="fields__toolbar"
      role="group"
      aria-label="Seleccionar todos los campos que participan en el token"
    >
      <span class="fields__toolbar-label">
        Seleccionar todos
        <span class="fields__count">({{ participatingCount }}/{{ participableFields.length }})</span>
      </span>

      <label
        class="fields__check"
        :class="{ 'fields__check--disabled': participableFields.length === 0 }"
        title="Marca o desmarca «Participa en el token» en todos los campos (excepto el campo del token)."
      >
        <input
          ref="selectAllInput"
          type="checkbox"
          :checked="allParticipates"
          :disabled="participableFields.length === 0"
          @change="toggleAllParticipates"
        />
        <span>Participa en el token</span>
      </label>
    </div>

    <FieldRow
      v-for="field in fields"
      :key="field.label"
      :field="field"
      :is-token-field="tokenField === field.label"
      :error="errors[field.label]"
      @updateValue="setValue(field, $event)"
      @updateType="setType(field, $event)"
      @updateParticipates="setParticipates(field, $event)"
      @setToken="setToken($event)"
    />

    <p class="fields__note">
      El orden de los campos es el del JSON original: es el orden que se usará para calcular el
      token.
    </p>
  </div>
</template>

<style scoped>
.fields {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  overflow-x: auto;
}

.fields__toolbar {
  display: grid;
  grid-template-columns:
    var(--row-grid, minmax(140px, 1fr) minmax(200px, 1.6fr) 115px auto auto);
  gap: 0.75rem;
  align-items: center;
  padding: 0.6rem 0.75rem;
  border: 1px dashed var(--color-border, #d9dee5);
  border-radius: 8px;
  background: #f8fafc;
}

.fields__toolbar-label {
  grid-column: 1 / 5;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-muted, #5b6675);
}

.fields__count {
  font-weight: 400;
}

.fields__check {
  display: inline-flex;
  gap: 0.4rem;
  align-items: center;
  white-space: nowrap;
  font-size: 0.85rem;
  cursor: pointer;
  user-select: none;
}

.fields__check input {
  width: 1rem;
  height: 1rem;
  margin: 0;
  accent-color: var(--color-accent, #2563eb);
  cursor: pointer;
}

.fields__check--disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.fields__check--disabled input {
  cursor: not-allowed;
}

.fields__note {
  margin: 0.5rem 0 0;
  color: var(--color-muted, #5b6675);
  font-size: 0.85rem;
}
</style>
