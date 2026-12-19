# ระบบจัดการความรู้ (KM) และคลังหลักฐานผลงาน · โรงเรียนนครสวรรค์

ระบบจัดการความรู้ (KM) และคลังหลักฐานผลงาน นางสาวพัชรา ทาเอื้อ พัฒนาในรูปแบบ **HTML5, Vanilla JavaScript (ES Modules) และ Pure CSS** โดยไม่ใช้เฟรมเวิร์กหรือตัวคอมไพล์ส่วนหน้า เชื่อมต่อ Google Drive และรองรับการส่งออกเป็นไฟล์ HTML/JS/CSS แบบสแตนด์อโลนสำหรับ Google Sites

## โครงสร้างหลัก
- `index.html` — โครงสร้างหน้าเว็บหลัก (HTML5)
- `src/index.css` — สไตล์หลักแบบ Pure CSS มาตรฐาน
- `src/main.js`, `src/html/*.js`, `src/data/*.js`, `src/utils/*.js` — โมดูล JavaScript (ES Modules) ทั้งหมดของระบบ
- `server.js` — เซิร์ฟเวอร์ Node.js + Express สำหรับให้บริการไฟล์ HTML/JS/CSS และเชื่อมต่อ Google Drive
- `public/km-google-sites.html` — ไฟล์ HTML แบบสแตนด์อโลนพร้อม CSS/JS ในตัวสำหรับ Google Sites

## การรันในเครื่อง
1. `npm install`
2. `npm run dev`
3. อัปเดตไฟล์สแตนด์อโลน: `npm run build`
