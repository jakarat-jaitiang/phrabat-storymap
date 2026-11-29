// โลโก้มุมซ้ายบน: เปลี่ยนรูปได้โดยวางไฟล์ใหม่ในโฟลเดอร์ images/ แล้วแก้ชื่อไฟล์ด้านล่าง
// เพิ่ม/ลดโลโก้ได้ด้วยการเพิ่ม/ลบรายการใน headerLogos
import chulaLogo from "./images/logo-chula.webp"
import geographyLogo from "./images/logo-geography-chula.png"

export const headerLogos = [
  { src: chulaLogo, alt: "ตราจุฬาลงกรณ์มหาวิทยาลัย" },
  { src: geographyLogo, alt: "ภาควิชาภูมิศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย" },
]
