import { ref, type Ref } from "vue"

export type RefsOf<T> = { [K in keyof T]-?: Ref<T[K]> }

/** One ref per field, so a form or a store lists its fields once, with their start values. */
export function refsOf<T extends object>(values: T): RefsOf<T> {
  const entries = Object.entries(values).map(([key, value]) => [key, ref(value)])
  return Object.fromEntries(entries) as RefsOf<T>
}

/** Writes the given fields into their refs and leaves the others alone. */
export function assignRefs<T extends object>(refs: RefsOf<T>, values: Partial<T>) {
  for (const key of Object.keys(values) as (keyof T)[]) refs[key].value = values[key] as T[keyof T]
}
