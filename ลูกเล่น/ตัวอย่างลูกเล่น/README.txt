แม่แบบโค้ดจาก www.parliament.go.th
ดึงเมื่อ: 2026-11-25

== โครงสร้างโปรเจกต์ (จัดหมวดใหม่ 2026-12-01) ==
เปิด index.html ดูสารบัญ: มีภาพตัวอย่างทุกหน้า แยกตามหมวด และค้นหาด้วยชื่อใหม่หรือชื่อเดิมได้ (ดับเบิลคลิกเปิดได้เลย)

parliament-template/
  index.html                      หน้าสารบัญ
  01-หน้าเปิด-Intro/                      1 หน้า  หน้า Intro ก่อนเข้าเว็บไซต์
  02-หน้าหลักและข้อมูลองค์กร/                       6 หน้า  หน้าหลักของเว็บรัฐสภาและข้อมูลรัฐสภา (ภาษาไทย)
  03-รายชื่อบุคคลและการประชุม/                10 หน้า  สมาชิก การประชุม และกระทู้ถาม
  04-คณะทำงานและบทความ/                   5 หน้า  เว็บย่อยของคณะกรรมาธิการ และคณะกรรมาธิการงบประมาณ
  05-ข่าว-บริการ-ความโปร่งใส/             7 หน้า  สำนักงานเลขาธิการสภาผู้แทนราษฎร
  06-รับฟังความคิดเห็น/            8 หน้า  สำนักกฎหมาย และระบบรับฟังความคิดเห็นต่อร่างกฎหมาย
  07-คลังความรู้-วิดีโอ-e-Book/            7 หน้า  เยี่ยมชมรัฐสภา คลังความรู้ วิดีโอ และ e-Book
  08-แบบฟอร์มและคู่มือ/           6 หน้า  กองทุนเพื่อผู้เคยเป็นสมาชิกรัฐสภา
  09-คุณธรรมองค์กร/                      2 หน้า  คุณธรรมคนสภา และศูนย์การเรียนรู้องค์กรคุณธรรมต้นแบบ
  10-ภาษาต่างประเทศ/               41 หน้า  ใช้ชื่อไฟล์ชุดเดียวกันทุกภาษา จึงเทียบหน้าเดียวกันได้ง่าย
    EN-อังกฤษ/                     10 หน้า
    AR-อาหรับ/                     6 หน้า
    DE-เยอรมัน/                    6 หน้า
    ES-สเปน/                      7 หน้า
    JP-ญี่ปุ่น/                       5 หน้า
    KR-เกาหลี/                     7 หน้า
  ภาพตัวอย่าง/                      ภาพหน้าจอย่อของทุกหน้า ใช้ในสารบัญ
  assets/                         CSS/JS ของเว็บ (path เดิม /assets/...)
  library/                        CSS/JS ของตารางประชุม tivatimetable (path เดิม /library/...)
  section77/                      CSS/JS ของระบบ section77 (path เดิม /section77/...)
เปิดใน VS Code: File > Open Folder > เลือกโฟลเดอร์ parliament-template

== การจัดหมวด ==
- จัดตามหน่วยงานเจ้าของหน้า ดูจากเลขในที่อยู่เดิม (เช่น view/7 = รัฐสภา, view/99 = กองทุนฯ) และหัวข้อในหน้านั้น
- หน้าภาษาไทยใช้ชื่อไทย ส่วนหน้าภาษาต่างประเทศใช้ชื่ออังกฤษชุดเดียวกันทุกภาษา เลขหน้าชื่อไฟล์ใช้เรียงลำดับ
- แก้ในหน้าเว็บ 2 อย่าง ส่วนอื่นเหมือนต้นฉบับทุกตัวอักษร
  1. ที่อยู่ของไฟล์ใน assets/ library/ section77/ ให้ตรงกับโฟลเดอร์ใหม่ (2,707 จุด)
  2. โหมดสี (172 แท็กใน 86 หน้า): style1.css (ขาว-ดำ) และ style3.css (เหลือง-ดำ) เคยเปิดอยู่ตลอด หน้าจึงมืดและปุ่ม "รูปแบบสี" ใช้ไม่ได้
     ใส่ rel="alternate stylesheet" และ title="white" / "yellow" กลับให้เหมือนเว็บจริง ตอนนี้เปิดมาเป็นสีปกติ และปุ่มใช้ได้ (อย่าลบ title ออก)
- ถ้าย้ายหน้าไปโฟลเดอร์อื่น ต้องแก้ที่อยู่เหล่านี้ด้วย: หน้าที่อยู่ลึก 1 ชั้นใช้ ../assets/... ถ้าลึก 2 ชั้น (เช่น ภาษาต่างประเทศ) ใช้ ../../assets/...
- ห้ามเปลี่ยนชื่อหรือย้ายโฟลเดอร์ assets/ library/ section77/

== ที่มาของ 93 แบบหน้า ==
สแกนหน้า HTML ทุกหน้าใน sitemap.xml ได้ 435 หน้า (ไม่รวม PDF)
จัดกลุ่มตามชุดไฟล์ CSS/JS + โครง <body> ชั้นบนสุด -> 1 กลุ่ม = 1 แบบหน้า = 1 ไฟล์
ได้ 93 แบบ: 22 แบบจากชุดแรก + 71 แบบใหม่ [ใหม่]

== ไฟล์ในชุดนี้ ==

--- 01-หน้าเปิด-Intro (1 หน้า) ---
01-หน้าเปิด-Intro/01-หน้า-Intro.html
    ชื่อเดิม: home.html
    ต้นฉบับ: https://www.parliament.go.th/
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 0 | JS ของเว็บที่ลิงก์: 0

--- 02-หน้าหลักและข้อมูลองค์กร (6 หน้า) ---
02-หน้าหลักและข้อมูลองค์กร/01-หน้าหลักรัฐสภา.html
    ชื่อเดิม: view_7_nationalassembly_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/nationalassembly/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 29 | JS ของเว็บที่ลิงก์: 8
02-หน้าหลักและข้อมูลองค์กร/02-หน้าที่และอำนาจ.html
    ชื่อเดิม: view_7_authority_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/อำนาจหน้าที่รัฐสภา/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 8 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 02-หน้าหลักและข้อมูลองค์กร/03-รองประธานรัฐสภา.html
    ชื่อเดิม: view_7_รองประธานรัฐสภา_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/รองประธานรัฐสภา/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 02-หน้าหลักและข้อมูลองค์กร/04-รัฐธรรมนูญ.html
    ชื่อเดิม: view_7_รัฐธรรมนูญ_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/รัฐธรรมนูญ/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 6 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 02-หน้าหลักและข้อมูลองค์กร/05-ระเบียบวาระการประชุม.html
    ชื่อเดิม: view_7_parliament_agenda_cms_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/parliament_agenda_cms/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 26 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 02-หน้าหลักและข้อมูลองค์กร/06-ระเบียบวาระการประชุม-Flip-e-Book.html
    ชื่อเดิม: view_7_parliament_agenda_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/parliament_agenda/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7

--- 03-รายชื่อบุคคลและการประชุม (10 หน้า) ---
03-รายชื่อบุคคลและการประชุม/01-หน้าหลักสภาผู้แทนราษฎร.html
    ชื่อเดิม: view_1_representatives_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/1/representatives/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 6 | CSS ของเว็บที่ลิงก์: 28 | JS ของเว็บที่ลิงก์: 8
[ใหม่] 03-รายชื่อบุคคลและการประชุม/02-สมาชิกสภาผู้แทนราษฎร.html
    ชื่อเดิม: view_1_mpconnect_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/1/mpconnect/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 03-รายชื่อบุคคลและการประชุม/03-ทำเนียบประธานสภาผู้แทนราษฎร.html
    ชื่อเดิม: view_1_ทำเนียบประธานสภาผู้แทนราษฎร_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/1/ทำเนียบประธานสภาผู้แทนราษฎร/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 2 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 03-รายชื่อบุคคลและการประชุม/04-ขั้นตอนการรายงานตัว.html
    ชื่อเดิม: view_1_ขั้นตอนการรายงานตัว_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/1/ขั้นตอนการรายงานตัว/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 03-รายชื่อบุคคลและการประชุม/05-ระเบียบวาระการประชุม.html
    ชื่อเดิม: view_1_representative_agenda_cms_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/1/representative_agenda_cms/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 03-รายชื่อบุคคลและการประชุม/06-รายงานการประชุม-Flip-e-Book.html
    ชื่อเดิม: view_1_รายงานการประชุม_Flip_e-Book_สส_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/1/รายงานการประชุม_Flip_e-Book_สส/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 26 | JS ของเว็บที่ลิงก์: 7
03-รายชื่อบุคคลและการประชุม/07-ข้อมูลการประชุมในอดีต.html
    ชื่อเดิม: view_97_pastmeeting_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/97/pastmeeting/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 03-รายชื่อบุคคลและการประชุม/08-กระทู้ถามสด.html
    ชื่อเดิม: view_1_กระทู้ถามสด_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/1/กระทู้ถามสด/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 10 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 03-รายชื่อบุคคลและการประชุม/09-ข้อปรึกษาหารือของสมาชิก.html
    ชื่อเดิม: view_1_mpconsult_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/1/mpconsult/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 10 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 03-รายชื่อบุคคลและการประชุม/10-วิดีทัศน์แนะนำระบบ-C4M.html
    ชื่อเดิม: view_1_vdo_c4m_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/1/vdo_c4m/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7

--- 04-คณะทำงานและบทความ (5 หน้า) ---
04-คณะทำงานและบทความ/01-หน้าหลักคณะกรรมาธิการ.html
    ชื่อเดิม: view_105_portal-home_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/105/หน้าหลัก/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 94 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 8
[ใหม่] 04-คณะทำงานและบทความ/02-รายนามกรรมาธิการ.html
    ชื่อเดิม: view_105_รายนามกรรมาธิการ_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/105/รายนามกรรมาธิการ/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 19 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 04-คณะทำงานและบทความ/03-บทความ.html
    ชื่อเดิม: view_105_บทความ_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/105/บทความ/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 50 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 7
04-คณะทำงานและบทความ/04-กรรมาธิการงบประมาณ-หน้าหลัก.html
    ชื่อเดิม: view_88_committee_BillBudget_Index_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/88/committee_BillBudget_Index/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 8
04-คณะทำงานและบทความ/05-กรรมาธิการงบประมาณ-กระบวนการงบประมาณ.html
    ชื่อเดิม: view_88_budget-process_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/88/กระบวนการงบประมาณ/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 28 | JS ของเว็บที่ลิงก์: 8

--- 05-ข่าว-บริการ-ความโปร่งใส (7 หน้า) ---
05-ข่าว-บริการ-ความโปร่งใส/01-หน้าหลักสำนักงานเลขาธิการ.html
    ชื่อเดิม: view_9_secretariat_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/9/secretariat/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 29 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 05-ข่าว-บริการ-ความโปร่งใส/02-ผู้บริหารสำนักงาน.html
    ชื่อเดิม: view_9_ผู้บริหารสำนักงานฯ_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/9/ผู้บริหารสำนักงานฯ/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 3 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 05-ข่าว-บริการ-ความโปร่งใส/03-การให้บริการ.html
    ชื่อเดิม: view_9_การให้บริการ_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/9/การให้บริการ/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 8 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 05-ข่าว-บริการ-ความโปร่งใส/04-ข่าวสำนักงาน-รายละเอียด.html
    ชื่อเดิม: view_9_news_detail_ข่าวสำนักงานฯ_19019_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/9/news_detail/ข่าวสำนักงานฯ/19019/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 8 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 05-ข่าว-บริการ-ความโปร่งใส/05-วารสาร-HRJ.html
    ชื่อเดิม: view_9_วารสาร_HRJ_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/9/วารสาร_HRJ/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 5 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 05-ข่าว-บริการ-ความโปร่งใส/06-สื่อสุขภาวะ.html
    ชื่อเดิม: view_9_Health_madia_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/9/Health_madia/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 05-ข่าว-บริการ-ความโปร่งใส/07-ความโปร่งใสและป้องกันการทุจริต.html
    ชื่อเดิม: view_9_การส่งเสริมความโปร่งใสและการป้องกันการทุจริต_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/9/การส่งเสริมความโปร่งใสและการป้องกันการทุจริต/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7

--- 06-รับฟังความคิดเห็น (8 หน้า) ---
06-รับฟังความคิดเห็น/01-สำนักกฎหมาย.html
    ชื่อเดิม: view_10_elaw_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/10/elaw/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
06-รับฟังความคิดเห็น/02-มาตรา77-หน้าหลัก.html
    ชื่อเดิม: section77_index.html
    ต้นฉบับ: https://www.parliament.go.th/section77/index.php
    จำนวนหน้าที่เป็นแบบนี้: 2 | CSS ของเว็บที่ลิงก์: 1 | JS ของเว็บที่ลิงก์: 1
06-รับฟังความคิดเห็น/03-มาตรา77-คืออะไร.html
    ชื่อเดิม: section77_survey_about.html
    ต้นฉบับ: https://www.parliament.go.th/section77/survey_about.php
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 1 | JS ของเว็บที่ลิงก์: 1
06-รับฟังความคิดเห็น/04-มาตรา77-รายการร่างกฎหมาย.html
    ชื่อเดิม: section77_survey_list77.html
    ต้นฉบับ: https://www.parliament.go.th/section77/survey_list77.php
    จำนวนหน้าที่เป็นแบบนี้: 17 | CSS ของเว็บที่ลิงก์: 1 | JS ของเว็บที่ลิงก์: 1
[ใหม่] 06-รับฟังความคิดเห็น/05-มาตรา77-รายละเอียดร่างกฎหมาย.html
    ชื่อเดิม: section77_survey_detail.html
    ต้นฉบับ: https://www.parliament.go.th/section77/survey_detail.php?id=474
    จำนวนหน้าที่เป็นแบบนี้: 3 | CSS ของเว็บที่ลิงก์: 1 | JS ของเว็บที่ลิงก์: 1
06-รับฟังความคิดเห็น/06-มาตรา77-สมัครให้ความเห็น.html
    ชื่อเดิม: section77_survey_register.html
    ต้นฉบับ: https://www.parliament.go.th/section77/survey_register.php
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 1 | JS ของเว็บที่ลิงก์: 1
06-รับฟังความคิดเห็น/07-มาตรา77-e-Book.html
    ชื่อเดิม: view_101_Ebook_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/101/Ebook/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 27 | JS ของเว็บที่ลิงก์: 7
06-รับฟังความคิดเห็น/08-มาตรา77-คลิปวิดีโอ.html
    ชื่อเดิม: view_101_Clip_vdo_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/101/Clip_vdo/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 7

--- 07-คลังความรู้-วิดีโอ-e-Book (7 หน้า) ---
07-คลังความรู้-วิดีโอ-e-Book/01-หน้าหลักเยี่ยมชมรัฐสภา.html
    ชื่อเดิม: view_18_visit_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/18/visit/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 07-คลังความรู้-วิดีโอ-e-Book/02-คลังความรู้.html
    ชื่อเดิม: view_18_คลังความรู้_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/18/คลังความรู้/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 5 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 07-คลังความรู้-วิดีโอ-e-Book/03-สื่อประชาสัมพันธ์.html
    ชื่อเดิม: view_18_สื่อประชาสัมพันธ์_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/18/สื่อประชาสัมพันธ์/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 2 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 07-คลังความรู้-วิดีโอ-e-Book/04-วิดีโอ.html
    ชื่อเดิม: view_18_video_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/18/video/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 07-คลังความรู้-วิดีโอ-e-Book/05-e-Book.html
    ชื่อเดิม: view_18_Ebook_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/18/Ebook/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
07-คลังความรู้-วิดีโอ-e-Book/06-ตัวอ่าน-e-Book-พลิกหน้า.html
    ชื่อเดิม: ebook_flipbook.html
    ต้นฉบับ: https://www.parliament.go.th/ebook/flipbook/1916/1/101
    จำนวนหน้าที่เป็นแบบนี้: 2 | CSS ของเว็บที่ลิงก์: 0 | JS ของเว็บที่ลิงก์: 0
[ใหม่] 07-คลังความรู้-วิดีโอ-e-Book/07-แบบประเมินความพึงพอใจ.html
    ชื่อเดิม: view_18_surveyform_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/18/surveyform/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7

--- 08-แบบฟอร์มและคู่มือ (6 หน้า) ---
08-แบบฟอร์มและคู่มือ/01-หน้าหลักกองทุน.html
    ชื่อเดิม: view_99_member_fund_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/99/member_fund/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 26 | JS ของเว็บที่ลิงก์: 8
[ใหม่] 08-แบบฟอร์มและคู่มือ/02-พันธกิจ.html
    ชื่อเดิม: view_99_พันธกิจ_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/99/พันธกิจ/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 6 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 08-แบบฟอร์มและคู่มือ/03-คู่มือ.html
    ชื่อเดิม: view_99_คู่มือ_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/99/คู่มือ/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 8 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 08-แบบฟอร์มและคู่มือ/04-แบบฟอร์มขอรับเงินช่วยเหลือ.html
    ชื่อเดิม: view_99_แบบฟอร์มขอรับเงินช่วยเหลือ_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/99/แบบฟอร์มขอรับเงินช่วยเหลือ/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 08-แบบฟอร์มและคู่มือ/05-ข้อร้องเรียน.html
    ชื่อเดิม: view_99_ข้อร้องเรียน_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/99/ข้อร้องเรียน/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 08-แบบฟอร์มและคู่มือ/06-สถานที่ติดต่อ.html
    ชื่อเดิม: view_99_สถานที่ติดต่อ_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/99/สถานที่ติดต่อ/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7

--- 09-คุณธรรมองค์กร (2 หน้า) ---
09-คุณธรรมองค์กร/01-คุณธรรมคนสภา.html
    ชื่อเดิม: view_52_ethics_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/52/ethics/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
09-คุณธรรมองค์กร/02-ศูนย์การเรียนรู้องค์กรคุณธรรม.html
    ชื่อเดิม: view_58_moral_TH.html
    ต้นฉบับ: https://www.parliament.go.th/view/58/moral/TH-TH
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7

--- 10-ภาษาต่างประเทศ (41 หน้า) ---
10-ภาษาต่างประเทศ/EN-อังกฤษ/01-national-assembly.html
    ชื่อเดิม: view_7_nationalassembly_EN.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/nationalassembly/EN-US
    จำนวนหน้าที่เป็นแบบนี้: 5 | CSS ของเว็บที่ลิงก์: 26 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/EN-อังกฤษ/02-news.html
    ชื่อเดิม: view_7_News_EN.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/News/EN-US
    จำนวนหน้าที่เป็นแบบนี้: 2 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/EN-อังกฤษ/03-committees.html
    ชื่อเดิม: view_7_Committees_EN.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/Committees/EN-US
    จำนวนหน้าที่เป็นแบบนี้: 4 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/EN-อังกฤษ/04-activities-APA.html
    ชื่อเดิม: view_7_APA_EN.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/APA/EN-US
    จำนวนหน้าที่เป็นแบบนี้: 31 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/EN-อังกฤษ/05-activities-ASGP.html
    ชื่อเดิม: view_7_ASGP_EN.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/ASGP/EN-US
    จำนวนหน้าที่เป็นแบบนี้: 5 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/EN-อังกฤษ/06-conference-APPF.html
    ชื่อเดิม: view_7_The_Annual_Meetings_of_the_Asia-Pacific_Parliamentary_Forum_786.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/The_Annual_Meetings_of_the_Asia-Pacific_Parliamentary_Forum/78639/parcy/EN-US
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/EN-อังกฤษ/07-conference-APPF-30th.html
    ชื่อเดิม: view_7_The_30th_Annual_Meeting_of_the_Asia-Pacific_Parliamentary_Forum.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/The_30th_Annual_Meeting_of_the_Asia-Pacific_Parliamentary_Forum_APPF/EN-US
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 30 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/EN-อังกฤษ/08-conference-APA-social-cultural.html
    ชื่อเดิม: view_7_The_Meeting_of_Standing_Committee_on_Social_and_Cultural_Affair.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/The_Meeting_of_Standing_Committee_on_Social_and_Cultural_Affairs_of_Asian_Parliamentary_Assembly/EN-US
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 30 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/EN-อังกฤษ/09-conference-WSPU-9th.html
    ชื่อเดิม: view_7_The_9th_General_Assembly_of_the_World_Scout_Parliamentary_Union.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/The_9th_General_Assembly_of_the_World_Scout_Parliamentary_Union_WSPU/EN-US
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 30 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/EN-อังกฤษ/10-new-building-videos-photos.html
    ชื่อเดิม: view_7_Videos_and_Photos_EN.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/Videos_and_Photos/EN-US
    จำนวนหน้าที่เป็นแบบนี้: 3 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/AR-อาหรับ/01-national-assembly.html
    ชื่อเดิม: view_7_nationalassembly_AR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/nationalassembly/AR-AR
    จำนวนหน้าที่เป็นแบบนี้: 5 | CSS ของเว็บที่ลิงก์: 26 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/AR-อาหรับ/02-about-us.html
    ชื่อเดิม: view_7_ABOUT_US_AR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/ABOUT_US/AR-AR
    จำนวนหน้าที่เป็นแบบนี้: 7 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/AR-อาหรับ/03-the-senate.html
    ชื่อเดิม: view_7_ABOUT_US_The_Senate_AR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/ABOUT_US_The_Senate/AR-AR
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/AR-อาหรับ/04-news.html
    ชื่อเดิม: view_7_NEWS1_AR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/NEWS1/AR-AR
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/AR-อาหรับ/05-activities.html
    ชื่อเดิม: view_7_NEWS2_AR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/NEWS2/AR-AR
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/AR-อาหรับ/06-contact-us.html
    ชื่อเดิม: view_7_Contact_us_AR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/Contact_us/AR-AR
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/DE-เยอรมัน/01-national-assembly.html
    ชื่อเดิม: view_7_nationalassembly_DE.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/nationalassembly/DE-DE
    จำนวนหน้าที่เป็นแบบนี้: 5 | CSS ของเว็บที่ลิงก์: 26 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/DE-เยอรมัน/02-about-us.html
    ชื่อเดิม: view_7_ABOUT_US_DE.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/ABOUT_US/DE-DE
    จำนวนหน้าที่เป็นแบบนี้: 4 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/DE-เยอรมัน/03-the-senate.html
    ชื่อเดิม: view_7_ABOUT_US_The_Senate_DE.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/ABOUT_US_The_Senate/DE-DE
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/DE-เยอรมัน/04-news.html
    ชื่อเดิม: view_7_News_DE.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/News/DE-DE
    จำนวนหน้าที่เป็นแบบนี้: 3 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/DE-เยอรมัน/05-new-building-info.html
    ชื่อเดิม: view_7_Allgemeine_Informationen_DE.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/Allgemeine_Informationen/DE-DE
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/DE-เยอรมัน/06-contact-us.html
    ชื่อเดิม: view_7_Contact_us_DE.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/Contact_us/DE-DE
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/ES-สเปน/01-national-assembly.html
    ชื่อเดิม: view_7_nationalassembly_ES.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/nationalassembly/ES-ES
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 26 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/ES-สเปน/02-about-us.html
    ชื่อเดิม: view_7_ABOUT_US_ES.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/ABOUT_US/ES-ES
    จำนวนหน้าที่เป็นแบบนี้: 5 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/ES-สเปน/03-the-senate.html
    ชื่อเดิม: view_7_ABOUT_US_The_Senate_ES.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/ABOUT_US_The_Senate/ES-ES
    จำนวนหน้าที่เป็นแบบนี้: 2 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/ES-สเปน/04-first-deputy-speaker.html
    ชื่อเดิม: view_7_Hon._Sr._PICHET_CHUAMUANGPHAN_ES.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/Hon._Sr._PICHET_CHUAMUANGPHAN/ES-ES
    จำนวนหน้าที่เป็นแบบนี้: 3 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/ES-สเปน/05-news.html
    ชื่อเดิม: view_7_Noticias_ES.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/Noticias/ES-ES
    จำนวนหน้าที่เป็นแบบนี้: 2 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/ES-สเปน/06-national-reform.html
    ชื่อเดิม: view_7_Temas_de_Reforma_ES.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/Temas_de_Reforma/ES-ES
    จำนวนหน้าที่เป็นแบบนี้: 2 | CSS ของเว็บที่ลิงก์: 23 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/ES-สเปน/07-contact-us.html
    ชื่อเดิม: view_7_Contact_us_ES.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/Contact_us/ES-ES
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/JP-ญี่ปุ่น/01-national-assembly.html
    ชื่อเดิม: view_7_nationalassembly_JP.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/nationalassembly/JP-JP
    จำนวนหน้าที่เป็นแบบนี้: 5 | CSS ของเว็บที่ลิงก์: 26 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/JP-ญี่ปุ่น/02-the-senate.html
    ชื่อเดิม: view_7_ABOUT_US_The_Senate_JP.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/ABOUT_US_The_Senate/JP-JP
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/JP-ญี่ปุ่น/03-constitution.html
    ชื่อเดิม: view_7_憲法_JP.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/憲法/JP-JP
    จำนวนหน้าที่เป็นแบบนี้: 5 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/JP-ญี่ปุ่น/04-international-activities.html
    ชื่อเดิม: view_7_国際交流活動_JP.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/国際交流活動/JP-JP
    จำนวนหน้าที่เป็นแบบนี้: 2 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/JP-ญี่ปุ่น/05-contact-us.html
    ชื่อเดิม: view_7_Contact_us_JP.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/Contact_us/JP-JP
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/KR-เกาหลี/01-national-assembly.html
    ชื่อเดิม: view_7_nationalassembly_KR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/nationalassembly/KR-KR
    จำนวนหน้าที่เป็นแบบนี้: 5 | CSS ของเว็บที่ลิงก์: 26 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/KR-เกาหลี/02-about-us.html
    ชื่อเดิม: view_7_ABOUT_US_KR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/ABOUT_US/KR-KR
    จำนวนหน้าที่เป็นแบบนี้: 5 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/KR-เกาหลี/03-the-senate.html
    ชื่อเดิม: view_7_ABOUT_US_The_Senate_KR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/ABOUT_US_The_Senate/KR-KR
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/KR-เกาหลี/04-news.html
    ชื่อเดิม: view_7_NewsKR_KR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/NewsKR/KR-KR
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/KR-เกาหลี/05-activities.html
    ชื่อเดิม: view_7_Activity_KR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/Activity/KR-KR
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 25 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/KR-เกาหลี/06-new-building-info.html
    ชื่อเดิม: view_7_General_information_KR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/General_information/KR-KR
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 24 | JS ของเว็บที่ลิงก์: 7
[ใหม่] 10-ภาษาต่างประเทศ/KR-เกาหลี/07-contact-us.html
    ชื่อเดิม: view_7_Contact_us_KR.html
    ต้นฉบับ: https://www.parliament.go.th/view/7/Contact_us/KR-KR
    จำนวนหน้าที่เป็นแบบนี้: 1 | CSS ของเว็บที่ลิงก์: 22 | JS ของเว็บที่ลิงก์: 7

== สิ่งที่ทำกับ HTML ต้นฉบับ ==
- ใช้ source ดิบจากเซิร์ฟเวอร์ (ไม่ใช่ DOM หลังสคริปต์ทำงาน)
- CSS/JS ที่เว็บเขียนเอง แยกเป็นไฟล์ไว้ในโฟลเดอร์ assets/ library/ section77/ ตาม path เดิมของเว็บ
  HTML ลิงก์ไฟล์เหล่านี้แบบ relative (<link rel="stylesheet" href="../assets/..."> / <script src="../assets/..."> หรือ ../../ ถ้าอยู่ลึก 2 ชั้น) ลำดับเดิม
  (ตัด ?v=... ที่ต่อท้ายลิงก์เดิมออก และ <link> เหลือแค่ rel/href/media ยกเว้นโหมดสีที่มี title ด้วย ดูหัวข้อ "การจัดหมวด")
- url(...) และ @import ในไฟล์ CSS เหล่านี้ เป็น URL เต็มของเว็บรัฐสภา (รูปและฟอนต์ไม่ได้อยู่ในโปรเจกต์)
- ลิงก์ relative ในแอตทริบิวต์ของ HTML (src, href, action, srcset, poster, style="url(...)" ฯลฯ) และใน <style> ของหน้า
  -> แปลงเป็น URL เต็มของหน้าต้นฉบับ เพื่อให้รูป ลิงก์ และไลบรารียังโหลดได้
- โค้ดใน <script> ที่เขียนในหน้า และคอมเมนต์ HTML <!-- --> ไม่แตะ
  (path แบบ relative ใน <script> เช่น AJAX /news_module/... จะชี้ไปเซิร์ฟเวอร์ของคุณเองเมื่อขึ้นเว็บจริง)
- ส่วนอื่นไม่ได้แก้

== โค้ดที่เว็บเขียนเอง (ไฟล์ในโปรเจกต์ ตาม path เดิม) — 81 ไฟล์ ==
CSS /assets/css/chat.css
CSS /assets/css/member_style.css
CSS /assets/css/news_parliament_style/cookie_parliament.css
CSS /assets/css/news_parliament_style/cssmenu.css
CSS /assets/css/news_parliament_style/menu-welcome-26.css
CSS /assets/css/news_parliament_style/new_viewstyle_service.css
CSS /assets/css/news_parliament_style/news_parliamentajax.css
CSS /assets/css/news_parliament_style/news_viewstyle14.css
CSS /assets/css/news_parliament_style/news_viewstyle15.css
CSS /assets/css/news_parliament_style/news_viewstyle2.css
CSS /assets/css/news_parliament_style/news_viewstyle20.css
CSS /assets/css/news_parliament_style/news_viewstyle3.css
CSS /assets/css/news_parliament_style/news_viewstyle4.css
CSS /assets/css/news_parliament_style/popup-index.css
CSS /assets/css/news_parliament_style/sitemap_new_paliarment.css
CSS /assets/css/news_style/news_viewstyle44.css
CSS /assets/css/news_style/news_viewstyle80.css
CSS /assets/css/news_style/news_viewstyle81.css
CSS /assets/css/pagination_module.css
CSS /assets/css/style-bookshelf.css
CSS /assets/css/style-woodshelf.css
CSS /assets/css/style1.css
CSS /assets/css/style3.css
CSS /assets/theme/Main_theme/Ad_Hoc_Committee_AAB.css
CSS /assets/theme/Main_theme/House_of_Representatives_inner.css
CSS /assets/theme/Main_theme/House_of_Representatives_main.css
CSS /assets/theme/Main_theme/House_of_Representatives_member.css
CSS /assets/theme/Main_theme/House_of_Representatives_member_temp.css
CSS /assets/theme/Main_theme/Information_past_meetings .css
CSS /assets/theme/Main_theme/Main-default-Pages_temp.css
CSS /assets/theme/Main_theme/Main-empty-Pages.css
CSS /assets/theme/Main_theme/Main-page-ebook.css
CSS /assets/theme/Main_theme/Parliamentary_Ethics_main.css
CSS /assets/theme/Main_theme/Secretariat_inner.css
CSS /assets/theme/Main_theme/Secretariat_main.css
CSS /assets/theme/Main_theme/files/css/11fontsheet.css
CSS /assets/theme/Main_theme/files/css/12widget.css
CSS /assets/theme/Main_theme/files/css/2fullwidth.css
CSS /assets/theme/Main_theme/files/css/3settings.css
CSS /assets/theme/Main_theme/files/css/9style.css
CSS /assets/theme/Main_theme/files/css/aresponsive.css
CSS /assets/theme/Main_theme/files/css/bbpress.css
CSS /assets/theme/Main_theme/files/css/bfontsheet.css
CSS /assets/theme/Main_theme/files/css/cardprofile.css
CSS /assets/theme/Main_theme/files/css/custom.css
CSS /assets/theme/Main_theme/files/css/cwidget.css
CSS /assets/theme/Main_theme/files/css/event_list.css
CSS /assets/theme/Main_theme/files/css/gallery.css
CSS /assets/theme/Main_theme/files/css/purchase.css
CSS /assets/theme/Main_theme/files/css/style-custom.css
CSS /assets/theme/Main_theme/files/css/stylefont.css
CSS /assets/theme/Main_theme/files/css/stylesheet.css
CSS /assets/theme/Main_theme/files/css/tab-stats.css
CSS /assets/theme/Main_theme/law_main.css
CSS /assets/theme/Main_theme/learning_center.css
CSS /assets/theme/Main_theme/main_commission_2023.css
CSS /assets/theme/Main_theme/main_parliament_2022.css
CSS /assets/theme/Main_theme/main_parliament_AR.css
CSS /assets/theme/Main_theme/main_parliament_DE.css
CSS /assets/theme/Main_theme/main_parliament_EN.css
CSS /assets/theme/Main_theme/main_parliament_ES.css
CSS /assets/theme/Main_theme/main_parliament_JP.css
CSS /assets/theme/Main_theme/main_parliament_KR.css
CSS /assets/theme/Main_theme/main_visit_parliament.css
CSS /assets/theme/Main_theme/member_fund.css
CSS /assets/theme/Main_theme/parliament_inner.css
CSS /assets/theme/Main_theme/parliament_inner_temp.css
CSS /assets/theme/Main_theme/representatives_26th.css
CSS /assets/theme/Main_theme/representatives_26th_temp.css
CSS /library/tivatimetable/assets/css/timetable.css
CSS /section77/css/style.css
JS  /assets/theme/Main_theme/files/js/Messenger_pbo.js
JS  /assets/theme/Main_theme/files/js/carousel.js
JS  /assets/theme/Main_theme/files/js/font-script.js
JS  /assets/theme/Main_theme/files/js/line-script.js
JS  /assets/theme/Main_theme/files/js/player.js
JS  /assets/theme/Main_theme/files/js/script.js
JS  /assets/theme/Main_theme/files/js/wcag.js
JS  /library/tivatimetable/assets/js/timetable.js
JS  /library/tivatimetable/assets/js/timetablemeeting.js
JS  /section77/js/script.js

== ไลบรารี / บริการภายนอก (ไม่ได้ฝัง ยังลิงก์ไปที่เดิม) — 108 รายการ ==
CSS /assets/album/css/unite-gallery.css                                                 (ไม่ระบุเวอร์ชัน)
CSS /assets/album/themes/default/ug-theme-default.css                                   (ไม่ระบุเวอร์ชัน)
CSS /assets/jquery_flipbook/css/font-awesome.min.css                                    (ไม่ระบุเวอร์ชัน)
CSS /assets/jquery_flipbook/css/style.css                                               (ไม่ระบุเวอร์ชัน)
CSS /assets/owlcarousel/assets/animate.css                                              (ไม่ระบุเวอร์ชัน)
CSS /assets/owlcarousel/assets/owl.carousel.min.css                                     v2.2.1
CSS /assets/owlcarousel/assets/owl.theme.default.min.css                                v2.2.1
CSS /assets/theme/Main_theme/files/css/1bootstrap.css                                   v3.0.0
CSS /assets/theme/Main_theme/files/css/4magnific-popup.css                              (ไม่ระบุเวอร์ชัน)
CSS /assets/theme/Main_theme/files/css/5owl.carousel.css                                v1.24
CSS /assets/theme/Main_theme/files/css/6owl.theme.css                                   v1.24
CSS /assets/theme/Main_theme/files/css/7jquery.bxslider.css                             v4.0
CSS /assets/theme/Main_theme/files/css/8font-awesome.css                                (ไม่ระบุเวอร์ชัน)
CSS /assets/theme/Main_theme/files/css/clndr.css                                        (ไม่ระบุเวอร์ชัน)
CSS /assets/theme/Main_theme/files/css/flexslider.css                                   v2.5.0
CSS /assets/theme/Main_theme/files/css/simister.css                                     v1.5
CSS /library/tivatimetable/assets/css/magnific-popup.css                                (ไม่ระบุเวอร์ชัน)
CSS cdn.jsdelivr.net/npm/select2@4.0.13/dist/css/select2.min.css                        v4.0.13
CSS cdn.jsdelivr.net/npm/swiper@10/swiper-bundle.min.css                                v10.x
CSS cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css                                v11.x
CSS cdn.jsdelivr.net/npm/swiper@9/swiper-bundle.min.css                                 v9.x
CSS cdnjs.cloudflare.com/ajax/libs/font-awesome/6.2.1/css/all.min.css                   v6.2.1
CSS cdnjs.cloudflare.com/ajax/libs/slick-carousel/1.8.1/slick.min.css                   v1.8.1
CSS fonts.googleapis.com/css                                                            (ไม่ระบุเวอร์ชัน)
CSS fonts.googleapis.com/css                                                            (ไม่ระบุเวอร์ชัน)
CSS fonts.googleapis.com/css2                                                           (ไม่ระบุเวอร์ชัน)
CSS maxcdn.bootstrapcdn.com/bootstrap/3.4.1/css/bootstrap.min.css                       v3.4.1
CSS stackpath.bootstrapcdn.com/bootstrap/4.4.1/css/bootstrap.min.css                    v4.4.1
CSS www.w3schools.com/w3css/4/w3.css                                                    (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-api.js                                                          (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-avia.js                                                         (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-carousel.js                                                     (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-common-libraries.js                                             (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-functions.js                                                    (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-gallery.js                                                      (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-gridpanel.js                                                    (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-lightbox.js                                                     (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-panelsbase.js                                                   (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-slider.js                                                       (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-sliderassets.js                                                 (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-strippanel.js                                                   (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-thumbsgeneral.js                                                (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-thumbsgrid.js                                                   (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-thumbsstrip.js                                                  (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-tiledesign.js                                                   (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-tiles.js                                                        (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-touchslider.js                                                  (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-touchthumbs.js                                                  (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-video.js                                                        (ไม่ระบุเวอร์ชัน)
JS  /assets/album/js/ug-zoomslider.js                                                   (ไม่ระบุเวอร์ชัน)
JS  /assets/album/themes/default/ug-theme-default.js                                    (ไม่ระบุเวอร์ชัน)
JS  /assets/flexslider/js/jquery.easing.js                                              v1.3
JS  /assets/flexslider/js/jquery.flexslider.js                                          v2.7.1
JS  /assets/flexslider/js/jquery.mousewheel.js                                          v3.0.6
JS  /assets/jquery_flipbook/js/jquery.address-1.6.min.js                                v1.6
JS  /assets/jquery_flipbook/js/jquery.fullscreen.js                                     v1.2
JS  /assets/jquery_flipbook/js/jquery.js                                                v1.10.2
JS  /assets/jquery_flipbook/js/jquery.mousewheel.js                                     (ไม่ระบุเวอร์ชัน)
JS  /assets/jquery_flipbook/js/jquery_no_conflict.js                                    (ไม่ระบุเวอร์ชัน)
JS  /assets/jquery_flipbook/js/onload.js                                                (ไม่ระบุเวอร์ชัน)
JS  /assets/jquery_flipbook/js/pdf.js                                                   v2.0
JS  /assets/jquery_flipbook/js/turn.js                                                  (ไม่ระบุเวอร์ชัน)
JS  /assets/jquery_flipbook/js/wait.js                                                  v1.5.0
JS  /assets/js/form-builder.min.js                                                      v2.9.8
JS  /assets/js/form-render.min.js                                                       v2.9.8
JS  /assets/js/jquery-3.3.1.min.js                                                      v3.3.1
JS  /assets/js/jquery.flexslider.js                                                     v2.0
JS  /assets/js/jquery.popupoverlay.js                                                   v1.7.13
JS  /assets/js/jquery.validate.js                                                       (ไม่ระบุเวอร์ชัน)
JS  /assets/js/lazysizes.min.js                                                         v5.3.2
JS  /assets/owlcarousel/owl.carousel.min.js                                             v2.2.1
JS  /assets/theme/Main_theme/files/js/bootstrap.js                                      v3.0.0
JS  /assets/theme/Main_theme/files/js/canvasjs.min.js                                   v2.3.1
JS  /assets/theme/Main_theme/files/js/cookie.js                                         v1.4.0
JS  /assets/theme/Main_theme/files/js/gallery.js                                        v0.1.1
JS  /assets/theme/Main_theme/files/js/jquery.fancybox.js                                v3.5.7
JS  /assets/theme/Main_theme/files/js/jquery.fancybox.min.js                            v3.5.7
JS  /assets/theme/Main_theme/files/js/jquery.magnific-popup.min.js                      (ไม่ระบุเวอร์ชัน)
JS  /assets/theme/Main_theme/files/js/justgage.js                                       (ไม่ระบุเวอร์ชัน)
JS  /assets/theme/Main_theme/files/js/plugins.js                                        (ไม่ระบุเวอร์ชัน)
JS  /assets/theme/Main_theme/files/js/raphael-2.1.4.min.js                              v2.1.4
JS  /assets/theme/Main_theme/files/js/wow.min.js                                        v1.1.2
JS  /library/tivatimetable/assets/js/jquery.magnific-popup.js                           v1.1.0
JS  ajax.googleapis.com/ajax/libs/jquery/3.4.1/jquery.min.js                            v3.4.1
JS  cdn.jsdelivr.net/npm/popper.js@1.16.0/dist/umd/popper.min.js                        v1.16.0
JS  cdn.jsdelivr.net/npm/select2@4.0.13/dist/js/select2.min.js                          v4.0.13
JS  cdn.jsdelivr.net/npm/sweetalert2@11                                                 v11.x
JS  cdn.jsdelivr.net/npm/sweetalert2@9                                                  v9.x
JS  cdn.jsdelivr.net/npm/swiper@10/swiper-bundle.min.js                                 v10.x
JS  cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js                                 v11.x
JS  cdn.jsdelivr.net/npm/swiper@9/swiper-bundle.min.js                                  v9.x
JS  cdnjs.cloudflare.com/ajax/libs/clipboard.js/2.0.11/clipboard.min.js                 v2.0.11
JS  cdnjs.cloudflare.com/ajax/libs/jquery-validate/1.20.0/jquery.validate.min.js        v1.20.0
JS  cdnjs.cloudflare.com/ajax/libs/js-cookie/2.2.1/js.cookie.min.js                     v2.2.1
JS  cdnjs.cloudflare.com/ajax/libs/simplePagination.js/1.6/jquery.simplePagination.min.jsv1.6
JS  cdnjs.cloudflare.com/ajax/libs/slick-carousel/1.8.1/slick.min.js                    v1.8.1
JS  challenges.cloudflare.com/turnstile/v0/api.js                                       (ไม่ระบุเวอร์ชัน)
JS  code.jquery.com/jquery-3.4.1.slim.min.js                                            v3.4.1
JS  code.jquery.com/jquery-3.6.0.min.js                                                 v3.6.0
JS  platform-api.sharethis.com/js/sharethis.js                                          (ไม่ระบุเวอร์ชัน)
JS  player.vimeo.com/api/player.js                                                      (ไม่ระบุเวอร์ชัน)
JS  stackpath.bootstrapcdn.com/bootstrap/4.4.1/js/bootstrap.min.js                      v4.4.1
JS  unpkg.com/@popperjs/core@2/dist/umd/popper.js                                       v2.x
JS  use.fontawesome.com/af939fa17a.js                                                   (ไม่ระบุเวอร์ชัน)
JS  w.sharethis.com/button/buttons.js                                                   (ไม่ระบุเวอร์ชัน)
JS  www.google.com/recaptcha/api.js                                                     (ไม่ระบุเวอร์ชัน)
JS  www.googletagmanager.com/gtag/js                                                    (ไม่ระบุเวอร์ชัน)
JS  www.statcounter.com/counter/counter.js                                              (ไม่ระบุเวอร์ชัน)

== ลิงก์เสียในต้นฉบับ (ปล่อยไว้ตามเดิม) ==
CSS /assets/theme/Main_theme/files/css/preloader.gif [200, image/gif]
CSS /assets/theme/Main_theme/files/css/style-custom.css---- [200, no content-type]
JS /backend/assets/js/jquery-ui/jquery-ui-1.11.4.custom.js [404, text/html]

== ไม่ได้รวม ==
- รูปภาพ โลโก้ ฟอนต์ และ PDF (ลิงก์ใน HTML ยังชี้ไปเว็บรัฐสภา)
- หน้าที่เซิร์ฟเวอร์ตอบ HTTP 500: /view/1/representatives26th/TH-TH , /view/1/ยินดีต้อนรับสภาผู้แทนราษฎร_ชุดที่_26_ติดต่อเรา/TH-TH
- หน้า redirect (ไม่มีเนื้อหาของตัวเอง): /committeeannualbudget/ , /newsapa/ , /pastmeeting/ , /gennews/ , /elaw/ , /help/ , /member_fund/
- /help และ /newsapa พาไป old.parliament.go.th (เว็บเก่าแยกต่างหาก)
- ใน sitemap มีลิงก์ไป ethics.parliament.go.th และ mtcp.parliament.go.th (คนละโดเมนย่อย)
- หน้าที่ไม่อยู่ใน sitemap.xml ไม่ได้สแกน
- โค้ดหลังบ้าน (PHP) ดึงจากเบราว์เซอร์ไม่ได้

== ต้องแก้ก่อนใช้เป็นเว็บของตัวเอง ==
- โลโก้ ตราสัญลักษณ์ และชื่อรัฐสภา
- โค้ดเก็บสถิติของรัฐสภาที่ยังอยู่ใน HTML: Google Analytics/gtag, Matomo, StatCounter, ShareThis
- key ของรัฐสภา: reCAPTCHA (section77) และ Cloudflare Turnstile
- ไลบรารีบางตัวมี license เชิงพาณิชย์ เช่น CanvasJS และ simister.css (Sinister by IncisiveStudio) — ตรวจ license ก่อนใช้
- โค้ดที่เว็บเขียนเองเป็นลิขสิทธิ์ของเจ้าของเว็บ
