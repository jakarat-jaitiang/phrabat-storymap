import type { TravelMode } from "./pilgrimageMaps"
import { travelModes } from "../customize/08-routes/routes"

export type JourneyCoordinate = [number, number, number?]
export type JourneyFrame = {
  position: [number, number]
  trail: [number, number][]
  stop: number
  mode: TravelMode
  kilometers: number
  bearing: number
}

// ไอคอนและข้อความของพาหนะ กำหนดใน src/customize/08-routes/routes.ts
export const travelModeLabel: Record<TravelMode, { icon: string; text: string }> = travelModes

function distance(start: JourneyCoordinate, end: JourneyCoordinate) {
  const radians = Math.PI / 180
  const latitude = (end[0] - start[0]) * radians
  const longitude = (end[1] - start[1]) * radians
  const haversine = Math.sin(latitude / 2) ** 2 + Math.cos(start[0] * radians) * Math.cos(end[0] * radians) * Math.sin(longitude / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
}

// stops ที่เป็น null (เช่น จุดขากลับ) จะไม่ถูกนับเป็นจุดแวะในการจำลองขาไป
export function createJourney(segments: { mode: TravelMode; path: JourneyCoordinate[] }[], stops: (JourneyCoordinate | null)[]) {
  // ต่อทุกช่วงเป็นเส้นเดียว และจำว่าแต่ละจุดยอดอยู่ในช่วงที่ใช้พาหนะอะไร
  const path: JourneyCoordinate[] = []
  const vertexModes: TravelMode[] = []
  segments.forEach(({ mode, path: segmentPath }) => {
    segmentPath.forEach((point, index) => {
      if (path.length && index === 0) return
      path.push(point)
      vertexModes.push(mode)
    })
  })
  const fallbackMode: TravelMode = segments[0]?.mode ?? "boat"
  const accumulated = [0]
  for (let index = 1; index < path.length; index++) accumulated.push(accumulated[index - 1] + distance(path[index - 1], path[index]))
  const total = accumulated[accumulated.length - 1]
  // จุดแวะ: หาตำแหน่งบนเส้นที่ใกล้ที่สุด ถ้ามีตำแหน่งหลังจุดแวะก่อนหน้าที่ใกล้พอ ๆ กัน (≤ 0.3 กม.)
  // ให้ใช้ตำแหน่งนั้น เพื่อให้สถานที่ที่ผ่านซ้ำ (เช่น ขาไปและขาออกจากทางแยก) เรียงตามลำดับ
  let previousProgress = 0
  const stopProgress = stops.map((stop) => {
    if (stop === null || path.length < 2) return Number.POSITIVE_INFINITY
    let nearest = { distance: Infinity, progress: 0 }
    let nearestAfter = { distance: Infinity, progress: 0 }
    for (let index = 1; index < path.length; index++) {
      const start = path[index - 1]
      const end = path[index]
      const longitudeScale = Math.cos(stop[0] * Math.PI / 180)
      const latitude = end[0] - start[0]
      const longitude = (end[1] - start[1]) * longitudeScale
      const lengthSquared = latitude ** 2 + longitude ** 2
      const fraction = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((stop[0] - start[0]) * latitude + (stop[1] - start[1]) * longitudeScale * longitude) / lengthSquared))
      const projected: JourneyCoordinate = [start[0] + latitude * fraction, start[1] + (end[1] - start[1]) * fraction]
      const separation = distance(projected, stop)
      const progress = (accumulated[index - 1] + (accumulated[index] - accumulated[index - 1]) * fraction) / total
      if (separation < nearest.distance) nearest = { distance: separation, progress }
      if (progress >= previousProgress && separation < nearestAfter.distance) nearestAfter = { distance: separation, progress }
    }
    const chosen = nearestAfter.distance <= nearest.distance + 0.3 ? nearestAfter : nearest
    previousProgress = chosen.progress
    return chosen.progress
  })
  // ให้ลำดับจุดแวะเป็นไปตามลำดับในไฟล์เสมอ:
  // - จุดที่อยู่ "หลัง" จุดก่อนหน้าเล็กน้อย (ไม่เกิน 3% ของระยะทาง เช่น วัดรอบเกาะอยุธยา) แสดงต่อจากจุดก่อนหน้าทันที
  // - จุดที่ย้อนไกลกว่านั้น (เช่น จุดที่ต่อท้ายไฟล์แต่อยู่ต้นทาง หรืออยู่นอกเส้นทาง) ไม่นับเป็นจุดแวะของการจำลอง
  // - จุดที่ถูกเลื่อนจนเลยปลายเส้นทาง จะไม่ถูกแสดงในการจำลอง
  let furthest = Number.NEGATIVE_INFINITY
  stopProgress.forEach((value, index) => {
    if (!Number.isFinite(value)) return
    // จุดที่อยู่ตำแหน่งเดียวกัน (ห่างไม่ถึง 0.3% ของระยะทาง) ก็เว้นระยะให้เห็นทีละจุด
    if (value > furthest + 0.003) furthest = value
    else if (value >= furthest - 0.03) furthest = stopProgress[index] = furthest + 0.003
    else stopProgress[index] = Number.POSITIVE_INFINITY
  })
  function frame(progress: number): JourneyFrame {
    if (path.length < 2) {
      const position: [number, number] = path[0] ? [path[0][0], path[0][1]] : [0, 0]
      return { position, trail: [position], stop: 0, mode: fallbackMode, kilometers: 0, bearing: 0 }
    }
    const traveled = Math.min(1, Math.max(0, progress)) * total
    let segment = 1
    while (segment < path.length - 1 && accumulated[segment] < traveled) segment++
    const fraction = (traveled - accumulated[segment - 1]) / (accumulated[segment] - accumulated[segment - 1] || 1)
    const start = path[segment - 1]
    const end = path[segment]
    const radians = Math.PI / 180
    const longitude = (end[1] - start[1]) * radians
    const bearing = (Math.atan2(Math.sin(longitude) * Math.cos(end[0] * radians), Math.cos(start[0] * radians) * Math.sin(end[0] * radians) - Math.sin(start[0] * radians) * Math.cos(end[0] * radians) * Math.cos(longitude)) / radians + 360) % 360
    const position: [number, number] = [start[0] + (end[0] - start[0]) * fraction, start[1] + (end[1] - start[1]) * fraction]
    let stop = 0
    stopProgress.forEach((value, index) => { if (progress + 0.000001 >= value) stop = index })
    return { position, trail: [...path.slice(0, segment).map(([latitude, longitude]): [number, number] => [latitude, longitude]), position], stop, mode: vertexModes[segment] ?? fallbackMode, kilometers: traveled, bearing }
  }
  return { frame, stopProgress, total }
}
