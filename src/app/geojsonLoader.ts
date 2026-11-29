import type L from "leaflet"
import type { Place, RouteLeg, SensoryType } from "./pilgrimageMaps"

// ตัวอ่านไฟล์ GeoJSON จุดและเส้นทาง ใช้ได้กับทุกวรรณกรรม
// รองรับชื่อคอลัมน์ทั้งสองแบบ: "ชื่อสถานที่ (วรรณกรรม)"/"จุดสำคัญ" และ "ชื่อสถานที่"/"สำคัญ"

type Properties = Record<string, string | number | null>
type PointFeature = {
  geometry: { type: "Point"; coordinates: number[] } | null
  properties: Properties
}
type LineFeature = {
  geometry:
    | { type: "LineString"; coordinates: [number, number][] }
    | { type: "MultiLineString"; coordinates: [number, number][][] }
    | null
  properties: Properties
}
type FeatureCollection<T> = { type: "FeatureCollection"; features: T[] }

export const SCENIC_MODE = "รมณียสถาน"

const clean = (properties: Properties, key: string, fallback = "") => {
  const value = String(properties[key] ?? "").trim()
  return value && value !== "-" ? value : fallback
}

const sensoryFields: [string, SensoryType][] = [
  ["ตา", "sight"],
  ["หู", "sound"],
  ["จมูก", "smell"],
  ["ลิ้น", "taste"],
  ["กาย", "touch"],
]

export type ParsedPlaces = {
  places: Place[]
  scenicPlaces: Place[]
  // จุดที่ไม่มีพิกัด (แสดงบนแผนที่ไม่ได้)
  missingCoordinates: string[]
}

export function parsePlaces(
  raw: string,
  options: {
    returnOverrides?: number[]
    // ชื่อสถานที่ที่อยู่ในเส้นทางแสดงอย่างเดียว (เช่น เมืองลพบุรี)
    extraLegNames?: string[]
    // ลำดับ (ลำดับ) ของจุดที่อยู่ในเส้นทางแสดงอย่างเดียว (เช่น มูโอต์ไปพระพุทธฉาย)
    secondOverrides?: number[]
    // ลำดับของจุดในขากลับของเส้นทางที่สอง (เช่น มูโอต์ขากลับจากพระพุทธฉาย)
    secondReturnOverrides?: number[]
    // รมณียสถานที่เป็นจุดอ้างอิงของเส้นทาง (เช่น เส้นทางสมัยอยุธยา): แสดงทั้งในการเดินทางและบทพระพุทธบาท
    // "mentioned" = แสดงในการเดินทางเป็นจุดกล่าวถึง (เรื่องที่ไม่มีการเดินทางจริง เช่น โคลงลิลิตดั้น)
    scenicOnRoute?: boolean | "mentioned"
  } = {},
): ParsedPlaces {
  const features = (JSON.parse(raw) as FeatureCollection<PointFeature>).features
    .slice()
    // OBJECTID เรียงตามลำดับการเดินทางจริงในทุกไฟล์
    .sort(
      (first, second) =>
        Number(first.properties.OBJECTID ?? 0) -
        Number(second.properties.OBJECTID ?? 0),
    )
  const places: Place[] = []
  const scenicPlaces: Place[] = []
  const missingCoordinates: string[] = []
  let previousLeg: RouteLeg = "outbound"
  for (const feature of features) {
    const { properties } = feature
    const literaryName =
      clean(properties, "ชื่อสถานที่ (วรรณกรรม)") ||
      clean(properties, "ชื่อสถานที่", "ไม่ระบุชื่อ")
    const commonName = clean(properties, "ชื่อสถานที่ (ปัจจุบัน)", literaryName)
    const importance =
      clean(properties, "จุดสำคัญ") || clean(properties, "สำคัญ")
    const travelMode = clean(properties, "รูปแบบการเดินทาง")
    const notes = clean(properties, "หมายเหตุ")
    const rawOrder = Number(properties["ลำดับ"])
    const order = Number.isFinite(rawOrder) && rawOrder > 0 ? rawOrder : null
    // รมณียสถาน: จาก "รูปแบบการเดินทาง" หรือจากช่อง "สำคัญ" (ข้อมูลอยุธยา) ยกเว้นตัววัดพระพุทธบาท
    const isScenic =
      travelMode === SCENIC_MODE ||
      (importance === SCENIC_MODE && !commonName.includes("วัดพระพุทธบาท"))

    // ช่วงการเดินทาง
    let leg: RouteLeg | undefined
    if (!isScenic) {
      if (
        importance === "ครั้งที่สอง" ||
        options.extraLegNames?.includes(literaryName) ||
        (order !== null && options.secondOverrides?.includes(order))
      )
        leg = "second"
      else if (order !== null && options.secondReturnOverrides?.includes(order))
        leg = "secondReturn"
      else if (order !== null && options.returnOverrides?.includes(order))
        leg = "return"
      else if (travelMode.includes("ขากลับ")) leg = "return"
      else if (!travelMode || travelMode === "ระบุไม่ได้")
        leg = notes.startsWith("ขากลับ") ? "return" : previousLeg
      else leg = "outbound"
      if (leg !== "second" && leg !== "secondReturn") previousLeg = leg
    }

    const coordinates = feature.geometry?.coordinates
    if (
      !coordinates ||
      coordinates.length !== 2 ||
      !coordinates.every(Number.isFinite)
    ) {
      missingCoordinates.push(literaryName)
      continue
    }
    const [longitude, latitude] = coordinates
    // นับเฉพาะค่าที่ขึ้นต้นด้วยชื่อประสาทสัมผัส (เช่น "ตา", "ลิ้น?") ไม่นับ "ไม่ระบุ"
    const sensory = sensoryFields
      .filter(([field]) => clean(properties, field).startsWith(field))
      .map(([, type]) => type)
    const place: Place = {
      name: literaryName,
      literaryName,
      commonName,
      province: clean(properties, "จังหวัด", "ไม่ระบุ"),
      district: clean(properties, "อำเภอ", "ไม่ระบุ"),
      subdistrict: clean(properties, "ตำบล", "ไม่ระบุ"),
      coordinates: [latitude, longitude],
      order,
      type: clean(properties, "ประเภท", "สถานที่"),
      title: commonName,
      text: clean(properties, "คำอธิบาย") || undefined,
      notes: notes || undefined,
      travelMode,
      leg,
      scenic: isScenic || undefined,
      book: clean(properties, "เล่ม") || undefined,
      mentioned:
        importance === "กล่าวถึง" ||
        importance === "ทิวทัศน์ที่มองเห็น" ||
        travelMode === "ไม่ได้เดินทางไป",
      sensory,
      importance: importance === "สำคัญ" ? "major" : "waypoint",
      showLabel: importance === "สำคัญ",
    }
    if (isScenic) {
      scenicPlaces.push(place)
      if (options.scenicOnRoute === "mentioned")
        places.push({ ...place, scenic: undefined, leg: previousLeg, mentioned: true })
      // ในส่วนการเดินทาง แสดงเป็นจุดตามรายทาง
      else if (options.scenicOnRoute)
        places.push({ ...place, scenic: undefined, leg: previousLeg })
    } else places.push(place)
  }
  return { places, scenicPlaces, missingCoordinates }
}

// ---- เส้นทาง ----
const keyOf = (name: unknown) => String(name ?? "").replace(/\s+/g, "")

// คืนค่า NAME -> ส่วนของเส้น (lat, lng) ตามลำดับในไฟล์
export function parseLines(raw: string) {
  const lines = new Map<string, L.LatLngTuple[][]>()
  for (const feature of (JSON.parse(raw) as FeatureCollection<LineFeature>)
    .features) {
    const geometry = feature.geometry
    if (!geometry) continue
    const parts =
      geometry.type === "MultiLineString"
        ? geometry.coordinates
        : [geometry.coordinates]
    lines.set(
      keyOf(feature.properties.NAME),
      parts.map((part) =>
        part.map(([longitude, latitude]): L.LatLngTuple => [latitude, longitude]),
      ),
    )
  }
  return {
    // รวมทุกส่วนของเส้นเป็นเส้นเดียว (ตัดส่วนเชื่อมสั้น ๆ 2 จุดออก)
    get(name: string): L.LatLngTuple[] {
      const parts = lines.get(keyOf(name))
      if (!parts) throw new Error(`ไม่พบเส้นทาง "${name}" ในไฟล์ GeoJSON`)
      const usable = parts.filter((part) => part.length > 2)
      return (usable.length ? usable : parts).reduce<L.LatLngTuple[]>(
        (path, part) => [...path, ...(path.length ? part.slice(1) : part)],
        [],
      )
    },
    // ต่อทุกส่วนตามปลายที่ใกล้กันที่สุด (ใช้เมื่อส่วนย่อยในไฟล์ไม่ได้เรียงตามทิศทาง)
    chained(name: string): L.LatLngTuple[] {
      const parts = lines.get(keyOf(name))
      if (!parts) throw new Error(`ไม่พบเส้นทาง "${name}" ในไฟล์ GeoJSON`)
      const remaining = parts.filter((part) => part.length > 2)
      if (!remaining.length) return parts.flat()
      remaining.sort((first, second) => second.length - first.length)
      let path = remaining.shift()!
      const gap = (a: L.LatLngTuple, b: L.LatLngTuple) =>
        (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
      while (remaining.length) {
        let best = { index: 0, cost: Infinity, attach: "end" as "end" | "start", flip: false }
        remaining.forEach((part, index) => {
          const options = [
            { cost: gap(path[path.length - 1], part[0]), attach: "end" as const, flip: false },
            { cost: gap(path[path.length - 1], part[part.length - 1]), attach: "end" as const, flip: true },
            { cost: gap(path[0], part[part.length - 1]), attach: "start" as const, flip: false },
            { cost: gap(path[0], part[0]), attach: "start" as const, flip: true },
          ]
          for (const option of options)
            if (option.cost < best.cost) best = { index, ...option }
        })
        const [part] = remaining.splice(best.index, 1)
        const piece = best.flip ? reversed(part) : part
        path = best.attach === "end" ? [...path, ...piece.slice(1)] : [...piece.slice(0, -1), ...path]
      }
      return path
    },
  }
}

export const reversed = (path: L.LatLngTuple[]) => [...path].reverse()

const nearestIndex = (path: L.LatLngTuple[], [latitude, longitude]: L.LatLngTuple) =>
  path.reduce(
    (best, point, index) => {
      const distance = (point[0] - latitude) ** 2 + (point[1] - longitude) ** 2
      return distance < best.distance ? { index, distance } : best
    },
    { index: 0, distance: Number.POSITIVE_INFINITY },
  ).index

// ตัดเส้นระหว่างจุดที่ใกล้ from และ to ที่สุด (คงทิศตาม from -> to)
export function sliceBetween(
  path: L.LatLngTuple[],
  from: L.LatLngTuple,
  to: L.LatLngTuple,
) {
  const start = nearestIndex(path, from)
  const end = nearestIndex(path, to)
  return start <= end
    ? path.slice(start, end + 1)
    : reversed(path.slice(end, start + 1))
}
