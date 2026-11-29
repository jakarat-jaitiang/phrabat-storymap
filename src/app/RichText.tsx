import { Fragment, type ReactNode } from "react"
import { keepTogether } from "../customize/01-theme/keep-together"

// วลีที่ห้ามตัดบรรทัด เรียงยาวก่อน เพื่อจับวลีที่ยาวที่สุดก่อน
const phrases = [...keepTogether].sort((a, b) => b.length - a.length)
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
const phrasePattern = phrases.length
  ? new RegExp(`(${phrases.map(escape).join("|")})`, "g")
  : null

// ห่อวลีที่ห้ามตัดบรรทัด (src/customize/01-theme/keep-together.ts)
function keepPhrases(text: string, keyPrefix: string): ReactNode[] {
  if (!phrasePattern) return [text]
  return text.split(phrasePattern).map((part, index) =>
    phrases.includes(part) ? (
      <span key={`${keyPrefix}-${index}`} className="keep-together">
        {part}
      </span>
    ) : (
      <Fragment key={`${keyPrefix}-${index}`}>{part}</Fragment>
    ),
  )
}

// ข้อความที่มีตัวหนาบางส่วน: ครอบคำที่ต้องการด้วย ** (ดอกจัน 2 ตัว) เช่น
//   "การเดินทางไป**พระพุทธบาท**ในสมัยอยุธยา" → คำว่า พระพุทธบาท เป็นตัวหนา
// ใช้ได้กับย่อหน้า/คำโปรย/คำอธิบายในไฟล์ src/customize/*/text.ts และข้อความ text ในข้อมูลสถานที่
export function RichText({ text }: { text: string }) {
  // ไม่ให้ "ๆ" ตกไปขึ้นบรรทัดใหม่แยกจากคำข้างหน้า
  const parts = text.replace(/ ๆ/g, "\u00a0ๆ").split(/(\*\*[^*]+?\*\*)/g)
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
          <strong key={index} className="rich-bold">
            {keepPhrases(part.slice(2, -2), `b${index}`)}
          </strong>
        ) : (
          <Fragment key={index}>{keepPhrases(part, `t${index}`)}</Fragment>
        ),
      )}
    </>
  )
}

// ข้อความล้วน (ตัด ** ออก) สำหรับที่ที่แสดงตัวหนาไม่ได้ เช่น คำอธิบายสำหรับโปรแกรมอ่านหน้าจอ
export const plainText = (text: string) => text.replace(/\*\*([^*]+?)\*\*/g, "$1")
