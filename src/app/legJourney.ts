import { createJourney, type JourneyCoordinate } from "./journey"
import type { PilgrimageMap, RouteLeg, TravelMode } from "./pilgrimageMaps"

type Part = { mode: TravelMode; path: JourneyCoordinate[] }

const gap = (a: JourneyCoordinate, b: JourneyCoordinate) =>
  Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos((a[0] * Math.PI) / 180))
const reversedPart = (part: Part): Part => ({ ...part, path: [...part.path].reverse() })

// ต่อเส้นของช่วงเดียวกันให้เป็นเส้นเดียว: กลับทิศเส้นที่ต่อกันด้วยปลายอีกด้าน
function chain(parts: Part[]) {
  if (parts.length < 2) return parts
  const result = [...parts]
  const first = result[0].path
  const second = result[1].path
  const nearEnd = Math.min(gap(first[first.length - 1], second[0]), gap(first[first.length - 1], second[second.length - 1]))
  const nearStart = Math.min(gap(first[0], second[0]), gap(first[0], second[second.length - 1]))
  if (nearStart < nearEnd) result[0] = reversedPart(result[0])
  for (let index = 1; index < result.length; index++) {
    const previous = result[index - 1].path
    const end = previous[previous.length - 1]
    const path = result[index].path
    if (gap(end, path[path.length - 1]) < gap(end, path[0])) result[index] = reversedPart(result[index])
  }
  return result
}

// ช่วงการเดินทางที่จำลองได้ (มีเส้นในข้อมูล) เรียงตามลำดับ
export const legOrder: RouteLeg[] = ["outbound", "return", "second", "secondReturn"]
export const simulatableLegs = (route: PilgrimageMap) =>
  legOrder.filter((leg) =>
    leg === "outbound"
      ? route.journey.length > 0
      : route.segments.some((segment) => segment.leg === leg && segment.path.length > 1),
  )

// การจำลองของช่วงที่เลือก: ขาไปใช้ลำดับที่เรียงไว้ใน pilgrimageMaps.ts (journey)
// ช่วงอื่นต่อเส้นจากข้อมูล แล้วเลือกทิศที่จุดแวะเรียงตามลำดับในไฟล์ได้ครบที่สุด
export function createLegJourney(route: PilgrimageMap, leg: RouteLeg) {
  const stops = route.places.map((place) =>
    (place.leg ?? "outbound") === leg && !place.mentioned ? place.coordinates : null,
  )
  let parts: Part[] = route.journey
  let journey = createJourney(parts, stops)
  if (leg !== "outbound") {
    parts = chain(
      route.segments
        .filter((segment) => segment.leg === leg && segment.path.length > 1)
        .map(({ mode, path }) => ({ mode, path })),
    )
    const forward = createJourney(parts, stops)
    const backwardParts = [...parts].reverse().map(reversedPart)
    const backward = createJourney(backwardParts, stops)
    const reached = (item: typeof forward) => item.stopProgress.filter(Number.isFinite).length
    if (reached(backward) > reached(forward)) {
      parts = backwardParts
      journey = backward
    } else journey = forward
  }
  // ตำแหน่งที่หยุดระหว่างจำลอง = จุดแวะ (จุดสำคัญ จุดตามรายทาง วัดพระพุทธบาท) ไม่รวมจุดกล่าวถึง
  const pauseProgress = journey.stopProgress
  return { ...journey, pauseProgress }
}
