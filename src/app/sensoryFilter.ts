import type { Place, SensoryType } from "./pilgrimageMaps"

// "any" = สถานที่ต้องมีประสาทสัมผัสที่เลือกอย่างน้อยหนึ่งอย่าง
// "all" = สถานที่ต้องมีประสาทสัมผัสที่เลือกครบทุกอย่าง
export type SensoryMatchMode = "any" | "all"

export type SensoryFilter = {
  counts: number[]
  senses: SensoryType[]
  mode: SensoryMatchMode
}

export const emptySensoryFilter: SensoryFilter = {
  counts: [],
  senses: [],
  mode: "any",
}

export const sensoryCountOptions = [1, 2, 3, 4, 5] as const

export function sensoryCount(place: Place) {
  return new Set(place.sensory).size
}

export function isSensoryFilterActive(filter: SensoryFilter) {
  return filter.counts.length > 0 || filter.senses.length > 0
}

export function matchesSensoryFilter(place: Place, filter: SensoryFilter) {
  if (filter.counts.length > 0 && !filter.counts.includes(sensoryCount(place)))
    return false
  if (filter.senses.length === 0) return true
  return filter.mode === "all"
    ? filter.senses.every((sense) => place.sensory.includes(sense))
    : filter.senses.some((sense) => place.sensory.includes(sense))
}

export function toggleValue<T>(values: T[], value: T) {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value]
}
