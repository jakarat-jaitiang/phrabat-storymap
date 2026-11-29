// ไอคอนการ์ด "สำรวจต่อ" ในบทนำ (ตามหมายเลขบท) · ดูไอคอนได้ที่ https://lucide.dev/icons
import { ArrowRight, Flag, Landmark, Route } from "lucide-react"

export const introIcons = {
  chapters: { 1: Landmark, 2: Route, 3: Flag } as Record<number, typeof Route>,
  arrow: ArrowRight,
}
