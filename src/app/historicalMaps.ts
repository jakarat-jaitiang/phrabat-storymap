import historicalMap001 from "../imports/historical-maps/historical-map-001.png"
import historicalMap002 from "../imports/historical-maps/historical-map-002.png"
import historicalMap003 from "../imports/historical-maps/historical-map-003.png"
import historicalMap004 from "../imports/historical-maps/historical-map-004.png"
import historicalMap005 from "../imports/historical-maps/historical-map-005.png"
import historicalMap006 from "../imports/historical-maps/historical-map-006.png"

export type HistoricalMap = {
  id: string
  name: string
  image: string
  bounds: [[number, number], [number, number]]
  alt: string
}

export const historicalMaps: HistoricalMap[] = [
  {
    id: "historical-map-001",
    name: "ระวาง 1",
    image: historicalMap001,
    bounds: [
      [14.54540945265, 100.69889337075],
      [14.69673939995, 100.83717819075],
    ],
    alt: "แผนที่อ้างอิงทางประวัติศาสตร์ระวาง 1 แสดงแนวลำน้ำ ถนน และเขตพื้นที่",
  },
  {
    id: "historical-map-002",
    name: "ระวาง 2",
    image: historicalMap002,
    bounds: [
      [14.69017968855, 100.77511261395],
      [14.74715648245, 100.81395339355],
    ],
    alt: "แผนที่อ้างอิงทางประวัติศาสตร์ระวาง 2 บริเวณตำบลขุนโขลน อำเภอพระพุทธบาท จังหวัดสระบุรี",
  },
  {
    id: "historical-map-003",
    name: "ระวาง 3",
    image: historicalMap003,
    bounds: [
      [14.54459703305, 100.70098368545],
      [14.73173829605, 100.81447923125],
    ],
    alt: "แผนที่อ้างอิงทางประวัติศาสตร์ระวาง 3 แสดงเส้นทางจากท่าเรือไปพระพุทธบาท",
  },
  {
    id: "historical-map-004",
    name: "ระวาง 4",
    image: historicalMap004,
    bounds: [
      [14.7022616699, 100.7744153909],
      [14.7341036619, 100.8081741433],
    ],
    alt: "แผนที่อ้างอิงทางประวัติศาสตร์ระวาง 4 แสดงบริเวณวัดพระพุทธบาทและภูมิประเทศโดยรอบ",
  },
  {
    id: "historical-map-005",
    name: "ระวาง 5",
    image: historicalMap005,
    bounds: [
      [14.71431345735, 100.7849408024],
      [14.72269752345, 100.7923418272],
    ],
    alt: "แผนผังบริเวณพระพุทธบาทและอาคารสำคัญโดยรอบ ระวาง 5",
  },
  {
    id: "historical-map-006",
    name: "ระวาง 6",
    image: historicalMap006,
    bounds: [
      [14.58350450755, 100.7161745283],
      [14.64447996505, 100.7539134493],
    ],
    alt: "แผนที่เมืองตัดสิน เมืองสวรรคโลก หรือเมืองปันตปะ ระวาง 6",
  },
]
