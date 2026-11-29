// พรีวิวแบบแก้ไขสดบนเครื่องตัวเอง (ไม่เกี่ยวกับ Figma Make)
// ใช้ผ่าน start-preview-windows.bat / start-preview-mac.command หรือคำสั่ง npm run edit
// แก้ไฟล์ใน src/ แล้วกดบันทึก หน้าเว็บจะอัปเดตเองทันทีโดยไม่ต้องกดรีเฟรช
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// เติมช่อง <!-- figma:... --> ใน index.html (ปกติ Figma Make เป็นผู้เติม)
const figmaSlots = (): Plugin => ({
  name: 'local-figma-slots',
  transformIndexHtml: (html) =>
    html
      .replace('<!-- figma:lang -->', 'th')
      .replace('<!-- figma:title -->', 'มรรคาสายพระบาท')
      .replace(/<!-- figma:[a-z-]+ -->/g, ''),
})

export default defineConfig({
  plugins: [react(), tailwindcss(), figmaSlots()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 5173,
    open: true,
    // เปิดจากโทรศัพท์/แท็บเล็ตที่ต่อ Wi-Fi เดียวกันได้ (ดูที่อยู่ "Network:" ในหน้าต่างดำ)
    host: true,
  },
})
