import type { PilgrimageMap } from "./pilgrimageMaps"

// แยกออกจาก App.tsx เพื่อให้พรีวิวแบบแก้ไขสดอัปเดตได้โดยไม่รีเฟรชทั้งหน้า
export type RouteOverlay = { route: PilgrimageMap; visible: number[] }

// จุดสำหรับซูมให้พอดี: ถ้ามีจุดศูนย์กลาง (พระพุทธบาท) ให้กรอบสมมาตรรอบจุดนั้น
export function viewBoundsPoints(
  route: PilgrimageMap,
  overlays: RouteOverlay[] = [],
): [number, number][] {
  const points = route.places.map(
    (place) => [place.coordinates[0], place.coordinates[1]] as [number, number],
  )
  // ไม่มีจุดศูนย์กลาง: ให้พอดีกับทุกเส้นทางที่แสดง (จุดและเส้น)
  if (!route.center) {
    const routes = [route, ...overlays.map((overlay) => overlay.route)]
    const visited = routes.flatMap(
      (item) => [
        // ไม่รวมจุดที่เพียงกล่าวถึง (เช่น เมืองลาว หล่มสัก) เพื่อไม่ให้แผนที่ซูมออกไกลเกินไป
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
