// ไอคอนปุ่มบนแผนที่ · ดูไอคอนได้ที่ https://lucide.dev/icons
// (ไอคอนหมุดสถานที่บนแผนที่ อยู่ในไฟล์ markers.ts)
import {
  Info,
  Layers,
  ListTree,
  LoaderCircle,
  Maximize,
  Minus,
  Mountain,
  Navigation,
  Plus,
  Route,
  Satellite,
  Landmark,
} from "lucide-react"

export const mapIcons = {
  topography: Mountain,
  satellite: Satellite,
  tools: Layers,
  zoomIn: Plus,
  zoomOut: Minus,
  showAll: Navigation,
  loading: LoaderCircle,
  goScenic: Landmark,
  zoomApproach: Route,
  fullscreen: Maximize,
  legend: ListTree,
  routeInfo: Info,
}
