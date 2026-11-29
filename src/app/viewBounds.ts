import type { PilgrimageMap } from "./pilgrimageMaps"

// แยกออกจาก App.tsx เพื่อให้พรีวิวแบบแก้ไขสดอัปเดตได้โดยไม่รีเฟรชทั้งหน้า
export type RouteOverlay = { route: PilgrimageMap; visible: number[] }

// จุดสำหรับซูมให้พอดี: ถ้ามีจุดศูนย์กลาง (พระพุทธบาท) ให้กรอบสมมาตรรอบจุดนั้น
// จุดที่กล่าวถึงไกลจากเส้นทางเกินระยะนี้ (กม.) ไม่นำมาคิดกรอบแผนที่ (เช่น เมืองลาว)
const mentionedMaxKm = 300
const distanceKm = (a: [number, number], b: [number, number]) => {
  const rad = Math.PI / 180
  const dLat = (b[0] - a[0]) * rad
  const dLon = (b[1] - a[1]) * rad
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

export function viewBoundsPoints(
  route: PilgrimageMap,
  overlays: RouteOverlay[] = [],
  // ช่วงการเดินทางที่แสดงอยู่ (ใช้เลือกจุดที่กล่าวถึงของเรื่องหลัก)
  legShown: (leg: string) => boolean = () => true,
): [number, number][] {
  const points = route.places.map(
    (place) => [place.coordinates[0], place.coordinates[1]] as [number, number],
  )
  // ไม่มีจุดศูนย์กลาง: ให้พอดีกับทุกเส้นทางที่แสดง (จุดและเส้น)
  if (!route.center) {
    const routes = [route, ...overlays.map((overlay) => overlay.route)]
    const visited = routes.flatMap(
      (item) => [
        // จุดที่ไปถึงจริง (จุดที่กล่าวถึงเพิ่มด้านล่าง)
        ...item.places
          .filter((place) => !place.mentioned)
          .map(
            (place) =>
              [place.coordinates[0], place.coordinates[1]] as [number, number],
          ),
        ...item.segments.flatMap((segment) =>
          segment.path.map(
            ([latitude, longitude]) => [latitude, longitude] as [number, number],
          ),
        ),
      ],
    )
    // จุดที่กล่าวถึงของเรื่องที่กำลังดู (ในช่วงที่แสดงอยู่) เช่น เมืองหล่มสัก ให้อยู่ในกรอบด้วย
    // ยกเว้นจุดที่ไกลเกิน mentionedMaxKm · เส้นทางอื่นที่ซ้อนอยู่ไม่นำจุดที่กล่าวถึงมาคิด
    if (visited.length) {
      const middle: [number, number] = [
        visited.reduce((sum, point) => sum + point[0], 0) / visited.length,
        visited.reduce((sum, point) => sum + point[1], 0) / visited.length,
      ]
      route.places
        .filter((place) => place.mentioned && legShown(place.leg ?? "outbound"))
        .map((place) => [place.coordinates[0], place.coordinates[1]] as [number, number])
        .filter((point) => distanceKm(point, middle) <= mentionedMaxKm)
        .forEach((point) => visited.push(point))
    }
    // เรื่องที่มีแต่จุดที่กล่าวถึง (เช่น โคลงลิลิตดั้นตำนานพระพุทธบาท): ใช้ทุกจุด
    return visited.length
      ? visited
      : routes.flatMap((item) =>
          item.places.map(
            (place) =>
              [place.coordinates[0], place.coordinates[1]] as [number, number],
          ),
        )
  }
  const [latitude, longitude] = route.center
  const latitudeSpan = Math.max(
    0.002,
    ...points.map(([pointLatitude]) => Math.abs(pointLatitude - latitude)),
  )
  const longitudeSpan = Math.max(
    0.002,
    ...points.map(([, pointLongitude]) => Math.abs(pointLongitude - longitude)),
  )
  return [
    [latitude - latitudeSpan, longitude - longitudeSpan],
    [latitude + latitudeSpan, longitude + longitudeSpan],
  ]
}
