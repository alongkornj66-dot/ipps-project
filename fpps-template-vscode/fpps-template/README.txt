แม่แบบโค้ดจาก www.fpps.or.th (เว็บไซต์เดิมของสถาบันนโยบายศึกษา)
ดึงเมื่อ: 2026-11-25

== อ่านก่อน: ชุดนี้ไม่ใช่ซอร์สโค้ดจริงของเว็บ ==
เว็บจริงเขียนด้วย PHP (index.php, news.php) และเก็บเนื้อหาไว้บนเซิร์ฟเวอร์
ไฟล์ในโฟลเดอร์นี้คือ HTML ที่เซิร์ฟเวอร์ส่งให้เบราว์เซอร์ (ผลลัพธ์หลัง PHP ทำงานแล้ว)
- แก้ไฟล์ในนี้ = แก้สำเนาในเครื่อง ไม่มีผลกับเว็บจริง
- ถ้าต้องแก้เว็บจริง ต้องได้ไฟล์จากเซิร์ฟเวอร์ (FTP/hosting) หรือสิทธิ์เข้าหลังบ้าน (admin.php) จากสถาบันฯ
- ใช้ชุดนี้ดูโครงหน้า ทดลองปรับหน้าตา และใช้เป็นข้อมูลตอนย้ายเนื้อหา (REQ-MIG-01)

== วิธีเปิด ==
1. VS Code: File > Open Folder > เลือกโฟลเดอร์ fpps-template
2. Terminal: npm run dev  (ไม่ต้อง npm install — ใช้ Node อย่างเดียว)
   หรือจากโฟลเดอร์ ฝึกงานดินสอ: npm run dev:fpps
3. เปิด http://localhost:5173/ (หน้าแรก) หรือ http://localhost:5173/_pages.html (รายการทุกหน้า)
   ดูใน VS Code ได้เลย: Ctrl+Shift+P > Simple Browser: Show > ใส่ URL ข้างบน
4. แก้ไฟล์ .html/.css แล้วกดบันทึก หน้าเว็บจะรีโหลดเอง

ทำไมไม่ใช้ Vite แบบ parliament-template: Vite ไม่ยอมเปิดหน้าที่ HTML ผิดรูปแบบ ทั้งที่เบราว์เซอร์แสดงได้ปกติ
(เว็บนี้มีหลายหน้า รวมหน้าแรก เช่น "</" ขึ้นบรรทัดใหม่ก่อน "TD>") จึงใช้ server.mjs ที่ส่งไฟล์ตามจริงแทน

== โครงสร้างโปรเจกต์ ==
fpps-template/
  index.html                   หน้าแรก (ฉบับปัจจุบันบนเว็บจริง)
  topic-*.html                 หน้าหมวด (รวมหน้าถัดไปของแต่ละหมวด) 105 ไฟล์
  index_<เดือน>_<ปี>.html       หน้าแรกฉบับย้อนหลังรายเดือน 223 ไฟล์
  news-*.html                  หน้ารายละเอียดเนื้อหา 1,748 ไฟล์
  elibrary/index.html          หน้าแรกของ e-Library (หน้าย่อยไม่ได้ดึง)
  sound*.html, picreform_*.html  หน้าอื่น ๆ 6 ไฟล์
  pubpic/ images/ ...          รูป ตาม path เดิมของเว็บ
  fpps.css swc.css *.js        CSS/JS ของเว็บ ตาม path เดิม
  _pages.html                  รายการทุกหน้า: ไฟล์ ↔ ชื่อเรื่อง ↔ URL เดิม
  _live-links.txt              ลิงก์ที่ยังชี้ไปเว็บจริง (PDF, ไฟล์เสียง, หน้าพิมพ์ ฯลฯ)
  server.mjs, package.json     เซิร์ฟเวอร์สำหรับเปิดดูในเครื่อง (npm run dev)

== ชื่อไฟล์ ↔ URL เดิม ==
https://www.fpps.or.th/                  -> index.html
index.php?topic=article                  -> topic-article.html
index.php?topic=article&pageNum=2        -> topic-article-pageNum-2.html
news.php?detail=n1609699346.news         -> news-n1609699346.html
index_april_2563.php                     -> index_april_2563.html

== สิ่งที่ทำกับ HTML ต้นฉบับ ==
- ใช้ source ดิบจากเซิร์ฟเวอร์ (ไม่ใช่ DOM หลังสคริปต์ทำงาน)
- แปลงภาษาไทยจาก TIS-620/Windows-874 เป็น UTF-8 และแก้ charset ใน <meta> เป็น utf-8
  (ไฟล์ CSS/JS ที่มีภาษาไทยก็แปลงเป็น UTF-8 ด้วย) — VS Code จึงแสดงภาษาไทยได้ปกติ
- ลิงก์ระหว่างหน้าในเว็บ -> ชี้ไปไฟล์ .html ในโปรเจกต์แบบ relative
  รวมลิงก์ในเมนูที่สร้างด้วย document.write('<a href=...>') และ URL ใน onClick
- รูป CSS JS ของเว็บ -> ดาวน์โหลดมาไว้ตาม path เดิม
- สิ่งที่ไม่ได้ดาวน์โหลด -> ลิงก์เป็น URL เต็มของเว็บจริง (ดู _live-links.txt)
- action ของ <form> ไม่แตะ (กันไม่ให้ทดสอบในเครื่องแล้วส่งข้อมูลเข้าเว็บจริง)
- คอมเมนต์ HTML <!-- --> ไม่แตะ
- ไม่ได้เพิ่ม <!DOCTYPE> เพราะหน้าเดิมไม่มี ถ้าเพิ่ม เบราว์เซอร์จะเลิกใช้ quirks mode และ layout จะเพี้ยน
- ส่วนอื่นไม่ได้แก้

== จำนวน ==
หน้า HTML 2,084 หน้า | รูป/CSS/JS 1,863 ไฟล์ (39.9 MB)
ลิงก์ที่ยังชี้ไปเว็บจริง: PDF 39 ไฟล์, ไฟล์เสียง 5 ไฟล์, หน้าเวอร์ชันพิมพ์ 1,748 หน้า, หน้าย่อย e-Library 13 รายการ

== ลักษณะของเว็บเดิม (ควรรู้ก่อนปรับ) ==
- โครงหน้าทำด้วย <table> กว้างตายตัว 1150px ไม่มี DOCTYPE และไม่มี viewport จึงไม่ responsive
- หัวข้อและเมนูหลายส่วนเป็นรูป GIF (แก้ข้อความต้องแก้รูป) และเมนูหลักสร้างด้วย document.write ใน <script>
- หน้าแรกเปลี่ยนเป็นฉบับใหม่ทุกเดือน ฉบับเก่าเก็บเป็น index_<เดือน>_<ปี>.php (พ.ศ. 2545–2563)
  และมี PDF รายเดือนที่ oldnewspdf/
- โค้ด Flash (.swf) เดิมยังค้างอยู่ในคอมเมนต์ HTML แต่ไม่มีหน้าไหนใช้งานแล้ว
- ตัวนับสถิติ histats.com และคลิป YouTube (iframe) ยังโหลดจากภายนอก
- เว็บบอร์ด (webboard) ตอบ 404 บนเว็บจริง
- เซิร์ฟเวอร์เดิมส่ง Content-Type: text/html ให้ทุกไฟล์ รวมรูปและ CSS

== ไม่ได้รวม ==
- ไฟล์ PDF, ไฟล์เสียง mp3 และหน้าเวอร์ชันพิมพ์ (news-printversion.php) — ยังลิงก์ไปเว็บจริง
- หน้าหลังบ้าน admin.php, เว็บบอร์ด, หน้าย่อยของ e-Library
- รูปที่เว็บจริงก็หาไม่เจอ 7 รายการ (ปล่อยลิงก์ไว้ตามเดิม):
    404 https://www.fpps.or.th/images/educationalmedia2020.gif
    404 https://www.fpps.or.th/images/educationalmediaeng2020.gif
    404 https://www.fpps.or.th/images/politicsreform2020.gif
    404 https://www.fpps.or.th/images/qa2020.gif
    404 https://www.fpps.or.th/images/radioprogram2020.gif
    404 https://www.fpps.or.th/images/radioprogrameng2020.gif
    404 https://www.fpps.or.th/pubpic/pichomelogo_2559.gif
- โค้ด PHP และข้อมูลบนเซิร์ฟเวอร์ (ดึงจากเบราว์เซอร์ไม่ได้)

== ลิงก์เสียในต้นฉบับ (ปล่อยไว้ตามเดิม) ==
- https://www.fpps.or.th/democracy/index.php
- https://www.fpps.or.th/”http://cdc.parliament.go.th/draftconstitution2/ewt_dl_link.php?nid=803&filename=index”
- https://www.fpps.or.th/”https://th.usembassy.gov/statement-on-the-dissolution-of-the-future-forward-party-in-thailand/”
- https://www.fpps.or.th/”http://www.ratchakitcha.soc.go.th/DATA/PDF/2558/A/063/19.PDF”
- https://www.fpps.or.th/”http://www.ratchakitcha.soc.go.th/DATA/PDF/2563/A/010/T_0007.PDF”
- https://www.fpps.or.th/”http://www.tmd.go.th”
