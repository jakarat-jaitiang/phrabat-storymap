// หน้าต่างข้อมูลสถานที่ (popup) ที่เปิดเมื่อคลิกหมุด
export const popupText = {
  dialogLabel: (name: string) => `ข้อมูลสถานที่ ${name}`,
  close: "ปิดข้อมูลสถานที่",
  literature: "ชื่อวรรณกรรม",
  literaryName: "ชื่อสถานที่ในวรรณกรรม",
  commonName: "ชื่อสถานที่ (ปัจจุบัน)",
  location: "ที่ตั้ง",
  locationUnknown: "ไม่ระบุ",
  subdistrict: "ต.",
  district: "อ.",
  province: "จ.",
  description: "คำอธิบาย",
  sensory: "ประสาทสัมผัสที่ปรากฏในตัวบท",
  sensoryShown: "ปรากฏในตัวบท",
  sensoryHidden: "ไม่ปรากฏในตัวบท",
  // ชื่อประสาทสัมผัส 5 อย่าง
  senses: {
    sight: { label: "ตา", description: "การมองเห็น" },
    sound: { label: "หู", description: "การได้ยิน" },
    smell: { label: "จมูก", description: "การได้กลิ่น" },
    taste: { label: "ลิ้น", description: "การรับรส" },
    touch: { label: "กาย", description: "การสัมผัส" },
  },
  // ปุ่มล่างสุดของ popup วัดพระพุทธบาท
  openPhraPhutthabat: "ไปที่ส่วนพระพุทธบาท",
}
