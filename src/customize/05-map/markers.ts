// หมุดสถานที่บนแผนที่: รูปทรง (SVG) และขนาด
// - var(--pin-color) = สีของเส้นทาง/วรรณกรรมเรื่องนั้น (ตั้งใน 08-routes/routes.ts)
// - ขนาดจุดวงกลม/สี่เหลี่ยม ปรับเพิ่มได้ใน 01-theme/theme.css (หมวด "หมุดบนแผนที่")
// - วาด SVG ใหม่ได้ด้วยโปรแกรมวาดภาพ (เช่น Figma/Illustrator) แล้ว copy โค้ด SVG มาวางแทน

export type PinKind = "dot" | "star" | "mondop" | "mentioned" | "scenic"

// ขนาดกรอบคลิกของหมุดแต่ละแบบ (px)
export const pinSize: Record<PinKind, [number, number]> = {
  dot: [22, 22],
  mentioned: [22, 22],
  scenic: [24, 24],
  star: [22, 22],
  mondop: [34, 40],
}

export const starSvgPath =
  "M12 2.4l2.95 6.1 6.65.85-4.88 4.6 1.25 6.6L12 17.33 6.03 20.55l1.25-6.6L2.4 9.35l6.65-.85z"

export const starSvg = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2.4l2.95 6.1 6.65.85-4.88 4.6 1.25 6.6L12 17.33 6.03 20.55l1.25-6.6L2.4 9.35l6.65-.85z" fill="var(--pin-color)" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`

// มณฑปพระพุทธบาท: ยอดซ้อนชั้น เรือนธาตุ และฐานยกพื้น (ภาพลายเส้นอย่างง่าย)
export const mondopSvg = `<svg viewBox="0 0 40 48" width="34" height="40" aria-hidden="true"><g stroke="#5e4214" stroke-width="1" stroke-linejoin="round"><path d="M20 1.5v8" fill="none" stroke-width="1.4"/><circle cx="20" cy="9" r="1.3" fill="#f3d27a"/><path d="M17.5 10.5h5l1.8 3.6h-8.6z" fill="#e9bf55"/><path d="M15.7 14.1h8.6l2.6 4.6H13.1z" fill="#d9a93c"/><path d="M13.1 18.7h13.8l3.2 5H9.9z" fill="#e9bf55"/><path d="M8.2 23.7h23.6v2.6H8.2z" fill="#b9862c"/><path d="M11 26.3h18v11.9H11z" fill="#f1d07c"/><path d="M17.2 29.4h5.6v8.8h-5.6z" fill="#7a4d12"/><path d="M7.8 38.2h24.4v3H7.8z" fill="#d9a93c"/><path d="M4.8 41.2h30.4v3.4H4.8z" fill="#c4922f"/></g></svg>`

// จุดกล่าวถึง: สี่เหลี่ยมสีจาง (ไม่ได้เดินทางไปจริง)
export const mentionedSvg = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="1.5" fill="var(--pin-color)" fill-opacity="0.35" stroke="var(--pin-color)" stroke-opacity="0.75" stroke-width="1.8"/></svg>`

// สีของไอคอนรมณียสถานในแถบคำอธิบายสัญลักษณ์
export const scenicLegendColor = "#c99a3c"
