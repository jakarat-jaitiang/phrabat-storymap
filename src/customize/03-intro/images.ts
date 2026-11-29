// รูปภาพในบทนำ
// cover = รูปใหญ่ใต้ชื่อเรื่อง · gallery = รูปเรียงต่อจากย่อหน้า (ไม่ใส่ = ไม่แสดง)
// ⚠ ต้องมีครบ 3 ส่วน: introCover, introGallery, introSideImages (ห้ามลบ ถ้าไม่ใช้ให้เว้นว่างไว้)

import cover from "./images/122464.jpg"
// ภาพพื้นหลังซ้าย-ขวา: วางไฟล์ใน images/ แล้วเอา // หน้าบรรทัดออก และแก้ชื่อไฟล์ให้ตรง
// import side1 from "./images/side1.jpg"
// import side2 from "./images/side2.jpg"

export type IntroImage = { src: string; alt: string; caption?: string }

// 1) รูปปก (ไม่ใช้ = null)
export const introCover: IntroImage | null = {
  src: cover,
  alt: "มณฑปพระพุทธบาท จังหวัดสระบุรี ในปัจจุบัน (ถ่ายภาพเมื่อเดือนกุมภาพันธ์ 2569)",
  caption: "",
}

// 2) รูปเรียงต่อจากย่อหน้า (ไม่ใช้ = [])
export const introGallery: IntroImage[] = []

// 3) ภาพพื้นหลังด้านซ้าย-ขวา (แสดงเฉพาะจอกว้าง เช่น notebook/PC)
// position = ส่วนของภาพที่ให้เห็น เช่น "center", "top", "bottom", "30% 50%"
export type IntroSideImage = { src: string; position?: string }

export const introSideImages: {
  left: IntroSideImage[]
  right: IntroSideImage[]
  opacity: number // ความเข้มของภาพ 0–1
  fade: boolean // true = ไล่จางเข้าหาข้อความ
} = {
  left: [], // ตัวอย่าง: [{ src: side1, position: "center" }]
  right: [], // ตัวอย่าง: [{ src: side2, position: "center" }]
  opacity: 0.9,
  fade: true,
}
