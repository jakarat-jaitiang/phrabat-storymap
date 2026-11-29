// แผงด้านซ้าย (บนมือถือคือแผงด้านล่าง): เลือกบท เลือกเส้นทาง ตัวกรอง รายชื่อสถานที่ และปุ่มจำลอง
export const sidebarText = {
  panelLabel: "เรื่องราว",
  // ปุ่มดึงแผงขึ้น/ลงบนมือถือ
  expand: "เปิดเรื่องราว",
  collapse: "ย่อเรื่องราว",
  expandLabel: "ขยายแผงเรื่องราว",
  collapseLabel: "ย่อแผงเรื่องราว",
  // หัวแผง
  kicker: "Interactive Story Map",
  title: "มรรคาสายพระบาท",
  subtitle:
    "พลวัตการรับรู้เชิงพื้นที่ในการเดินทางสู่พระพุทธบาท จังหวัดสระบุรี ผ่านวรรณกรรมและบันทึกการเดินทาง ช่วงพุทธศตวรรษที่ 23-25",
  orderOf: (order: number, total: number) => `ลำดับ ${order} · ${total} จุด`,
  extraPoint: (total: number) => `จุดเพิ่มเติม · ${total} จุด`,
  stopOf: (index: number, total: number) => `จุดแวะที่ ${index} / ${total}`,
  // เลือกบท
  chapterLabel: "บทเรื่องราว",
  chapters: ["บทนำ", "พระพุทธบาท", "การเดินทาง", "บทสรุป"],
  // เลือกเส้นทาง
  scenicHeading: "รมณียสถาน โดยรอบพระพุทธบาท",
  routeHeading: "เส้นทางการเดินทาง",
  routeSectionLabel: "เส้นทางการเดินทาง",
  scenicNote:
    "ตำแหน่งรมณียสถานโดยรอบพระพุทธบาท แยกตามเส้นทางการเดินทางของวรรณกรรมแต่ละเรื่อง",
  showOnMap: "แสดงตำแหน่งจุดสถานที่บนแผนที่",
  noData: "ยังไม่มีข้อมูล",
  atLeastOne: "ต้องแสดงอย่างน้อย 1 เรื่อง",
  detailScenic: "ดูรายชื่อรมณียสถานจากวรรณกรรม",
  detailRoute: "ดูรายละเอียดและจำลองเส้นทางการเดินทางจากวรรณกรรม",
  legsHeading: "ช่วงการเดินทาง",
  booksHeading: "วรรณกรรม (เรื่อง)",
  presumedRoute: "เส้นทางโดยสันนิษฐาน",
  showAllBooks: "แสดงทุกเรื่อง",
  // รายชื่อสถานที่
  scenicPlaces: "รมณียสถานที่ได้กล่าวถึงในวรรณกรรม",
  routePlaces: "สถานที่ที่ได้กล่าวถึงในวรรณกรรม",
  placeCount: (count: number) => `${count} แห่ง`,
  placeCountFiltered: (shown: number, total: number) => `${shown} / ${total} แห่ง`,
  searchLabel: "ค้นหาสถานที่ในเส้นทาง",
  searchPlaceholder: "ค้นหาสถานที่ในเส้นทางนี้…",
  noMatchSensory: "ไม่พบสถานที่ที่ตรงกับตัวกรองประสาทสัมผัสบนเส้นทางนี้",
  noMatch: "ไม่พบสถานที่ในเส้นทางนี้",
  // ตัวกรองประสาทสัมผัส
  sensoryHeading: "ตัวกรองแยกตามประสาทสัมผัส",
  sensoryClear: "ล้างตัวกรอง",
  sensoryCount: "จำนวนประสาทสัมผัส",
  // แถบเลื่อนจำนวนประสาทสัมผัส (0–5 ด้าน)
  sensoryRangeMin: "จำนวนประสาทสัมผัสต่ำสุด",
  sensoryRangeMax: "จำนวนประสาทสัมผัสสูงสุด",
  sensoryRange: (min: number, max: number, places: number) =>
    `${min === max ? `${min}` : `${min}–${max}`} ด้าน พบ ${places} สถานที่`,
  sensoryCountTitle: (count: number, total: number) =>
    `สถานที่ที่ปรากฏประสาทสัมผัส ${count} อย่าง · ${total} แห่ง`,
  sensoryType: "ประเภทประสาทสัมผัส",
  sensoryModeLabel: "เงื่อนไขการกรองประเภทประสาทสัมผัส",
  sensoryAny: "มีอย่างใดอย่างหนึ่ง",
  sensoryAll: "มีครบทุกอย่างที่เลือก",
  // การจำลองการเดินทาง
  simulationLabel: "ควบคุมการจำลองเส้นทางการเดินทาง",
  arrived: "ถึงพระพุทธบาทแล้ว",
  kilometers: "กม.",
  timelineLabel: "ตำแหน่งการเดินทางจำลอง",
  follow: "ติดตามการเดินทาง",
  speedLabel: "ความเร็วการจำลอง",
  speed: (value: number) => `ความเร็ว ${value}×`,
  restart: "เริ่มต้นใหม่",
  placeInfo: "ข้อมูลตำแหน่งสถานที่ระหว่างเดินทาง",
  play: "จำลองการเดินทาง",
  pause: "พักการจำลอง",
  resume: "เล่นต่อ",
  noJourneyPointsOnly: "เรื่องนี้มีเฉพาะตำแหน่งสถานที่ที่กล่าวถึง ไม่มีเส้นทางการเดินทางให้จำลอง",
  noJourney: "เส้นทางนี้ยังไม่มีข้อมูลสำหรับจำลองการเดินทาง",
  // โหมดภารกิจ (เมื่อเลือกเส้นทางจากหน้าหลัก)
  quest: {
    home: "หน้าหลัก",
    backToRoute: "กลับไปเส้นทาง",
    kicker: (number: number, total: number) => `เส้นทางที่ ${number} จาก ${total}`,
    // ช่วงการเดินทาง (เลือกช่วงที่จะดูและจำลอง)
    legsTitle: "เลือกช่วงการเดินทาง",
    legStops: (count: number) => `แวะ ${count} แห่ง`,
    // รายชื่อสถานที่ตามลำดับการเดินทาง
    stopsTitle: "สถานที่ระหว่างทาง",
    mentioned: "กล่าวถึง",
    filters: "ค้นหาและกรองสถานที่",
    filtering: "กำลังกรอง",
    play: "ออกเดินทาง",
    // หน้าพระพุทธบาทของเส้นทางที่เลือก
    stepsLabel: "ขั้นตอนการเดินทาง",
    steps: ["ออกเดินทาง", "ถึงพระพุทธบาท", "สำรวจรมณียสถาน"],
    scenicKicker: "ปลายทาง",
    scenicTitle: "พระพุทธบาทและรมณียสถานโดยรอบ",
    scenicHint: (name: string) => `รมณียสถานรอบพระพุทธบาทที่ ${name} กล่าวถึง`,
    finish: "จบการเดินทาง กลับหน้าหลัก",
    // ปุ่มใน popup ระหว่างจำลอง
    resume: "เดินทางต่อ",
    exploreScenic: "สำรวจรมณียสถานรอบพระพุทธบาท",
    nextLeg: (name: string) => `ไปต่อ: ${name}`,
    otherLeg: (name: string) => `ดูเส้นทางย่อย: ${name}`,
    legDone: (name: string) => `จบช่วง${name}แล้ว`,
  },

  previous: "จุดก่อนหน้า",
  next: "จุดถัดไป",
}
