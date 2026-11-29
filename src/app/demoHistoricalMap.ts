import type { PilgrimageMap } from "./pilgrimageMaps"

export const demoBounds: [[number, number], [number, number]] = [[13.68, 100.39], [14.81, 100.94]]

export function createDemoHistoricalMap(route: PilgrimageMap) {
  const canvas = document.createElement("canvas")
  canvas.width = 900
  canvas.height = 1700
  const context = canvas.getContext("2d")
  if (!context) return ""
  const [[south, west], [north, east]] = demoBounds
  const mercator = (latitude: number) => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360))
  const position = ([latitude, longitude]: [number, number, number?]) => [(longitude - west) / (east - west) * canvas.width, (mercator(north) - mercator(latitude)) / (mercator(north) - mercator(south)) * canvas.height]
  context.fillStyle = "#e5d1a5"
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.strokeStyle = "#876b3c"
  context.lineWidth = 3
  context.strokeRect(18, 18, 864, 1664)
  context.strokeRect(27, 27, 846, 1646)
  context.strokeStyle = "#9c83532b"
  context.lineWidth = 1
  for (let index = 1; index < 10; index++) {
    context.beginPath()
    context.moveTo(index * 90, 28)
    context.lineTo(index * 90, 1672)
    context.stroke()
    context.beginPath()
    context.moveTo(28, index * 167)
    context.lineTo(872, index * 167)
    context.stroke()
  }
  const drawPath = (path: PilgrimageMap["segments"][number]["path"], color: string, dashed: boolean) => {
    context.beginPath()
    path.forEach((point, index) => { const [horizontal, vertical] = position(point); if (index === 0) context.moveTo(horizontal, vertical); else context.lineTo(horizontal, vertical) })
    context.strokeStyle = color
    context.lineWidth = dashed ? 5 : 8
    context.lineCap = "round"
    context.setLineDash(dashed ? [12, 10] : [])
    context.stroke()
    context.setLineDash([])
  }
  route.segments
    .filter((segment) => segment.leg === "outbound")
    .forEach((segment) => drawPath(segment.path, segment.mode === "boat" || segment.mode === "motorboat" ? "#617f87" : "#956344", segment.mode !== "boat" && segment.mode !== "motorboat"))
  context.font = '24px "IBM Plex Sans Thai", sans-serif'
  route.places.forEach((place) => {
    const [horizontal, vertical] = position(place.coordinates)
    context.beginPath()
    context.arc(horizontal, vertical, 7, 0, Math.PI * 2)
    context.fillStyle = "#715031"
    context.fill()
    context.fillText(place.name, Math.min(horizontal + 16, 620), vertical - 14)
  })
  context.textAlign = "center"
  context.font = 'bold 28px "IBM Plex Sans Thai", sans-serif'
  context.fillText("แผนที่เส้นทางแสวงบุญ · ฉบับจำลอง", 450, 74)
  context.font = '20px "IBM Plex Sans Thai", sans-serif'
  context.fillText("สร้างจากแนวเส้นทางในแอป ไม่ใช่เอกสารประวัติศาสตร์", 450, 1635)
  return canvas.toDataURL("image/png")
}
