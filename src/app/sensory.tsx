import { popupIcons } from "../customize/06-popup/icons"
import { popupText } from "../customize/06-popup/text"
import type { ComponentType } from "react"
import type { SensoryType } from "./pilgrimageMaps"

// ประสาทสัมผัส 5 ด้าน (แยกออกจาก MapPopupContent.tsx เพื่อให้พรีวิวแบบแก้ไขสดอัปเดตได้ทันที)
export type SensoryIconProps = {
  size?: number
  "aria-hidden"?: boolean | "true" | "false"
}

export function NoseIcon({ size = 17, ...props }: SensoryIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 3c-.2 3.6-.9 6.9-2.2 9.7-.8 1.8.3 3.6 2.4 3.6h1.5" />
      <path d="M8.5 18.2c1 .8 2.1 1.2 3.5 1.2s2.5-.4 3.5-1.2" />
      <path d="M8.2 15.8c-.7.1-1.3.5-1.7 1" />
      <path d="M15.8 15.8c.7.1 1.3.5 1.7 1" />
    </svg>
  )
}

export function TongueIcon({ size = 17, ...props }: SensoryIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M5 9.5c2-1.5 4.3-2.3 7-2.3s5 .8 7 2.3c-1.8 2.6-4.2 3.9-7 3.9S6.8 12.1 5 9.5Z" />
      <path d="M9 13.1v1.7c0 3 1.3 5.2 3 5.2s3-2.2 3-5.2v-1.7" />
      <path d="M12 14v4" />
    </svg>
  )
}

// ชื่อ/คำอธิบายประสาทสัมผัส แก้ได้ใน src/customize/06-popup/text.ts
const S = popupText.senses
export const sensoryItems: {
  type: SensoryType
  label: string
  description: string
  Icon: ComponentType<SensoryIconProps>
}[] = [
  { type: "sight", ...S.sight, Icon: popupIcons.sight },
  { type: "sound", ...S.sound, Icon: popupIcons.sound },
  { type: "smell", ...S.smell, Icon: NoseIcon },
  { type: "taste", ...S.taste, Icon: TongueIcon },
  { type: "touch", ...S.touch, Icon: popupIcons.touch },
]

