/** Tipos de dato soportados en el select de cada campo. */
export type FieldType =
  | 'string'
  | 'int'
  | 'double'
  | 'decimal'
  | 'bool'
  | 'date'
  | 'datetime'
  | 'array'
  | 'object'
  | 'null'

/**
 * Estado completo de una página: su JSON de entrada, el formulario generado
 * (valores, tipos y checkboxes) y su salida. Es lo que se persiste en
 * localStorage para tener varias páginas con sus respectivos forms.
 */
export interface PageState {
  /** Identificador único de la página. */
  id: string
  /** Nombre visible en la barra de páginas. */
  name: string
  /** Texto crudo del textarea de JSON de entrada. */
  jsonText: string
  /** JSON original parseado (para reconstruir la salida con su estructura). */
  original: Record<string, unknown> | null
  /** Campos hoja del formulario, en orden de aparición en el JSON. */
  fields: LeafField[]
  /** label del campo marcado como "es el campo del token" (null = ninguno). */
  tokenField: string | null
  /** Error del último intento de parseo (vacío si no hay error). */
  parseError: string
  /** true cuando el JSON ya fue parseado y hay formulario para mostrar. */
  isParsed: boolean
  /** JSON de salida formateado (null = aún no se generó). */
  output: string | null
}

/** Campo hoja del JSON: un valor editable identificado por su ruta de keys. */
export interface LeafField {
  /** Ruta completa desde la raíz, p. ej. ['direccion', 'calle']. */
  path: string[]
  /** Identificador visible del campo, p. ej. 'direccion.calle'. */
  label: string
  /** Valor actual del campo en texto (lo que el usuario escribe). */
  value: string
  /** Tipo de dato elegido para el campo (define validación y salida). */
  type: FieldType
  /** true si el campo participa en el cálculo del token. */
  participates: boolean
}
