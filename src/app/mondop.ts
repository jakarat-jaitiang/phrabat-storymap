export const mondopCoordinates = {
  longitude: 100.78860108746306,
  latitude: 14.718421661578134,
} as const

// ความสูงจริงของมณฑปพระพุทธบาท (เมตร) ตั้งแต่พื้นลานถึงยอด
export const MONDOP_HEIGHT = 37.25

const colors = {
  stone: "#d8d2c3",
  white: "#f3efe4",
  whiteShade: "#e7e0cf",
  gold: "#e9c262",
  goldLight: "#f5d987",
  goldDeep: "#c9973a",
  bronze: "#a8752c",
  lacquer: "#5b2d18",
  marble: "#e4dac3",
  red: "#a83a22",
  redDeep: "#7c2817",
}

/**
 * แบบจำลองมณฑปพระพุทธบาทอย่างง่ายด้วย fill-extrusion (หน่วยเมตร)
 * สัดส่วนอ้างอิงจากภาพถ่าย: ฐานไพทียกสูง · เรือนธาตุมีเสาทองล้อมรอบ ·
 * หลังคาซ้อนชั้น 7 ชั้นพร้อมบราลีที่มุม · ส่วนระฆัง/บัลลังก์สีแดง · ปล้องไฉน ปลี และยอดแหลม
 * ความสูงรวม 37.25 เมตร
 */
export function createMondop(): GeoJSON.FeatureCollection {
  const { longitude, latitude } = mondopCoordinates
  const features: GeoJSON.Feature[] = []
  const metresPerDegreeLongitude = 111320 * Math.cos((latitude * Math.PI) / 180)
  const point = (east: number, north: number) => [
    longitude + east / metresPerDegreeLongitude,
    latitude + north / 111320,
  ]
  const add = (
    ring: [number, number][],
    base: number,
    height: number,
    color: string,
  ) => {
    const coordinates = ring.map(([east, north]) => point(east, north))
    coordinates.push(coordinates[0])
    features.push({
      type: "Feature",
      properties: { base, height, color },
      geometry: { type: "Polygon", coordinates: [coordinates] },
    })
  }
  // กล่องสี่เหลี่ยม (กึ่งกลางที่ east, north)
  const block = (
    east: number,
    north: number,
    width: number,
    depth: number,
    base: number,
    height: number,
    color: string,
  ) =>
    add(
      [
        [east - width / 2, north - depth / 2],
        [east + width / 2, north - depth / 2],
        [east + width / 2, north + depth / 2],
        [east - width / 2, north + depth / 2],
      ],
      base,
      height,
      color,
    )
  // ผังย่อมุม (ไม้สิบสอง): สี่เหลี่ยมจัตุรัสที่บากมุมทั้งสี่
  const redented = (
    width: number,
    notch: number,
    base: number,
    height: number,
    color: string,
  ) => {
    const h = width / 2
    const s = Math.min(notch, h / 2)
    add(
      [
        [-h + s, -h],
        [h - s, -h],
        [h - s, -h + s],
        [h, -h + s],
        [h, h - s],
        [h - s, h - s],
        [h - s, h],
        [-h + s, h],
        [-h + s, h - s],
        [-h, h - s],
        [-h, -h + s],
        [-h + s, -h + s],
      ],
      base,
      height,
      color,
    )
  }

  // ---- ลานและกำแพงแก้ว ----
  block(0, 0, 36, 36, 0, 1.2, colors.stone)
  for (const side of [-1, 1]) {
    block(0, side * 17.6, 36, 0.8, 1.2, 2.2, colors.white)
    block(side * 17.6, 0, 0.8, 36, 1.2, 2.2, colors.white)
  }
  // เสาหัวเม็ดที่มุมกำแพงแก้ว
  for (const east of [-17.6, 17.6])
    for (const north of [-17.6, 17.6])
      block(east, north, 1.3, 1.3, 1.2, 3.0, colors.whiteShade)

  // ---- ฐานไพที (ยกสูง ย่อมุม สีขาว คาดแถบทอง) ----
  redented(24, 2.4, 1.2, 4.5, colors.white)
  redented(24.8, 2.4, 4.5, 5.0, colors.goldDeep)
  redented(21.5, 2.1, 5.0, 7.6, colors.whiteShade)
  redented(22.2, 2.1, 7.6, 8.0, colors.gold)
  redented(19.5, 1.9, 8.0, 8.4, colors.marble)
  // บันไดนาคทั้งสี่ทิศ
  for (const [east, north, width, depth] of [
    [0, -14.5, 4.2, 5],
    [0, 14.5, 4.2, 5],
    [-14.5, 0, 5, 4.2],
    [14.5, 0, 5, 4.2],
  ] as const) {
    for (let step = 0; step < 4; step++) {
      const inset = step * 1.1
      // ขั้นที่สูงขึ้นจะสั้นลงเข้าหาตัวฐาน
      const along = (value: number) =>
        value === 0 ? 0 : value - (Math.sign(value) * inset) / 2
      block(
        along(east),
        along(north),
        east === 0 ? width : width - inset,
        north === 0 ? depth : depth - inset,
        1.2,
        1.2 + 1.8 * (step + 1),
        step % 2 ? colors.whiteShade : colors.white,
      )
      // ราวบันได (นาค) ลดระดับตามขั้น
      for (const side of [-1, 1]) {
        const offset = (east === 0 ? width : depth) / 2 + 0.25
        block(
          east === 0 ? side * offset : along(east),
          north === 0 ? side * offset : along(north),
          east === 0 ? 0.5 : width - inset,
          north === 0 ? 0.5 : depth - inset,
          1.2,
          1.2 + 1.8 * (step + 1) + 0.7,
          colors.goldDeep,
        )
      }
    }
  }

  // ---- เรือนธาตุและเสาทองรอบมณฑป ----
  const pillarBase = 8.4
  const eave = 14.6
  redented(9.6, 1.1, pillarBase, eave, colors.lacquer)
  // ซุ้มประตูทองที่ผนังเรือนธาตุทั้งสี่ด้าน
  for (const side of [-1, 1]) {
    block(0, side * 4.85, 2.4, 0.3, pillarBase, 13.2, colors.goldDeep)
    block(side * 4.85, 0, 0.3, 2.4, pillarBase, 13.2, colors.goldDeep)
  }
  const colonnade = 6.5
  const pillarPositions = [-6.5, -4.33, -2.17, 0, 2.17, 4.33, 6.5]
  const pillars = new Map<string, [number, number]>()
  for (const along of pillarPositions)
    for (const position of [
      [along, -colonnade],
      [along, colonnade],
      [-colonnade, along],
      [colonnade, along],
    ] as [number, number][])
      pillars.set(position.join(","), position) // เสามุมนับครั้งเดียว
  {
    for (const [east, north] of pillars.values()) {
      block(east, north, 1.0, 1.0, pillarBase, pillarBase + 0.6, colors.redDeep) // ฐานเสา
      block(east, north, 0.75, 0.75, pillarBase + 0.6, eave - 0.5, colors.gold) // ตัวเสา
      block(east, north, 1.1, 1.1, eave - 0.5, eave, colors.goldLight) // บัวหัวเสา
    }
  }
  // คานรับชายคา
  block(0, 0, 14.4, 14.4, eave, 15.0, colors.bronze)
  redented(15.8, 1.4, 15.0, 15.5, colors.goldLight)

  // ---- หลังคาซ้อนชั้น 7 ชั้น ----
  const roofBase = 15.5
  const roofTop = 23.8
  const tiers = 7
  const tierHeight = (roofTop - roofBase) / tiers
  for (let tier = 0; tier < tiers; tier++) {
    const width = 14.6 - tier * 1.25
    const base = roofBase + tier * tierHeight
    // ลูกฟักสีแดงคล้ำ แล้วกระจังทองยื่นออก
    redented(width - 1.0, 1.1, base, base + tierHeight * 0.45, colors.redDeep)
    redented(width, 1.2, base + tierHeight * 0.45, base + tierHeight, tier % 2 ? colors.goldDeep : colors.gold)
    // บราลี/กระจังที่มุมและกลางด้าน
    const h = width / 2 - 0.35
    const finialTop = base + tierHeight + 0.7 - tier * 0.04
    for (const [east, north] of [
      [-h, -h],
      [h, -h],
      [h, h],
      [-h, h],
      [0, -h],
      [0, h],
      [-h, 0],
      [h, 0],
    ])
      block(east, north, 0.32, 0.32, base + tierHeight, finialTop, colors.goldLight)
  }

  // ---- บัลลังก์/ส่วนระฆังสีแดงขอบทอง ----
  redented(5.6, 0.7, roofTop, roofTop + 0.35, colors.goldLight)
  redented(5.0, 0.6, roofTop + 0.35, roofTop + 1.9, colors.red)
  for (const side of [-1, 1]) {
    block(0, side * 2.5, 1.2, 0.12, roofTop + 0.5, roofTop + 1.75, colors.goldLight)
    block(side * 2.5, 0, 0.12, 1.2, roofTop + 0.5, roofTop + 1.75, colors.goldLight)
  }
  redented(5.4, 0.7, roofTop + 1.9, roofTop + 2.2, colors.gold)
  redented(4.2, 0.5, roofTop + 2.2, roofTop + 2.5, colors.goldDeep)
  redented(3.4, 0.4, roofTop + 2.5, roofTop + 2.8, colors.gold)

  // ---- ปล้องไฉน ----
  const ringBase = roofTop + 2.8 // 26.6
  const rings = 12
  const ringHeight = 0.55
  for (let ring = 0; ring < rings; ring++) {
    const width = 2.6 - ring * 0.17
    const base = ringBase + ring * ringHeight
    block(0, 0, width, width, base, base + ringHeight * 0.55, colors.goldLight)
    block(0, 0, width * 0.82, width * 0.82, base + ringHeight * 0.55, base + ringHeight, colors.goldDeep)
  }

  // ---- ปลี ยอดแหลม และลูกแก้ว ----
  const budBase = ringBase + rings * ringHeight // 33.2
  for (let step = 0; step < 5; step++) {
    const width = 0.62 - step * 0.08
    block(0, 0, width, width, budBase + step * 0.4, budBase + (step + 1) * 0.4, colors.gold)
  }
  const needleBase = budBase + 2.0 // 35.2
  block(0, 0, 0.16, 0.16, needleBase, MONDOP_HEIGHT - 0.3, colors.goldLight)
  block(0, 0, 0.3, 0.3, MONDOP_HEIGHT - 0.3, MONDOP_HEIGHT, colors.goldLight)

  return { type: "FeatureCollection", features }
}
