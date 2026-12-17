import { computed, ref, watch } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import type { FieldType, LeafField, PageState } from '../types'

/** Clave de localStorage donde vive todo el estado de páginas. */
const STORAGE_KEY = 'easytestingapi:pages:v1'

/** Retraso de la escritura en localStorage (evita escribir en cada tecla). */
const SAVE_DELAY_MS = 200

/** Versión del esquema guardado, para futuras migraciones. */
const STORED_VERSION = 1

interface StoredState {
  version: number
  activeId: string
  pages: PageState[]
}

const FIELD_TYPES: readonly FieldType[] = [
  'string',
  'int',
  'double',
  'decimal',
  'bool',
  'date',
  'datetime',
  'array',
  'object',
  'null',
]

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function createId(): string {
  return `page-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Crea una página vacía (sin JSON ni formulario). */
function createEmptyPage(name: string): PageState {
  return {
    id: createId(),
    name,
    jsonText: '',
    original: null,
    fields: [],
    tokenField: null,
    parseError: '',
    isParsed: false,
    output: null,
  }
}

/** Normaliza un campo leído de localStorage; null si no tiene forma válida. */
function normalizeField(value: unknown): LeafField | null {
  if (!isPlainObject(value)) return null
  if (!Array.isArray(value.path)) return null
  const path = value.path.filter((item): item is string => typeof item === 'string')
  if (path.length === 0) return null

  const type = FIELD_TYPES.find((item) => item === value.type)
  return {
    path,
    label: typeof value.label === 'string' ? value.label : path.join('.'),
    value: typeof value.value === 'string' ? value.value : '',
    type: type ?? 'string',
    participates: value.participates === true,
  }
}

/** Normaliza una página leída de localStorage; null si no tiene forma válida. */
function normalizePage(value: unknown, index: number): PageState | null {
  if (!isPlainObject(value)) return null

  const storedName = typeof value.name === 'string' ? value.name.trim() : ''
  const page = createEmptyPage(storedName === '' ? `Página ${index + 1}` : storedName)

  if (typeof value.id === 'string' && value.id !== '') page.id = value.id
  if (typeof value.jsonText === 'string') page.jsonText = value.jsonText
  if (isPlainObject(value.original)) page.original = value.original
  if (typeof value.parseError === 'string') page.parseError = value.parseError
  if (typeof value.output === 'string') page.output = value.output
  if (Array.isArray(value.fields)) {
    page.fields = value.fields
      .map(normalizeField)
      .filter((field): field is LeafField => field !== null)
  }
  if (typeof value.tokenField === 'string') page.tokenField = value.tokenField

  // Coherencia: el formulario solo existe si hay JSON original y campos.
  if (page.original === null || page.fields.length === 0) {
    page.isParsed = false
    page.fields = []
    page.tokenField = null
    page.output = null
  } else {
    page.isParsed = value.isParsed !== false
  }

  // El campo del token debe existir y es siempre de tipo string.
  const tokenField = page.fields.find((field) => field.label === page.tokenField)
  if (tokenField === undefined) {
    page.tokenField = null
  } else {
    tokenField.type = 'string'
  }

  return page
}

/** Carga el estado desde localStorage; devuelve un estado por defecto si falla. */
function loadState(): StoredState {
  const fallback = (): StoredState => {
    const page = createEmptyPage('Página 1')
    return { version: STORED_VERSION, activeId: page.id, pages: [page] }
  }

  let raw: string | null = null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    return fallback()
  }
  if (raw === null) return fallback()

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isPlainObject(parsed) || !Array.isArray(parsed.pages)) return fallback()

    const pages = parsed.pages
      .map(normalizePage)
      .filter((page): page is PageState => page !== null)
    if (pages.length === 0) return fallback()

    const activeId =
      typeof parsed.activeId === 'string' && pages.some((page) => page.id === parsed.activeId)
        ? parsed.activeId
        : (pages[0] as PageState).id

    return { version: STORED_VERSION, activeId, pages }
  } catch {
    return fallback()
  }
}

/** API pública del store de páginas (singleton a nivel de módulo). */
export interface PageStore {
  /** Todas las páginas. */
  pages: Ref<PageState[]>
  /** Id de la página activa. */
  activeId: Ref<string>
  /** Página activa (la que se está editando). */
  active: ComputedRef<PageState>
  /** Cambia a la página con ese id. */
  select: (id: string) => void
  /** Crea una página nueva y la activa. */
  create: (name?: string) => PageState
  /** Cambia el nombre de una página (para identificar su endpoint). */
  rename: (id: string, name: string) => void
  /** Duplica una página (JSON, formulario y checkboxes) y activa la copia. */
  duplicate: (id: string) => PageState | null
  /** Elimina una página (no elimina la última). */
  remove: (id: string) => boolean
  /** Borra todas las páginas y deja una única página vacía. */
  clearAll: () => void
}

const initial = loadState()
const pages = ref<PageState[]>(initial.pages)
const activeId = ref(initial.activeId)

/** Nombre libre para la siguiente página (evita duplicados visuales). */
function nextName(): string {
  const names = new Set(pages.value.map((page) => page.name))
  let index = pages.value.length + 1
  while (names.has(`Página ${index}`)) index += 1
  return `Página ${index}`
}

const active = computed<PageState>(() => {
  const current = pages.value.find((page) => page.id === activeId.value)
  if (current !== undefined) return current

  const first = pages.value[0]
  if (first !== undefined) return first

  // Caso imposible en la práctica: siempre debe haber al menos una página.
  const page = createEmptyPage('Página 1')
  pages.value.push(page)
  return page
})

function select(id: string): void {
  if (pages.value.some((page) => page.id === id)) activeId.value = id
}

function create(name?: string): PageState {
  const page = createEmptyPage(name?.trim() || nextName())
  pages.value.push(page)
  activeId.value = page.id
  return page
}

function rename(id: string, name: string): void {
  const page = pages.value.find((item) => item.id === id)
  if (page === undefined) return
  const clean = name.trim()
  // Un nombre vacío no se aplica: se conserva el anterior.
  if (clean !== '') page.name = clean
}

function duplicate(id: string): PageState | null {
  const source = pages.value.find((page) => page.id === id)
  if (source === undefined) return null

  // Clone profundo para que la copia no comparta referencias con el original.
  const copy = createEmptyPage(`${source.name} (copia)`)
  const cloned = JSON.parse(JSON.stringify(source)) as PageState
  Object.assign(copy, cloned, { id: copy.id, name: copy.name })

  const index = pages.value.findIndex((page) => page.id === id)
  pages.value.splice(index + 1, 0, copy)
  activeId.value = copy.id
  return copy
}

function remove(id: string): boolean {
  if (pages.value.length <= 1) return false
  const index = pages.value.findIndex((page) => page.id === id)
  if (index === -1) return false

  pages.value.splice(index, 1)
  if (activeId.value === id) {
    const neighbour = pages.value[Math.min(index, pages.value.length - 1)]
    if (neighbour !== undefined) activeId.value = neighbour.id
  }
  return true
}

/** Borra todas las páginas (y todo su estado) y deja una única página vacía. */
function clearAll(): void {
  const page = createEmptyPage('Página 1')
  pages.value = [page]
  activeId.value = page.id
  persistNow()
}

// --- Persistencia en localStorage ---

let saveTimer: ReturnType<typeof setTimeout> | null = null

function persistNow(): void {
  if (saveTimer !== null) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  try {
    const state: StoredState = { version: STORED_VERSION, activeId: activeId.value, pages: pages.value }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // localStorage no disponible o cuota excedida: no se rompe la aplicación.
  }
}

watch(
  [pages, activeId],
  () => {
    if (saveTimer !== null) clearTimeout(saveTimer)
    saveTimer = setTimeout(persistNow, SAVE_DELAY_MS)
  },
  { deep: true },
)

// Guarda lo último si el usuario cierra la pestaña antes del temporizador.
window.addEventListener('beforeunload', persistNow)

export function usePageStore(): PageStore {
  return { pages, activeId, active, select, create, rename, duplicate, remove, clearAll }
}
