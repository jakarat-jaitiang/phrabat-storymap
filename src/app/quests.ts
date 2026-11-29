import { routeSettings } from "../customize/08-routes/routes"
import {
  pilgrimageMapEras,
  pilgrimageMaps,
  scenicMaps,
  type PilgrimageMap,
  type TravelMode,
} from "./pilgrimageMaps"

// เส้นทางให้เลือกในหน้าหลัก = เรื่องที่มีข้อมูลให้จำลองการเดินทางได้ (เรียงตามลำดับใน pilgrimageMaps)
export type Quest = {
  route: PilgrimageMap
  number: number
  eraIndex: number
  teaser?: string
  // พาหนะตามลำดับการเดินทางขาไป (ไม่ซ้ำติดกัน)
  modes: TravelMode[]
  // จำนวนจุดแวะขาไป
  stops: number
  // รหัสแผนที่รมณียสถานรอบพระพุทธบาทของเรื่องนี้ (ไม่มี = null)
  scenicId: string | null
}

export const quests: Quest[] = pilgrimageMaps
  .filter((route) => route.available && route.journey.length > 0)
  .map((route, index) => {
    const scenicId = `${route.id}--scenic`
    return {
      route,
      number: index + 1,
      eraIndex: (pilgrimageMapEras as readonly string[]).indexOf(route.era),
      teaser: routeSettings[route.id]?.teaser,
      modes: route.journey
        .map((segment) => segment.mode)
        .filter((mode, position, all) => position === 0 || all[position - 1] !== mode),
      stops: route.places.filter(
        (place) => (place.leg ?? "outbound") === "outbound" && !place.mentioned,
      ).length,
      scenicId: scenicMaps.some((map) => map.id === scenicId) ? scenicId : null,
    }
  })

export const questOf = (routeId: string | null) =>
  quests.find((quest) => quest.route.id === routeId) ?? null
