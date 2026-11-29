// โทรศัพท์: ตำแหน่งแนวตั้ง (px จากขอบบนของแผนที่) ที่ควรวางสถานที่ไว้
// ให้อยู่กลางพื้นที่แผนที่ที่ยังมองเห็นเหนือแผ่นข้อมูลสถานที่ (สูงไม่เกิน 66% ของจอ / 600px)
export function visibleMapCenterY(container: HTMLElement) {
  const sheetTop = window.innerHeight - Math.min(window.innerHeight * 0.66, 600)
  const top = container.getBoundingClientRect().top
  // เว้นแถบปุ่มด้านบนของแผนที่ (~70px) และเผื่อป้ายชื่อเหนือหมุด
  return Math.max(90, (sheetTop - top + 70) / 2 + 24)
}
