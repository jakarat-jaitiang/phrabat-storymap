import { isPhraPhutthabat, type Place } from "./pilgrimageMaps"

// mondop = พระพุทธบาท · star = จุดสำคัญ · dot = จุดตามรายทาง
// mentioned = จุดกล่าวถึง (สี่เหลี่ยมจาง) · scenic = รมณียสถาน (วงกลม)
// รูปทรงหมุดแก้ได้ใน src/customize/05-map/markers.ts
import {
  mentionedSvg,
  mondopSvg,
  starSvg,
  type PinKind,
} from "../customize/05-map/markers"
export {
  mentionedSvg,
  mondopSvg,
  pinSize,
  scenicLegendColor,
  starSvgPath,
  type PinKind,
} from "../customize/05-map/markers"

export const pinKind = (place: Place): PinKind =>
  // จุดที่เพียงมองเห็นพระพุทธบาท (เช่น ทิวเขาพระพุทธบาท) ไม่ใช้ไอคอนมณฑป
  // แต่ตัววัดพระพุทธบาทที่ถูกกล่าวถึง (เช่น ในโคลงลิลิตดั้น) ยังใช้มณฑป
  isPhraPhutthabat(place) &&
  (!place.mentioned || place.literaryName.includes("พระพุทธบาท") && !place.literaryName.startsWith("ทิว"))
    ? "mondop"
    : place.scenic
      ? "scenic"
      : place.mentioned
        ? "mentioned"
        : place.importance === "major"
          ? "star"
          : "dot"

export function placeIconHtml(
  place: Place,
  options: {
    color: string
    selected?: boolean
    label?: string
    labelClass?: string
  },
) {
  const kind = pinKind(place)
  const glyph =
    kind === "star"
      ? starSvg
      : kind === "mondop"
        ? mondopSvg
        : kind === "mentioned"
          ? mentionedSvg
          : ""
  const label = options.label
    ? `<span class="map-place-label ${options.labelClass ?? ""}">${options.label}</span>`
    : ""
  return `<span class="map-pin map-pin-${kind}${
    options.selected ? " is-selected" : ""
  }" style="--pin-color:${options.color}">${glyph}</span>${label}`
}

// จุดหลายจุดที่พิกัดเดียวกัน (เช่น วรรณกรรมหลายเล่มกล่าวถึงสถานที่เดียวกัน) จะซ้อนทับจนมองเห็นจุดเดียว
// จึงกระจายหมุดออกเป็นวงรอบพิกัดจริงเล็กน้อย (หน่วย px; ใช้เฉพาะการแสดงผล พิกัดข้อมูลไม่เปลี่ยน)
// หมุดพระพุทธบาทอยู่กลางเสมอ
export function stackOffsets(
  entries: { key: string; place: Place }[],
): Map<string, [number, number]> {
  const groups = new Map<string, { key: string; place: Place }[]>()
  for (const entry of entries) {
    const [latitude, longitude] = entry.place.coordinates
    const cell = `${latitude.toFixed(5)},${longitude.toFixed(5)}`
    groups.set(cell, [...(groups.get(cell) ?? []), entry])
  }
  const offsets = new Map<string, [number, number]>()
  for (const group of groups.values()) {
    if (group.length < 2) continue
    const around = group.filter(({ place }) => pinKind(place) !== "mondop")
    const hasCenter = around.length < group.length
    if (around.length < 2 && !hasCenter) continue
    const radius = hasCenter ? 25 : Math.max(11, around.length * 5)
    around.forEach(({ key }, index) => {
      // 2 จุด: ซ้าย-ขวา · มากกว่านั้น: เริ่มด้านบนแล้ววนตามเข็มนาฬิกา
      const angle =
        (around.length === 2 && !hasCenter ? Math.PI : -Math.PI / 2) +
        (index * 2 * Math.PI) / around.length
      offsets.set(key, [
        Math.round(Math.cos(angle) * radius),
        Math.round(Math.sin(angle) * radius),
      ])
    })
  }
  return offsets
}
