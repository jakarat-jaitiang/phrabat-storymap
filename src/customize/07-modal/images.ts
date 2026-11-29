// รูปภาพในหน้าต่างเรื่องราวสถานที่ (ใช้ชื่อสถานที่ตามที่แสดงในรายการเป็นชื่อหลัก)
import templePhoto from "./images/ayutthaya-temple.jpg"

export type StoryImage = { src: string; alt: string; caption?: string }

export const storyImages: Record<string, StoryImage> = {
  พระนครศรีอยุธยา: {
    src: templePhoto,
    alt: "ภาพประกอบเจดีย์โบราณในอุทยานประวัติศาสตร์อยุธยา",
    caption: "ภาพประกอบ: อุทยานประวัติศาสตร์อยุธยา · Teodor Kuduschiev / Unsplash",
  },
}
