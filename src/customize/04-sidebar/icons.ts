// ไอคอนในแผงด้านซ้าย · ดูไอคอนได้ที่ https://lucide.dev/icons
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flag,
  Landmark,
  Pause,
  Play,
  Route,
} from "lucide-react"

export const sidebarIcons = {
  // ไอคอนของแต่ละบท (เรียงตาม บทนำ, พระพุทธบาท, การเดินทาง, บทสรุป)
  chapters: [BookOpen, Landmark, Route, Flag],
  scenic: Landmark,
  route: Route,
  play: Play,
  pause: Pause,
  previous: ChevronLeft,
  next: ChevronRight,
  listArrow: ChevronRight,
  finish: Flag,
}
