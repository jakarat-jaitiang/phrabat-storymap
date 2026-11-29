import type L from "leaflet"
import {
  defaultLegNames,
  eraNames,
  routeSettings,
} from "../customize/08-routes/routes"
import { mondopCoordinates } from "./mondop"
import {
  parseLines,
  parsePlaces,
  reversed,
  sliceBetween,
  type ParsedPlaces,
} from "./geojsonLoader"
import sunthornPhuPointsRaw from "./data/Point_SunthonPhu.geojson?raw"
import sunthornPhuRoutesRaw from "./data/Route_SunthonPhu.geojson?raw"
import naiChatPointsRaw from "./data/Point_NaiChat.geojson?raw"
import naiChatRoutesRaw from "./data/Route_NaiChat.geojson?raw"
import watRuakPointsRaw from "./data/Point_WatRuak.geojson?raw"
import rama5PointsRaw from "./data/Point_Rama5_Trip2.geojson?raw"
import rama5RoutesRaw from "./data/Route_Rama5_Trip2.geojson?raw"
import sathirakosesPointsRaw from "./data/Point_Sathirakoses.geojson?raw"
import sathirakosesRoutesRaw from "./data/Route_Sathirakoses.geojson?raw"
import phahonyothinRaw from "./data/Route_Phahonyothin.geojson?raw"
import ayutthayaPointsRaw from "./data/Point_Ayutthaya.geojson?raw"
import ayutthayaRoutesRaw from "./data/Route_Ayutthaya.geojson?raw"
import mouhotPointsRaw from "./data/Point_Mouhot.geojson?raw"
import mouhotRoutesRaw from "./data/Route_Mouhot.geojson?raw"
import tamnanPointsRaw from "./data/Point_Tamnan.geojson?raw"

export type Place = {
  name: string
  literaryName: string
  commonName: string
  province: string
  district: string
  subdistrict: string
  coordinates: L.LatLngTuple
  order?: number | null
  type: string
  title: string
  text?: string
  notes?: string
  travelMode?: string
  leg?: RouteLeg
  // จุดที่ตัวบทกล่าวถึงแต่ไม่ได้เดินทางไป
  mentioned?: boolean
  // รมณียสถาน (แสดงในบทพระพุทธบาท)
  scenic?: boolean
  // เล่มวรรณกรรม (ข้อมูลอยุธยา: ฟิลด์ "เล่ม")
  book?: string
  // วรรณกรรมที่กล่าวถึงสถานที่นี้ (เติมตอนสร้างเส้นทาง)
  literature?: string
  era?: string
  sensory: SensoryType[]
  importance: PlaceImportance
  showLabel?: boolean
}

export type SensoryType = "sight" | "sound" | "smell" | "taste" | "touch"
export type PlaceImportance = "major" | "waypoint"
// second = เส้นทางแสดงอย่างเดียว ไม่จำลอง (ถนนพหลโยธินของเสฐียรโกเศศ, เส้นทางลพบุรีของอยุธยา)
// secondReturn = ขากลับของเส้นทางที่สอง (เช่น มูโอต์ขากลับจากพระพุทธฉาย) ไม่จำลองเช่นกัน
export type RouteLeg = "outbound" | "return" | "second" | "secondReturn"
export type TravelMode =
  | "boat"
  | "motorboat"
  | "elephant"
  | "cart"
  | "train"
  | "car"
  | "walk"

export type RouteSegment = {
  leg: RouteLeg
  mode: TravelMode
  path: L.LatLngTuple[]
  // true = ไม่มีเส้นในข้อมูล ใช้แนวโดยประมาณ
  approximate?: boolean
  label?: string
  // สีเฉพาะช่วงนี้ (ถ้าไม่กำหนดใช้สีของเรื่อง) เช่น สีตามพาหนะในหน้าเส้นทางที่เลือก
  color?: string
}

export type PilgrimageMap = {
  id: string
  name: string
  era: string
  color: string
  // false = ยังไม่มีข้อมูล
  available: boolean
  places: Place[]
  scenicPlaces: Place[]
  segments: RouteSegment[]
  // ลำดับเส้นที่ใช้จำลองการเดินทาง (ตามลำดับเวลา)
  journey: { mode: TravelMode; path: L.LatLngTuple[] }[]
  center?: L.LatLngTuple
  missingCoordinates: string[]
  // ชื่อช่วง "second" ของเรื่องนี้
  extraLegLabel?: string
  // ชื่อเฉพาะของแต่ละช่วงในเรื่องนี้ (ถ้าไม่กำหนดใช้ชื่อมาตรฐาน)
  legLabels?: Partial<Record<RouteLeg, string>>
  // เล่มวรรณกรรมที่มีในข้อมูล (ใช้กรอง)
  books: string[]
}

// ชื่อช่วงการเดินทางของเส้นทาง
// (ชื่อกำหนดได้ใน src/customize/08-routes/routes.ts)
export const legLabel = (route: PilgrimageMap, leg: RouteLeg) =>
  route.legLabels?.[leg] ?? defaultLegNames[leg]

export const isPhraPhutthabat = (place: Place) =>
  place.commonName.includes("วัดพระพุทธบาท")

// ชื่อยุคสมัยกำหนดใน src/customize/08-routes/routes.ts
export const pilgrimageMapEras = eraNames
type Era = (typeof pilgrimageMapEras)[number]

const withSource = (items: Place[], literature: string, era: string) =>
  items.map((place) => ({
    ...place,
    // ถ้าจุดระบุเล่มวรรณกรรมไว้ (เช่น เส้นทางสมัยอยุธยา) ใช้ชื่อเล่มนั้น
    literature:
      place.book && !place.book.startsWith("สร้างเส้นทาง")
        ? place.book
        : literature,
    era,
  }))

// ชื่อ สี และชื่อช่วงการเดินทางของแต่ละเรื่อง ใช้ค่าจาก src/customize/08-routes/routes.ts ก่อน
const createRoute = (
  id: string,
  defaultName: string,
  era: Era,
  defaultColor: string,
  parsed: ParsedPlaces,
  segments: RouteSegment[],
  journey: PilgrimageMap["journey"],
): PilgrimageMap => {
  const setting = routeSettings[id]
  const name = setting?.name ?? defaultName
  const color = setting?.color ?? defaultColor
  return {
  id,
  name,
  era,
  color,
  available: true,
  legLabels: setting?.legs,
  extraLegLabel: setting?.legs?.second,
  places: withSource(parsed.places, name, era),
  scenicPlaces: withSource(parsed.scenicPlaces, name, era),
  segments,
  journey,
  missingCoordinates: parsed.missingCoordinates,
  books: [
    ...new Set(
      [...parsed.places, ...parsed.scenicPlaces].flatMap((place) =>
        place.book ? [place.book] : [],
      ),
    ),
  ],
  }
}

// เรื่องที่ยังไม่มีไฟล์ข้อมูล: แสดงชื่อในรายการ (เป็นสีเทา) แต่ยังเปิดดูไม่ได้
const noData = (id: string, name: string, era: Era, color: string) => ({
  ...createRoute(
    id,
    name,
    era,
    color,
    { places: [], scenicPlaces: [], missingCoordinates: [] },
    [],
    [],
  ),
  available: false,
})

// ---- เส้นที่ใช้ร่วมกัน ----
const sunthornPhuLines = parseLines(sunthornPhuRoutesRaw)
// แนวถนนฝรั่งส่องกล้อง: ทางบกสมัยเก่า ท่าเรือ -> พระพุทธบาท
const oldLandRoad = sunthornPhuLines.get("แนวถนนฝรั่งส่องกล้อง")
const ayutthayaStation: L.LatLngTuple = [14.35677, 100.58298]
const ayutthayaIsland: L.LatLngTuple = [14.35954, 100.55817]

// ---- นิราศพระบาท ของ สุนทรภู่ ----
const sunthornPhuRiver = sunthornPhuLines.get("สุนทรภู่")
const sunthornPhu = createRoute(
  "sunthorn-phu-nirat-phra-bat",
  "นิราศพระบาท ของ สุนทรภู่",
  pilgrimageMapEras[1],
  "#2ec4b6",
  parsePlaces(sunthornPhuPointsRaw),
  [
    { leg: "outbound", mode: "boat", path: sunthornPhuRiver },
    { leg: "outbound", mode: "elephant", path: oldLandRoad },
    // ไม่มีเส้นขากลับในข้อมูล: ใช้แนวขาไปย้อนกลับ
    { leg: "return", mode: "elephant", path: reversed(oldLandRoad), approximate: true },
    { leg: "return", mode: "boat", path: reversed(sunthornPhuRiver), approximate: true },
  ],
  [
    { mode: "boat", path: sunthornPhuRiver },
    { mode: "elephant", path: oldLandRoad },
  ],
)

// ---- นิราศพระบาท สำนวนนายจัด ----
const naiChatLines = parseLines(naiChatRoutesRaw)
const naiChatRiver = naiChatLines.get("นายจัด ,ขาไป")
const naiChat = createRoute(
  "nai-chat-nirat-phra-bat",
  "นิราศพระบาท สำนวนนายจัด",
  pilgrimageMapEras[1],
  "#b65bd6",
  // โคกมะนาว (067) และท่างาม (068) อยู่บนเส้น "นายจัด, ขากลับ" (ไปพระฉาย)
  parsePlaces(naiChatPointsRaw, { returnOverrides: [67, 68] }),
  [
    { leg: "outbound", mode: "boat", path: naiChatRiver },
    { leg: "outbound", mode: "elephant", path: naiChatLines.get("แนวถนนฝรั่งส่องกล้อง") },
    { leg: "return", mode: "elephant", path: reversed(oldLandRoad), approximate: true },
    { leg: "return", mode: "boat", path: naiChatLines.get("นายจัด, ขากลับ") },
  ],
  [
    { mode: "boat", path: naiChatRiver },
    { mode: "elephant", path: oldLandRoad },
  ],
)

// ---- โคลงนิราศวัดรวก (ไม่มีไฟล์เส้นทาง: ใช้แนวถนนฝรั่งส่องกล้อง) ----
const watRuak = createRoute(
  "wat-ruak-nirat",
  "โคลงนิราศวัดรวก",
  pilgrimageMapEras[1],
  "#f2b134",
  parsePlaces(watRuakPointsRaw),
  [{ leg: "outbound", mode: "cart", path: oldLandRoad }],
  [{ mode: "cart", path: oldLandRoad }],
)

// ---- จดหมายเหตุการเสด็จประพาสต้น ครั้งที่ 2 ----
const rama5Lines = parseLines(rama5RoutesRaw)
const rama5River = rama5Lines.get("ร.5, ขาไป")
const rama5Saraburi = rama5Lines.get("ร5, ไปสระบุรี")
const rama5BangKhen = rama5Lines.get("ร5, แวะไปตลาดบางเขน")
// วัดเขมาฯ อยู่เหนือปากทางเข้าบางเขนเล็กน้อย: ถึงวัดเขมาฯ (ค้างแรม) -> ย้อนลงมาปากทาง
// -> แวะตลาดบางเขน -> กลับขึ้นมาผ่านวัดเขมาฯ อีกครั้ง แล้วเดินทางต่อ
const watKhema: L.LatLngTuple = [13.82184, 100.50342]
const rama5RiverToKhema = sliceBetween(rama5River, rama5River[0], watKhema)
const rama5KhemaToBangKhenMouth = sliceBetween(rama5River, watKhema, rama5BangKhen[0])
const rama5RiverFromBangKhenMouth = sliceBetween(
  rama5River,
  rama5BangKhen[0],
  rama5River[rama5River.length - 1],
)
const smallRailway = rama5Lines.get("ทางรถไฟเล็ก")
const mainRailway = rama5Lines.get("รถไฟกรุงเทพฯ-อยุธยา-ท่าเรือ")
const rama5 = createRoute(
  "second-royal-private-journey",
  "จดหมายเหตุการเสด็จประพาสต้น ครั้งที่ 2",
  pilgrimageMapEras[2],
  "#ec4f8b",
  parsePlaces(rama5PointsRaw),
  [
    { leg: "outbound", mode: "motorboat", path: rama5River },
    {
      leg: "outbound",
      mode: "motorboat",
      path: rama5BangKhen,
      label: "แวะไปตลาดบางเขน",
    },
    { leg: "outbound", mode: "motorboat", path: rama5Saraburi },
    { leg: "outbound", mode: "train", path: smallRailway },
    { leg: "return", mode: "train", path: reversed(smallRailway) },
    // ท่าเรือ -> กรุงเก่า ทางเรือ (ไม่มีเส้นในข้อมูล)
    {
      leg: "return",
      mode: "motorboat",
      path: reversed(sliceBetween(rama5River, ayutthayaIsland, rama5River[rama5River.length - 1])),
      approximate: true,
    },
    // กรุงเก่า -> บางกอก โดยรถไฟ
    {
      leg: "return",
      mode: "train",
      path: sliceBetween(mainRailway, ayutthayaStation, mainRailway[mainRailway.length - 1]),
    },
  ],
  [
    // วังหน้า -> วัดเขมาฯ -> แวะตลาดบางเขน -> ผ่านวัดเขมาฯ อีกครั้ง -> กรุงเก่า -> ท่าเรือ
    { mode: "motorboat", path: rama5RiverToKhema },
    { mode: "motorboat", path: rama5KhemaToBangKhenMouth },
    { mode: "motorboat", path: rama5BangKhen },
    { mode: "motorboat", path: reversed(rama5BangKhen) },
    { mode: "motorboat", path: rama5RiverFromBangKhenMouth },
    { mode: "motorboat", path: rama5Saraburi },
    // เรือกลับจากสระบุรีถึงท่าเรือ (ใช้ในการจำลองเท่านั้น ไม่วาดเป็นเส้นขากลับ)
    { mode: "motorboat", path: reversed(rama5Saraburi) },
    { mode: "train", path: smallRailway },
  ],
)

// ---- ไปพระบาท ของ เสฐียรโกเศศ ----
const sathiraLines = parseLines(sathirakosesRoutesRaw)
const sathiraRailway = sathiraLines.get("รถไฟกรุงเทพฯ-อยุธยา-ท่าเรือ")
const sathiraSmallRailway = sathiraLines.get("ทางรถไฟเล็ก")
const phahonyothin = parseLines(phahonyothinRaw).get(
  "ถนนพหลโยธิน (อนุสาวรีย์ชัยสมรภูมิ - พระพุทธบาท)",
)
const sathirakoses = createRoute(
  "sathirakoses-pai-phra-bat",
  "ไปพระบาท ของ เสฐียรโกเศศ",
  pilgrimageMapEras[2],
  "#8bc34a",
  parsePlaces(sathirakosesPointsRaw),
  [
    { leg: "outbound", mode: "train", path: reversed(sathiraRailway) },
    { leg: "outbound", mode: "train", path: sathiraSmallRailway },
    { leg: "return", mode: "train", path: reversed(sathiraSmallRailway) },
    { leg: "return", mode: "train", path: sathiraRailway },
    {
      leg: "second",
      mode: "car",
      path: phahonyothin,
      approximate: true,
      label: "ถนนพหลโยธิน (อนุสาวรีย์ชัยสมรภูมิ - พระพุทธบาท)",
    },
  ],
  [
    { mode: "train", path: reversed(sathiraRailway) },
    { mode: "train", path: sathiraSmallRailway },
  ],
)

// ---- เส้นทางเสด็จพระราชดำเนินสมัยกรุงศรีอยุธยา ----
const ayutthayaLines = parseLines(ayutthayaRoutesRaw)
const ayutthayaRiver = ayutthayaLines.get("อยุธยา")
const ayutthayaLand = ayutthayaLines.get("แนวถนนฝรั่งส่องกล้อง")
const ayutthaya = createRoute(
  "ayutthaya-royal-procession",
  "เส้นทางเสด็จพระราชดำเนินสมัยกรุงศรีอยุธยา",
  pilgrimageMapEras[0],
  "#e4572e",
  parsePlaces(ayutthayaPointsRaw, {
    extraLegNames: ["เมืองลพบุรี"],
    scenicOnRoute: true,
  }),
  [
    { leg: "outbound", mode: "boat", path: ayutthayaRiver },
    { leg: "outbound", mode: "elephant", path: ayutthayaLand },
    {
      leg: "second",
      mode: "elephant",
      // เส้นในไฟล์วาดจากพระพุทธบาทไปลพบุรี: กลับทิศให้การจำลองเริ่มจากลพบุรี
      path: reversed(ayutthayaLines.get("เส้นทางลพบุรีไปพระพุทธบาท")),
      label: "เส้นทางลพบุรีไปพระพุทธบาท",
    },
  ],
  [
    { mode: "boat", path: ayutthayaRiver },
    { mode: "elephant", path: ayutthayaLand },
  ],
)

// ---- บันทึกการเดินทาง ของ อ็องรี มูโอต์ (พ.ศ. 2401) ----
// แบ่งเป็น 4 เส้นทาง
// 1. ขาไปพระพุทธบาท (outbound): เรือจากบางรัก -> อยุธยา -> บ้านอรัญญิก แล้วขึ้นช้างไปท่าเรือ -> พระพุทธบาท
// 2. ขากลับจากพระพุทธบาท (return): ช้างกลับบ้านอรัญญิก
// 3. ขาไปพระพุทธฉาย (second): ล่องเรือจากบ้านอรัญญิกไปปากเพรียว (สระบุรี) แล้วเดินเท้าไปพระพุทธฉาย
// 4. ขากลับจากพระพุทธฉาย (secondReturn): เดินเท้ากลับปากเพรียว แล้วล่องเรือกลับบางกอก
const mouhotLines = parseLines(mouhotRoutesRaw)
const mouhotRiver = [
  mouhotLines.get("มูโอต์ ,จากกรุงเทพฯ"),
  mouhotLines.get("มูโอต์, ผ่านเกาะเกร็ด"),
  mouhotLines.get("มูโอต์ ,พ้นปากเกร็ดมา"),
  mouhotLines.get("มูโอต์, ผ่านอยุธยา"),
  mouhotLines.chained("มูโอต์ ,ถึงอรัญญิก"),
]
const mouhotElephant = mouhotLines.get("มูโอต์, จากบ้านอรัญญิก")
const mouhotLand = mouhotLines.get("แนวถนนฝรั่งส่องกล้อง")
const mouhotToSaraburi = mouhotLines.chained("มูโอต์, ไปสระบุรี")
const mouhot = createRoute(
  "henri-mouhot-travel-record",
  "บันทึกการเดินทาง ของ อ็องรี มูโอต์",
  pilgrimageMapEras[1],
  "#4f7cff",
  // ลำดับ 017-027: ช่วงไปเมืองสระบุรี ปากเพรียว และพระพุทธฉาย (หลังกลับจากพระพุทธบาท)
  // ลำดับ 028-031: ขากลับจากพระพุทธฉาย (ล่องเรือจากปากเพรียวกลับบางกอก)
  parsePlaces(mouhotPointsRaw, {
    secondOverrides: Array.from({ length: 11 }, (_, index) => 17 + index),
    secondReturnOverrides: [28, 29, 30, 31],
  }),
  [
    ...mouhotRiver.map((path) => ({ leg: "outbound" as const, mode: "boat" as const, path })),
    { leg: "outbound", mode: "elephant", path: mouhotElephant },
    { leg: "outbound", mode: "elephant", path: mouhotLand },
    { leg: "return", mode: "elephant", path: reversed(mouhotLand) },
    { leg: "return", mode: "elephant", path: reversed(mouhotElephant) },
    {
      leg: "secondReturn",
      mode: "walk",
      path: reversed(mouhotLines.get("มูโอต์, ไปพระฉาย")),
      label: "เดินเท้ากลับจากพระพุทธฉายมาปากเพรียว",
    },
    {
      leg: "secondReturn",
      mode: "boat",
      label: "ล่องเรือจากปากเพรียวกลับบางกอก",
      // ปากเพรียว -> บ้านอรัญญิก -> อยุธยา -> บางกอก
      path: [...mouhotRiver, mouhotToSaraburi]
        .reverse()
        .map(reversed)
        .reduce<L.LatLngTuple[]>((path, part) => [...path, ...part], []),
    },
    {
      leg: "second",
      mode: "boat",
      path: mouhotToSaraburi,
      label: "ล่องเรือจากบ้านอรัญญิกไปปากเพรียว (สระบุรี)",
    },
    {
      leg: "second",
      mode: "walk",
      path: mouhotLines.get("มูโอต์, ไปพระฉาย"),
      label: "เดินเท้าจากปากเพรียวไปพระพุทธฉาย (เขาปถวี)",
    },
  ],
  [
    ...mouhotRiver.map((path) => ({ mode: "boat" as const, path })),
    { mode: "elephant", path: mouhotElephant },
    { mode: "elephant", path: mouhotLand },
  ],
)

// ---- โคลงลิลิตดั้นตำนานพระพุทธบาท ----
// เรื่องนี้มีเฉพาะสถานที่ที่กล่าวถึง (ไม่มีเส้นทางการเดินทาง) และรมณียสถานรอบพระพุทธบาท
const tamnan = createRoute(
  "khlong-lilit-tamnan-phra-phutthabat",
  "โคลงลิลิตดั้นตำนานพระพุทธบาท",
  pilgrimageMapEras[2],
  "#9c6b3f",
  // รมณียสถานแสดงทั้งในบทพระพุทธบาทและในส่วนการเดินทาง (เป็นจุดกล่าวถึง)
  parsePlaces(tamnanPointsRaw, { scenicOnRoute: "mentioned" }),
  [],
  [],
)

export const pilgrimageMaps: PilgrimageMap[] = [
  ayutthaya,
  sunthornPhu,
  mouhot,
  naiChat,
  watRuak,
  rama5,
  tamnan,
  sathirakoses,
]

export const defaultRouteId = sunthornPhu.id

// ---- รมณียสถานรอบพระพุทธบาท แยกตามวรรณกรรม ----
const mondopCenter: L.LatLngTuple = [
  mondopCoordinates.latitude,
  mondopCoordinates.longitude,
]
const genericPhraPhutthabat = sunthornPhu.places.find(isPhraPhutthabat)!

export const scenicMaps: PilgrimageMap[] = pilgrimageMaps
  .filter((route) => route.scenicPlaces.length > 0)
  .map((route) => {
    const phraPhutthabat =
      route.places.find(isPhraPhutthabat) ?? {
        ...genericPhraPhutthabat,
        literature: route.name,
        era: route.era,
      }
    return {
      ...route,
      id: `${route.id}--scenic`,
      places: [{ ...phraPhutthabat, showLabel: true }, ...route.scenicPlaces],
      scenicPlaces: [],
      segments: [],
      journey: [],
      center: mondopCenter,
    }
  })

// ---- บทสรุป: เส้นทางร่วม (corridor) ----
// รวมเส้นของหลายเรื่องที่ใช้แม่น้ำ/ถนน/ทางรถไฟเดียวกันเป็นเส้นเดียว แล้วผูกกับ "แถวที่" ใน
// src/customize/09-summary/edges.csv (แถวข้อมูลแรก = 1) ชื่อเส้นทางร่วมแก้ได้ใน 09-summary/text.ts
export type SummaryKind = "river" | "land" | "walk" | "rail" | "road"
export type SummaryCorridor = {
  id: string
  kind: SummaryKind
  path: L.LatLngTuple[]
  rows: number[]
}
const aranyik: L.LatLngTuple = [14.51146, 100.64952]
const thaRuea: L.LatLngTuple = [14.5611, 100.71864]
const riverStart = sunthornPhuRiver[0]
const riverEnd = sunthornPhuRiver[sunthornPhuRiver.length - 1]
const mainRailwayEnd = mainRailway[mainRailway.length - 1]
// รอบเกาะเมืองอยุธยา: แยกคลองตะเคียน (ใต้เกาะ) · ปลายคลองตะเคียน · ปากแม่น้ำป่าสัก (มุมตะวันออกเฉียงเหนือ)
const ayutthayaSouthFork: L.LatLngTuple = [14.31985, 100.57143]
const takhianEnd: L.LatLngTuple = [14.33948, 100.54855]
const paSakMouth: L.LatLngTuple = [14.36465, 100.58053]
// ทางน้ำฝั่งตะวันออกของเกาะ (เรื่องอื่นที่ไม่ใช่สุนทรภู่) ต่อปลายให้ชนเส้นของสุนทรภู่พอดี
const ayutthayaEastSide: L.LatLngTuple[] = [
  ayutthayaSouthFork,
  ...sliceBetween(mouhotLines.get("มูโอต์, ผ่านอยุธยา"), ayutthayaSouthFork, paSakMouth).slice(1, -1),
  paSakMouth,
]
const corridorPaths: Record<string, { kind: SummaryKind; path: L.LatLngTuple[] }> = {
  "bkk-khema": { kind: "river", path: sliceBetween(sunthornPhuRiver, riverStart, watKhema) },
  "khema-ayutthaya": {
    kind: "river",
    path: sliceBetween(sunthornPhuRiver, watKhema, ayutthayaSouthFork),
  },
  // สุนทรภู่: คลองตะเคียน แล้วอ้อมเกาะเมืองด้านตะวันตกและด้านเหนือ
  "khlong-takhian": {
    kind: "river",
    path: sliceBetween(sunthornPhuRiver, ayutthayaSouthFork, takhianEnd),
  },
  "ayutthaya-west": {
    kind: "river",
    path: sliceBetween(sunthornPhuRiver, takhianEnd, ayutthayaIsland),
  },
  "ayutthaya-north": {
    kind: "river",
    path: sliceBetween(sunthornPhuRiver, ayutthayaIsland, paSakMouth),
  },
  // เรื่องอื่น: ขึ้นตามลำน้ำฝั่งตะวันออกของเกาะเมือง
  "ayutthaya-east": { kind: "river", path: ayutthayaEastSide },
  "ayutthaya-aranyik": {
    kind: "river",
    path: sliceBetween(sunthornPhuRiver, paSakMouth, aranyik),
  },
  "aranyik-tharuea": { kind: "river", path: sliceBetween(sunthornPhuRiver, aranyik, riverEnd) },
  "tharuea-saraburi": { kind: "river", path: rama5Saraburi },
  bangkhen: { kind: "river", path: rama5BangKhen },
  "old-road": { kind: "land", path: oldLandRoad },
  "aranyik-land": { kind: "land", path: mouhotElephant },
  lopburi: { kind: "land", path: ayutthayaLines.get("เส้นทางลพบุรีไปพระพุทธบาท") },
  "phrachai-walk": { kind: "walk", path: mouhotLines.get("มูโอต์, ไปพระฉาย") },
  "rail-bkk-ayutthaya": {
    kind: "rail",
    path: reversed(sliceBetween(mainRailway, ayutthayaStation, mainRailwayEnd)),
  },
  "rail-ayutthaya-tharuea": {
    kind: "rail",
    path: reversed(sliceBetween(mainRailway, mainRailway[0], ayutthayaStation)),
  },
  "small-rail": { kind: "rail", path: smallRailway },
  phahonyothin: { kind: "road", path: phahonyothin },
}
// แถวใน edges.csv -> เส้นทางร่วมที่แถวนั้นผ่าน
// ทางน้ำกรุงเทพฯ - ท่าเรือ: ผ่านเกาะเมืองอยุธยาทางฝั่งตะวันออก (สุนทรภู่ใช้คลองตะเคียนแทน)
const riverBkkToTharuea = [
  "bkk-khema",
  "khema-ayutthaya",
  "ayutthaya-east",
  "ayutthaya-aranyik",
  "aranyik-tharuea",
]
const rowCorridors: Record<number, string[]> = {
  1: ["lopburi"],
  2: ["lopburi"],
  // สมัยอยุธยา: ออกจากเกาะเมืองทางด้านเหนือ
  3: ["ayutthaya-north", "ayutthaya-aranyik", "aranyik-tharuea", "old-road"],
  4: ["ayutthaya-north", "ayutthaya-aranyik", "aranyik-tharuea", "old-road"],
  5: ["ayutthaya-north", "ayutthaya-aranyik", "aranyik-tharuea", "old-road"],
  6: ["old-road"],
  7: ["old-road"],
  // สุนทรภู่: คลองตะเคียน อ้อมเกาะเมืองด้านตะวันตกและเหนือ
  8: [
    "bkk-khema",
    "khema-ayutthaya",
    "khlong-takhian",
    "ayutthaya-west",
    "ayutthaya-north",
    "ayutthaya-aranyik",
    "aranyik-tharuea",
  ],
  // สุนทรภู่: ทางลัดคลองตะเคียน (ขาไป)
  9: ["khlong-takhian"],
  10: ["old-road"],
  11: riverBkkToTharuea,
  12: ["old-road"],
  13: ["tharuea-saraburi"],
  14: ["bkk-khema", "khema-ayutthaya", "ayutthaya-east", "ayutthaya-aranyik"],
  15: [...riverBkkToTharuea, "tharuea-saraburi"],
  16: ["aranyik-land", "old-road"],
  17: ["aranyik-tharuea", "tharuea-saraburi"],
  18: ["phrachai-walk"],
  19: ["old-road"],
  20: ["bkk-khema"],
  21: ["bangkhen"],
  22: [
    "khema-ayutthaya",
    "ayutthaya-east",
    "ayutthaya-aranyik",
    "aranyik-tharuea",
    "tharuea-saraburi",
  ],
  23: ["tharuea-saraburi"],
  24: ["small-rail"],
  25: ["ayutthaya-aranyik", "aranyik-tharuea"],
  26: ["rail-bkk-ayutthaya"],
  27: ["rail-bkk-ayutthaya", "rail-ayutthaya-tharuea", "small-rail"],
  28: ["phahonyothin"],
}
// แถวใน edges.csv -> เรื่อง (ใช้สีของเรื่องในรายละเอียด)
export const summaryRowRoute = (row: number) =>
  row <= 7
    ? ayutthaya
    : row <= 10
      ? sunthornPhu
      : row <= 13
        ? naiChat
        : row <= 18
          ? mouhot
          : row <= 19
            ? watRuak
            : row <= 26
              ? rama5
              : sathirakoses
export const summaryCorridors: SummaryCorridor[] = Object.entries(corridorPaths).map(
  ([id, corridor]) => ({
    id,
    ...corridor,
    rows: Object.entries(rowCorridors)
      .filter(([, ids]) => ids.includes(id))
      .map(([row]) => Number(row)),
  }),
)
