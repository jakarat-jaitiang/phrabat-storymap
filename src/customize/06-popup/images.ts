// รูปภาพประกอบสถานที่ใน popup
// วิธีเพิ่มรูป: วางไฟล์ใน images/ แล้ว import และเพิ่มรายการโดยใช้ "ชื่อสถานที่ (ปัจจุบัน)" หรือ
// "ชื่อสถานที่ในวรรณกรรม" ตามที่แสดงใน popup เป็นชื่อหลัก เช่น
//   import mondop from "./images/mondop.jpg"
//   "วัดพระพุทธบาท": [{ src: mondop, alt: "มณฑปพระพุทธบาท", caption: "ภาพ: ชื่อผู้ถ่าย" }],
// ใส่ได้หลายรูปต่อสถานที่ (รูปแรกแสดงใหญ่ รูปถัดไปเรียงเป็นแถบเลื่อน)

export type PlaceImage = { src: string; alt: string; caption?: string }

export const placeImages: Record<string, PlaceImage[]> = {}
