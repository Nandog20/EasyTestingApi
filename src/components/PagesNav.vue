<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  pages: { id: string; name: string }[]
  activeId: string
}>()

const emit = defineEmits<{
  select: [id: string]
  create: []
  rename: [id: string, name: string]
  duplicate: [id: string]
  remove: [id: string]
  clearAll: []
}>()

/** Borrador local del nombre de la página activa (se confirma al salir del input o con Enter). */
const nameDraft = ref('')

watch(
  () => props.activeId,
  () => {
    nameDraft.value = props.pages.find((page) => page.id === props.activeId)?.name ?? ''
  },
  { immediate: true },
)

function commitRename() {
  const page = props.pages.find((item) => item.id === props.activeId)
  const clean = nameDraft.value.trim()

  if (clean === '') {
    // Nombre vacío: se revierte al anterior.
    nameDraft.value = page?.name ?? ''
    return
  }
  if (page !== undefined && clean !== page.name) emit('rename', props.activeId, clean)
}

/** Indica si el borrador tiene un nombre distinto al actual (para habilitar el botón). */
const canRename = computed(() => {
  const page = props.pages.find((item) => item.id === props.activeId)
  const clean = nameDraft.value.trim()
  return clean !== '' && page !== undefined && clean !== page.name
})

function removeActive() {
  const page = props.pages.find((item) => item.id === props.activeId)
  const name = page?.name ?? 'esta página'
  if (window.confirm(`¿Eliminar la página «${name}»? Esta acción no se puede deshacer.`)) {
    emit('remove', props.activeId)
  }
}

/** Borra todas las páginas y todo lo guardado, dejando una página vacía. */
function clearAll() {
  if (
    window.confirm(
      '¿Eliminar TODAS las páginas? Se borrará todo lo guardado (JSON, formularios y checkboxes) y no se puede deshacer.',
    )
  ) {
    emit('clearAll')
  }
}
</script>

<template>
  <nav class="pages" aria-label="Páginas">
    <div class="pages__head">
      <span class="pages__title">Páginas</span>
      <span class="pages__count">({{ pages.length }})</span>
      <span class="pages__hint">Cada página guarda su JSON, su formulario y sus checkboxes.</span>
    </div>

    <div class="pages__tabs" role="tablist" aria-label="Lista de páginas">
      <button
        v-for="page in pages"
        :key="page.id"
        type="button"
        role="tab"
        class="pages__tab"
        :class="{ 'pages__tab--active': page.id === activeId }"
        :aria-selected="page.id === activeId"
        @click="emit('select', page.id)"
      >
        {{ page.name }}
      </button>

      <button
        type="button"
        class="pages__tab pages__tab--add"
        title="Crea una página nueva con su propio JSON y formulario"
        @click="emit('create')"
      >
        + Nueva
      </button>

      <button
        type="button"
        class="pages__tab pages__tab--danger"
        title="Elimina todas las páginas y todo lo guardado en este navegador"
        @click="clearAll"
      >
        Eliminar todo
      </button>
    </div>

    <div class="pages__rename">
      <label class="pages__rename-label" for="page-name">Nombre de la página</label>
      <input
        id="page-name"
        v-model="nameDraft"
        class="pages__rename-input"
        type="text"
        maxlength="80"
        placeholder="Ej.: GET /usuarios"
        title="Ponle un nombre que identifique el endpoint de esta página"
        @blur="commitRename"
        @keydown.enter="commitRename"
      />
      <button
        type="button"
        class="pages__rename-button"
        :disabled="!canRename"
        :title="canRename ? 'Guarda el nuevo nombre de la página' : 'Escribe un nombre nuevo para cambiarlo'"
        @click="commitRename"
      >
        Cambiar nombre
      </button>
      <span class="pages__rename-hint">Identifica el endpoint de la página activa.</span>
    </div>

    <div class="pages__editor">
      <button
        type="button"
        class="pages__action"
        title="Crea una copia de la página activa (JSON, formulario y checkboxes)"
        @click="emit('duplicate', activeId)"
      >
        Duplicar página
      </button>
      <button
        type="button"
        class="pages__action pages__action--danger"
        :disabled="pages.length <= 1"
        :title="pages.length <= 1 ? 'Debe haber al menos una página.' : undefined"
        @click="removeActive"
      >
        Eliminar página
      </button>
    </div>
  </nav>
</template>

<style scoped>
.pages {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 1.25rem;
  padding: 0.85rem;
  border: 1px solid var(--color-border, #d9dee5);
  border-radius: 10px;
  background: #fff;
}

.pages__head {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  align-items: baseline;
}

.pages__title {
  font-size: 0.9rem;
  font-weight: 700;
}

.pages__count {
  color: var(--color-muted, #5b6675);
  font-size: 0.85rem;
}

.pages__hint {
  color: var(--color-muted, #5b6675);
  font-size: 0.8rem;
}

.pages__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.pages__tab {
  padding: 0.4rem 0.85rem;
  border: 1px solid var(--color-border, #d9dee5);
  border-radius: 999px;
  background: #f8fafc;
  color: #1f2933;
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
}

.pages__tab:hover {
  border-color: var(--color-accent, #2563eb);
  color: var(--color-accent, #2563eb);
}

.pages__tab--active {
  border-color: var(--color-accent, #2563eb);
  background: var(--color-accent, #2563eb);
  color: #fff;
}

.pages__tab--active:hover {
  background: #1d4ed8;
  color: #fff;
}

.pages__tab--add {
  border-style: dashed;
  background: #fff;
  color: var(--color-muted, #5b6675);
}

.pages__tab--add:hover {
  color: var(--color-accent, #2563eb);
}

.pages__tab--danger {
  border-style: dashed;
  border-color: #fca5a5;
  background: #fff;
  color: #b91c1c;
}

.pages__tab--danger:hover {
  border-color: #dc2626;
  background: #fef2f2;
  color: #b91c1c;
}

.pages__rename {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.pages__rename-label {
  font-size: 0.85rem;
  font-weight: 600;
}

.pages__rename-input {
  flex: 1 1 220px;
  min-width: 0;
  padding: 0.45rem 0.65rem;
  border: 1px solid var(--color-border, #d9dee5);
  border-radius: 8px;
  background: #fff;
  color: #1f2933;
  font-size: 0.88rem;
  font-family: inherit;
}

.pages__rename-input:focus {
  outline: 2px solid var(--color-accent, #2563eb);
  outline-offset: 1px;
  border-color: var(--color-accent, #2563eb);
}

.pages__rename-hint {
  color: var(--color-muted, #5b6675);
  font-size: 0.8rem;
}

.pages__rename-button {
  padding: 0.45rem 0.85rem;
  border: none;
  border-radius: 8px;
  background: var(--color-accent, #2563eb);
  color: #fff;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.pages__rename-button:hover:not(:disabled) {
  background: #1d4ed8;
}

.pages__rename-button:disabled {
  background: #94a3b8;
  cursor: not-allowed;
}

.pages__editor {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.pages__action {
  padding: 0.45rem 0.85rem;
  border: 1px solid var(--color-border, #d9dee5);
  border-radius: 8px;
  background: #fff;
  color: #1f2933;
  font-size: 0.85rem;
  cursor: pointer;
}

.pages__action:hover:not(:disabled) {
  border-color: var(--color-accent, #2563eb);
  color: var(--color-accent, #2563eb);
}

.pages__action--danger:hover:not(:disabled) {
  border-color: #dc2626;
  color: #b91c1c;
}

.pages__action:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
