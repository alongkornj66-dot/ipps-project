// Third round (2026-12-21): back office A01–A16 (desktop) and phone wireframes M-W01…M-W26 + open menu.
export default (h) => {
  const { X, bar, bars, para, btn, chip, inp, sel, circ, icon, field } = h;
  const burger = '<svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
  const th = (cols) => `<tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr>`;
  const cb = '<span class="cbox"></span>';
  const stat = (t, sub) => `<div class="acard st"><span class="tiny">${t}</span><b class="big">0</b>${sub ? `<span class="tiny">${sub}</span>` : ''}</div>`;

  // ================= back office =================
  const SB = [['สรุปข้อมูล', [['home', 'home', 'ภาพรวม'], ['reports', 'news', 'รายงาน']]],
    ['เนื้อหาเว็บไซต์', [['items', 'grid', 'เนื้อหาทั้งหมด'], ['new', 'doc', 'เพิ่มเนื้อหาใหม่'], ['pages', 'info', 'หน้าเกี่ยวกับเรา'], ['videos', 'play', 'วิดีโอ'], ['files', 'download', 'ไฟล์ให้ดาวน์โหลด'], ['trash', 'x', 'ถังขยะ']]],
    ['สมาชิกและข้อความ', [['members', 'users', 'สมาชิก'], ['messages', 'mail', 'กล่องข้อความ']]],
    ['ตั้งค่าระบบ', [['users', 'user', 'ผู้ดูแลระบบ'], ['emails', 'mail', 'อีเมลจากระบบ'], ['audit', 'list', 'บันทึกการใช้งาน'], ['account', 'eye', 'บัญชีของฉัน']]]];
  const SUB = ['จดหมายข่าว', 'บทความ', 'สิ่งพิมพ์', 'กิจกรรม', 'รายการวิทยุ', 'เกี่ยวกับ IPPS', 'English'];
  const shell = (active, title, body, note) => `
<div class="adm">
  <aside class="asb"${note ? ` data-side="L" data-note="${note}"` : ''}>
    <div class="row g8" style="margin-bottom:14px">${X(34, 34, 'round')}<div style="line-height:1.2"><b style="font-size:13px">สถาบันนโยบายศึกษา</b><div class="tiny" style="color:#ddd">ระบบหลังบ้าน</div></div></div>
    ${SB.map(([g, items]) => `<div class="asg">${g}</div>${items.map(([k, i, t]) => `<div class="asi${k === active || (active === 'item' && k === 'items') ? ' on' : ''}">${icon(i, 14)} ${t}${k === 'items' ? `<span style="flex:1"></span>${icon('down', 12)}` : ''}</div>${k === 'items' && (active === 'items' || active === 'item') ? SUB.map((s) => `<div class="asi sub">${s}<span style="flex:1"></span><span class="cnt" style="background:#777"></span></div>`).join('') : ''}`).join('')}`).join('')}
  </aside>
  <div class="amain-wrap">
    <div class="atop"><b style="font-size:18px">${title}</b><span class="row g10">${inp('ค้นหาทั้งระบบ...  Ctrl K', 230, 'search')}<span class="row g6 tiny">${icon('user', 14)} ชื่อผู้ใช้ <span class="chip" style="font-size:11px">ผู้ดูแลระบบสูงสุด</span></span>${btn('ออกจากระบบ', { sm: 1, icon: 'back' })}</span></div>
    <div class="amain">${body}</div>
  </div>
</div>`;
  const authCard = (title, sub, inner) => `<div class="aauth"><div class="acard" style="width:420px;padding:26px 30px;display:flex;flex-direction:column;gap:8px;align-items:stretch">
    <div class="center">${X(56, 56, 'round')}</div><h2 class="center" style="font-size:20px">${title}</h2><div class="center tiny">${sub}</div>${inner}</div></div>`;

  const aSetup = () => authCard('ตั้งค่าผู้ดูแลระบบคนแรก', 'บัญชีนี้เป็น "ผู้ดูแลระบบสูงสุด" ใช้เพิ่มผู้ดูแลคนอื่นได้ภายหลัง ทำได้ครั้งเดียว', `
    <div data-note="รหัสใช้ครั้งเดียว ดูได้บนเครื่องเซิร์ฟเวอร์ คนนอกจึงตั้งบัญชีไม่ได้">${field('รหัสตั้งค่า *', 356, inp('XXXX-XXXX', 356))}<span class="tiny">รหัสใช้ครั้งเดียว ดูได้ในหน้าต่างที่รันเซิร์ฟเวอร์</span></div>
    <div class="row g10">${field('ชื่อ *', 173)}${field('นามสกุล', 173)}</div>${field('อีเมล *', 356)}
    <div>${field('รหัสผ่าน *', 356)}<span class="tiny">อย่างน้อย 8 ตัว มีทั้งตัวอักษรและตัวเลข</span></div>${field('ยืนยันรหัสผ่าน *', 356)}
    <span class="btn pri" style="justify-content:center;margin-top:6px">${icon('check', 15)} สร้างบัญชีและเข้าสู่ระบบ</span>`);

  const aLogin = () => authCard('เข้าสู่ระบบหลังบ้าน', 'สถาบันนโยบายศึกษา · สำหรับผู้ดูแลและผู้แก้ไขเนื้อหา', `
    ${field('อีเมล', 356)}${field('รหัสผ่าน', 356)}
    <span class="btn pri" style="justify-content:center;margin-top:6px" data-note="เข้าสู่ระบบด้วยบัญชีเจ้าหน้าที่ แยกจากบัญชีสมาชิก">${icon('arrow', 15)} เข้าสู่ระบบ</span>
    <div class="center tiny" style="margin-top:6px">ลืมรหัสผ่าน: ติดต่อผู้ดูแลระบบสูงสุดเพื่อตั้งรหัสใหม่</div><div class="center tiny"><u>${icon('prev', 11)} กลับหน้าเว็บไซต์</u></div>`);

  const aHome = () => shell('home', 'ภาพรวม', `
    <div class="row" style="justify-content:space-between;margin-bottom:12px"><b style="font-size:18px">สวัสดีตอนบ่าย คุณ(ชื่อ)</b><span class="tiny">วันที่ปัจจุบัน</span></div>
    <div class="agrid5" data-note="ตัวเลขสรุป กดแต่ละกล่องเพื่อไปหน้ารายการ">${stat('เนื้อหาที่เผยแพร่แล้ว')}${stat('ฉบับร่าง', 'ยังไม่แสดงบนเว็บ')}${stat('ไฟล์ให้ดาวน์โหลด', 'เฉพาะสมาชิก')}${stat('สมาชิกเว็บไซต์', 'คนใน 30 วัน')}${stat('ดาวน์โหลด 30 วัน')}</div>
    <div class="a2" style="margin-top:14px">
      <div style="display:flex;flex-direction:column;gap:14px">
        <div class="acard" data-note="สิ่งที่ต้องทำ: สมาชิกรอยืนยัน ข้อความใหม่ ส่งอีเมลไม่สำเร็จ ฯลฯ"><b>สิ่งที่ต้องทำ</b><div class="row g10" style="margin-top:8px">${circ('check', 30)}<div>${bar(120, 'dk')}${bar(260, 'lt')}</div></div></div>
        <div class="acard"><div class="row" style="justify-content:space-between"><b>เนื้อหาแยกตามส่วนของเว็บ</b><b>N</b></div><div class="tiny">จำนวนเรื่องที่เผยแพร่ในแต่ละส่วน กดที่แถวเพื่อดูรายการ</div>
          ${[['บทความ', 330], ['จดหมายข่าว', 280], ['สิ่งพิมพ์', 120], ['กิจกรรม', 100], ['รายการวิทยุ', 40], ['เกี่ยวกับ IPPS', 8], ['English', 210]].map(([t, w]) => `<div class="hbar"><span>${t}</span><i style="width:${w}px"></i><span class="tiny">N</span></div>`).join('')}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:14px">
        <div class="acard" data-note="ทางลัด และค้นหาทั้งระบบด้วย Ctrl K"><b>ทางลัด</b><div class="row g8 wrapr" style="margin-top:8px">${btn('เพิ่มเนื้อหาใหม่', { pri: 1, sm: 1, icon: 'doc' })}${btn('เนื้อหาทั้งหมด', { sm: 1, icon: 'grid' })}${btn('เปิดหน้าเว็บไซต์', { sm: 1, icon: 'link' })}</div><div class="tiny" style="margin-top:6px">ค้นหาอะไรก็ได้ในระบบ กด Ctrl K</div></div>
        <div class="acard center"><b style="display:block;text-align:left">แก้ไขล่าสุด</b><div style="padding:22px 0">${icon('clock', 20)}<div class="tiny">ยังไม่มีการแก้ไขเนื้อหา การเพิ่ม แก้ หรือลบเรื่องจะแสดงที่นี่</div>${btn('เพิ่มเนื้อหาใหม่', { sm: 1, icon: 'doc' })}</div></div>
      </div>
    </div>`, 'เมนูหลังบ้าน แบ่ง 4 กลุ่ม เห็นตามสิทธิ์ของบัญชี');

  const chart = (t) => `<div class="acard"><b>${t}</b><div class="tiny">รวม N</div><svg width="400" height="130" viewBox="0 0 440 130" preserveAspectRatio="none"><path d="M0 120H440M0 80H440M0 40H440" stroke="#ddd"/><polyline points="0,110 40,100 80,104 120,80 160,90 200,60 240,72 280,50 320,66 360,40 400,52 440,30" fill="none" stroke="#555" stroke-width="2.5"/></svg><div class="tiny">▸ ดูเป็นตาราง</div></div>`;
  const aReports = () => shell('reports', 'รายงาน', `
    <div class="row" style="justify-content:space-between;align-items:flex-end" data-note="เลือกช่วงเวลา ทุกตัวเลขและกราฟเปลี่ยนตาม"><span class="row g6">${chip('7 วัน')}${chip('30 วัน', 1)}${chip('90 วัน')}${chip('12 เดือน')}${chip('ทั้งหมด')}</span><span class="row g8">${field('ตั้งแต่', 160, inp('วว/ดด/ปปปป', 160, 'cal'))}${field('ถึง', 160, inp('วว/ดด/ปปปป', 160, 'cal'))}${btn('แสดง', { sm: 1 })}</span></div>
    <div class="agrid4" style="margin-top:12px">${stat('สมาชิกทั้งหมด')}${stat('สมาชิกใหม่')}${stat('ดาวน์โหลด')}${stat('ดาวน์โหลดทั้งหมด', 'ตั้งแต่เปิดระบบ')}</div>
    <div class="a2e" style="margin-top:12px">${chart('ดาวน์โหลดรายวัน')}${chart('สมาชิกใหม่รายวัน')}</div>
    <div class="acard" style="margin-top:12px"><b>เอกสารที่ดาวน์โหลดมากที่สุด</b>${[0, 1, 2].map(() => `<div class="hbar"><span style="width:300px">${bar(240)}</span><i style="width:180px"></i><span class="tiny">N</span></div>`).join('')}</div>
    <div class="a2e" style="margin-top:12px"><div class="acard"><b>ดาวน์โหลดตามประเภทไฟล์</b>${['หนังสือ / สิ่งพิมพ์', 'จดหมายข่าว', 'เอกสารแนบในเรื่อง'].map((t) => `<div class="hbar"><span>${t}</span><i style="width:120px"></i><span class="tiny">N</span></div>`).join('')}</div><div class="acard"><b>สมาชิกตามอาชีพ</b>${[0, 1, 2].map(() => `<div class="hbar"><span>${bar(90)}</span><i style="width:90px"></i><span class="tiny">N</span></div>`).join('')}</div></div>
    <div class="acard" style="margin-top:12px" data-note="ส่งออกเป็น Excel หรือ CSV ตามช่วงเวลาที่เลือก"><b>${icon('download', 15)} ส่งออกรายงาน (Excel / CSV)</b>
      ${['รายงานรวม (ทุกแผ่นในไฟล์เดียว)', 'สรุปรายวัน', 'ไฟล์ยอดนิยม', 'ประวัติการดาวน์โหลด', 'สมาชิกที่สมัครในช่วงนี้', 'ข้อความติดต่อ', 'แบบประเมินความพึงพอใจ'].map((t, i) => `<div class="exrow"><div><b style="font-size:13px">${t}</b>${bar(320, 'lt')}</div><span class="row g6">${btn('Excel', { sm: 1, icon: 'download' })}${i ? btn('CSV', { sm: 1, icon: 'download' }) : ''}</span></div>`).join('')}</div>`);

  const aItems = () => shell('items', 'เนื้อหาทั้งหมด', `
    <div class="row g6 wrapr" data-note="กรองตามส่วนของเว็บไซต์ พร้อมจำนวนเรื่อง">${chip('ทุกส่วน', 1)}${SUB.map((s) => chip(s)).join('')}</div>
    <div class="row g10" style="margin:12px 0;align-items:flex-end">${field('ค้นหา', 420, inp('ชื่อเรื่อง ผู้เขียน หรือคำในเรื่องย่อ', 420, 'search'))}${field('เรียงตาม', 220, sel('แก้ไขล่าสุดก่อน', 220))}<span style="flex:1"></span>${btn('เพิ่มเนื้อหาใหม่', { pri: 1, icon: 'doc' })}</div>
    <div class="row g6" style="margin-bottom:8px">${chip('ทั้งหมด', 1)}${chip('เผยแพร่แล้ว')}${chip('ฉบับร่าง')}</div>
    <table class="atbl" data-note="เลือกหลายเรื่องเพื่อเผยแพร่ ซ่อน หรือย้ายไปถังขยะพร้อมกัน">${th([cb, 'รูป', 'ชื่อเรื่อง', 'หมวด', 'วันที่', 'สถานะ', 'ไฟล์', 'แก้ไขล่าสุด', ''])}
      ${Array.from({ length: 8 }, (_, i) => `<tr><td>${cb}</td><td>${X(34, 44)}</td><td>${bar(220, 'dk')}</td><td>${bar(80)}${bar(60, 'lt')}</td><td>${bar(60)}</td><td><span class="chip" style="font-size:11px">${i === 3 ? 'ฉบับร่าง' : 'เผยแพร่แล้ว'}</span></td><td>–</td><td>${bar(70)}</td><td class="row g6">${btn('แก้ไข', { sm: 1 })}${icon('eye', 15)}</td></tr>`).join('')}</table>
    <div class="tiny" style="margin-top:8px">พบ N เรื่อง</div>`);

  const editor = (h2) => `<div class="edtb">${['B', 'I', 'U', 'S', '•', '1.', '“', '⟷', 'link', 'img', 'tbl', '↶', '↷'].map((t) => `<span>${t}</span>`).join('')}</div><div class="edar" style="height:${h2}px">${para(4, 560)}${para(3, 560)}</div>`;
  const aItem = () => shell('item', 'แก้ไขเนื้อหา', `
    <div class="tiny" style="margin-bottom:8px"><u>${icon('prev', 11)} เนื้อหาทั้งหมด</u></div>
    <div class="aedit">
      <div style="display:flex;flex-direction:column;gap:12px">
        <div class="acard" style="display:flex;flex-direction:column;gap:8px">${field('ชื่อเรื่อง *', 610)}
          <div class="row g10">${field('หมวด *', 200, sel('เลือกหมวด', 200))}${field('วันที่', 190, inp('วว/ดด/ปปปป', 190, 'cal'))}${field('ผู้เขียน', 200)}</div>
          ${field('เรื่องย่อ', 610, '<span class="inp area" style="height:70px"></span>')}
          <div data-note="วางข้อความจาก Word ได้เลย หัวข้อ รายการ และตารางยังอยู่"><span class="lbl">เนื้อหา</span>${editor(190)}</div></div>
        <div class="acard" data-note="แนบ PDF Word Excel ได้หลายไฟล์ จัดลำดับได้"><b>${icon('download', 14)} ไฟล์ให้ดาวน์โหลด</b><div class="tiny">ยังไม่มีไฟล์</div><div class="drop">ลากไฟล์มาวาง หรือกดเพื่อเลือก (เลือกได้หลายไฟล์)</div></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px">
        <div class="acard" style="display:flex;flex-direction:column;gap:8px" data-note="บัญชีผู้แก้ไขเนื้อหาบันทึกเป็นฉบับร่าง ผู้ดูแลจึงเผยแพร่"><b>การเผยแพร่</b><span class="chip" style="align-self:flex-start;font-size:11px">เผยแพร่แล้ว</span>${bars(200, 160)}
          <span class="btn pri" style="justify-content:center">${icon('check', 14)} บันทึกและเผยแพร่</span><span class="btn" style="justify-content:center">บันทึกฉบับร่าง</span><span class="btn sm" style="justify-content:center">${icon('eye', 13)} ซ่อน (กลับเป็นฉบับร่าง)</span><span class="center tiny">${icon('link', 12)} ดูบนเว็บไซต์</span><span class="center tiny"><u>ลบเรื่องนี้</u></span></div>
        <div class="acard"><b>รูปประจำเรื่อง</b>${X(240, 170)}<div class="tiny">รูปแสดงเต็มภาพตามสัดส่วนจริง ไม่ถูกตัด</div><div class="drop">ลากมาวาง หรือกดเพื่อเลือก</div></div>
        <div class="acard" data-note="ย้อนกลับไปฉบับก่อนหน้าได้"><b>${icon('clock', 14)} ประวัติการแก้ไข</b><div style="margin-top:6px">${btn('ดูฉบับก่อนหน้า', { sm: 1 })}</div></div>
      </div>
    </div>`);

  const aPages = () => shell('pages', 'หน้าเกี่ยวกับเรา', `
    <div class="row g6" data-note="เลือกหน้า: ไทย อังกฤษ และข้อความเดิมที่เก็บไว้อ้างอิง">${chip('เกี่ยวกับ IPPS (ภาษาไทย)', 1)}${chip('About IPPS (ภาษาอังกฤษ)')}${chip('ข้อความติดต่อจากเว็บเดิม')}</div>
    <div class="acard" style="margin-top:12px;display:flex;flex-direction:column;gap:8px"><span class="tiny">ใช้ที่: หน้าเกี่ยวกับเรา และส่วนแนะนำในหน้าแรก</span>${field('หัวเรื่องของหน้า', 880)}<div><span class="lbl">เนื้อหา</span>${editor(260)}</div>
      <div class="row g16">${btn('บันทึก', { pri: 1, icon: 'check' })}<span class="tiny">${icon('eye', 12)} ดูบนเว็บไซต์</span></div><span class="tiny">บันทึกล่าสุด (วันที่ เวลา)</span></div>`);

  const aVideos = () => shell('videos', 'วิดีโอ', `
    <div class="ainfo">${icon('info', 14)} ใส่ลิงก์ YouTube หรืออัปโหลดไฟล์วิดีโอของสถาบัน (MP4 แบบ H.264)</div>
    <div class="a2e" style="margin-top:12px">
      <div class="acard" data-note="ลำดับบนเว็บ ย้ายขึ้น-ลงได้"><b>วิดีโอบนเว็บไซต์</b>${[0, 1].map(() => `<div class="vrow">${X(110, 64)}<div style="flex:1">${bar(200, 'dk')}${bar(120, 'lt')}<div class="tiny">${icon('down', 11)} ${icon('down', 11)}</div></div>${btn('แก้ไข', { sm: 1 })}${btn('ลบ', { sm: 1, icon: 'x' })}</div>`).join('')}</div>
      <div class="acard" style="display:flex;flex-direction:column;gap:8px"><b>เพิ่มวิดีโอ</b>${field('ชื่อวิดีโอ *', 420)}<div>${field('ลิงก์หรือรหัสคลิป YouTube', 420, inp('https://www.youtube.com/watch?v=...', 420))}<span class="tiny">วางลิงก์จากแถบที่อยู่ของ YouTube ได้เลย</span></div>
        <div><span class="lbl">ไฟล์วิดีโอของสถาบัน (ถ้ามี)</span><div class="drop">ลากไฟล์มาวาง หรือกดเพื่อเลือก · ไม่เกิน 1 GB</div></div><div class="row g16">${btn('เพิ่มวิดีโอ', { pri: 1, icon: 'check' })}<span class="tiny">ยกเลิกการแก้ไข</span></div></div>
    </div>`);

  const aFiles = () => shell('files', 'ไฟล์ให้ดาวน์โหลด', `
    <div class="ainfo"><b>เฉพาะสมาชิก:</b> ต้องเข้าสู่ระบบก่อนดาวน์โหลด · <b>ทุกคน:</b> ผู้เข้าชมทุกคนอ่านและดาวน์โหลดได้</div>
    <div class="tiny" style="margin:8px 0">ไฟล์ทั้งหมด N ไฟล์ · เฉพาะสมาชิก N · ทุกคน N</div>
    <div class="row g10" style="align-items:flex-end;margin-bottom:10px">${field('ค้นหา', 420, inp('ชื่อเรื่องหรือชื่อไฟล์', 420, 'search'))}${field('ประเภท', 200, sel('ทุกประเภท', 200))}${field('ใครดาวน์โหลดได้', 200, sel('ทั้งหมด', 200))}</div>
    <table class="atbl" data-note="ติ๊กเพื่อตั้งไฟล์เป็นเฉพาะสมาชิก หรือเปิดให้ทุกคน (เลือกหลายไฟล์พร้อมกันได้)">${th([cb, 'ไฟล์', 'ประเภท', 'ดาวน์โหลด', 'ใครดาวน์โหลดได้'])}
      ${Array.from({ length: 9 }, (_, i) => `<tr><td>${cb}</td><td>${bar(380, 'dk')}${bar(260, 'lt')}</td><td>หนังสือ / สิ่งพิมพ์</td><td>N</td><td class="row g6">${cb} ${i === 4 ? 'เฉพาะสมาชิก' : 'ทุกคน'}</td></tr>`).join('')}</table>`);

  const aTrash = () => shell('trash', 'ถังขยะ', `
    <div class="tiny" style="margin-bottom:10px">เรื่องที่ลบแล้วอยู่ที่นี่ กด "กู้คืน" แล้วเรื่องจะกลับไปอยู่หมวดเดิม พร้อมสถานะและไฟล์แนบเดิม</div>
    <table class="atbl" data-note="กู้คืนเรื่องที่ลบไปแล้วได้">${th(['ชื่อเรื่อง', 'หมวด', 'ลบเมื่อ', 'การทำงาน'])}${[0, 1, 2].map(() => `<tr><td>${bar(300, 'dk')}</td><td>${bar(90)}</td><td>${bar(90)}</td><td>${btn('กู้คืน', { sm: 1, icon: 'reload' })}</td></tr>`).join('')}</table>
    <div class="tiny center" style="margin-top:10px">(ถ้าไม่มีเรื่องที่ลบ จะแสดงว่า "ถังขยะว่าง")</div>`);

  const aMembers = () => shell('members', 'สมาชิก', `
    ${field('ค้นหาสมาชิก', 900, inp('ชื่อ นามสกุล อีเมล หรือหน่วยงาน', 900, 'search'))}
    <div class="row g6" style="margin:10px 0" data-note="กรองตามสถานะ: ใช้งานได้ รอยืนยันอีเมล ระงับ">${chip('ทั้งหมด (N)', 1)}${chip('ใช้งานได้ (N)')}${chip('รอยืนยันอีเมล (N)')}${chip('ระงับ (N)')}</div>
    <table class="atbl" data-note="กดชื่อเพื่อดูรายละเอียด ประวัติการดาวน์โหลด ยืนยันให้ ระงับ หรือลบ">${th([cb, 'สมาชิก', 'หน่วยงาน / อาชีพ', 'สมัครเมื่อ', 'สถานะ', 'ดาวน์โหลด'])}
      ${Array.from({ length: 6 }, (_, i) => `<tr><td>${cb}</td><td>${bar(140, 'dk')}${bar(160, 'lt')}</td><td>${bar(150)}${bar(80, 'lt')}</td><td>${bar(70)}</td><td><span class="chip" style="font-size:11px">${['ใช้งานได้', 'รอยืนยันอีเมล', 'ใช้งานได้', 'ระงับ', 'ใช้งานได้', 'ใช้งานได้'][i]}</span></td><td>N</td></tr>`).join('')}</table>
    <div class="tiny" style="margin-top:8px">ทั้งหมด N รายการ</div>`);

  const aMessages = () => shell('messages', 'กล่องข้อความ', `
    <div class="row g6" data-note="2 แท็บ: ข้อความจากหน้าติดต่อเรา และแบบประเมินความพึงพอใจ">${chip('ข้อความติดต่อ', 1)}${chip('แบบประเมินความพึงพอใจ')}</div>
    <div class="row g10" style="margin:10px 0;align-items:flex-end">${field('ค้นหา', 640, inp('ชื่อ อีเมล เรื่อง หรือข้อความ', 640, 'search'))}${field('สถานะ', 250, sel('ทั้งหมด', 250))}</div>
    <div class="acard" style="padding:0" data-note="เปิดอ่าน ตอบทางอีเมล เปลี่ยนสถานะ ใหม่ / อ่านแล้ว / จัดการแล้ว">${Array.from({ length: 5 }, (_, i) => `<div class="mrow">${circ('mail', 30)}<div style="flex:1"><div class="row g10">${bar(140, 'dk')}${bar(120, 'lt')}</div>${bar(420)}</div><span class="chip" style="font-size:11px">${['ใหม่', 'ใหม่', 'อ่านแล้ว', 'จัดการแล้ว', 'อ่านแล้ว'][i]}</span><span class="tiny">วันที่</span></div>`).join('')}</div>`);

  const aUsers = () => shell('users', 'ผู้ดูแลระบบ', `
    <div class="ainfo"><b>ผู้ดูแลระบบสูงสุด:</b> จัดการได้ทุกอย่าง รวมถึงลบเนื้อหา แก้หน้าเกี่ยวกับเรา วิดีโอ และบัญชีผู้ดูแล<br><b>ผู้แก้ไขเนื้อหา:</b> เพิ่มและแก้ไขเนื้อหา อัปโหลดไฟล์ (ลบเนื้อหาไม่ได้)</div>
    <table class="atbl" style="margin-top:10px" data-note="เปลี่ยนสิทธิ์ ตั้งรหัสใหม่ หรือระงับบัญชี">${th(['ชื่อ', 'อีเมล', 'สิทธิ์', 'สถานะ', 'เข้าระบบล่าสุด', ''])}${[0, 1].map(() => `<tr><td>${bar(130, 'dk')}</td><td>${bar(150)}</td><td>${sel('ผู้ดูแลระบบสูงสุด', 170)}</td><td><span class="chip" style="font-size:11px">ใช้งานได้</span></td><td>${bar(90)}</td><td>${btn('ตั้งรหัสใหม่', { sm: 1 })}</td></tr>`).join('')}</table>
    <div class="acard" style="margin-top:12px;width:560px;display:flex;flex-direction:column;gap:8px" data-note="เพิ่มบัญชีเจ้าหน้าที่ แล้วแจ้งให้เจ้าของเปลี่ยนรหัสเอง"><b>${icon('user', 14)} เพิ่มผู้ดูแลระบบ</b><div class="row g10">${field('ชื่อ *', 255)}${field('นามสกุล', 255)}</div><div class="row g10">${field('อีเมล *', 255)}${field('สิทธิ์', 255, sel('ผู้แก้ไขเนื้อหา', 255))}</div><div>${field('รหัสผ่านเริ่มต้น *', 520)}<span class="tiny">อย่างน้อย 8 ตัว มีทั้งตัวอักษรและตัวเลข</span></div><div>${btn('เพิ่มบัญชี', { pri: 1, icon: 'user' })}</div></div>`);

  const aEmails = () => shell('emails', 'อีเมลจากระบบ', `
    <div class="a2e">
      <div class="acard" style="display:flex;flex-direction:column;gap:6px" data-note="สถานะการตั้งค่าอีเมล ตั้งบนเครื่องเซิร์ฟเวอร์ ไม่ใช่ผ่านหน้าเว็บ"><b>การตั้งค่า</b><div class="ainfo">${icon('info', 14)} <b>ยังไม่ได้ตั้งค่าเซิร์ฟเวอร์อีเมล</b> ตอนนี้ระบบยังไม่ส่งอีเมลออกไปจริง ทุกฉบับถูกเก็บเป็นไฟล์ไว้บนเครื่องเซิร์ฟเวอร์</div>
        ${['เซิร์ฟเวอร์อีเมล', 'ผู้ใช้', 'ส่งในนาม', 'ที่อยู่เว็บในลิงก์', 'แจ้งข้อความใหม่ไปที่'].map((t) => `<div class="row g16 tiny" style="color:#2e2e2e"><span style="width:130px">${t}</span>${bar(150)}</div>`).join('')}<span class="tiny">▸ วิธีตั้งค่า (สำหรับผู้ดูแลเซิร์ฟเวอร์)</span></div>
      <div class="acard" style="display:flex;flex-direction:column;gap:8px;align-self:start"><b>${icon('mail', 14)} ส่งอีเมลทดสอบ</b>${field('ส่งไปที่', 420)}<div>${btn('ส่งอีเมลทดสอบ', { pri: 1, icon: 'mail' })}</div></div>
    </div>
    <b style="display:block;margin:14px 0 6px">อีเมลที่ระบบส่ง (ล่าสุดก่อน)</b>
    <table class="atbl" data-note="บันทึกอีเมลยืนยันสมาชิกและอีเมลตั้งรหัสผ่านทุกฉบับ">${th(['เวลา', 'ถึง', 'เรื่อง', 'ประเภท', 'ผล'])}${[0, 1, 2].map((i) => `<tr><td>${bar(90)}</td><td>${bar(150)}</td><td>${bar(220)}</td><td>${['ยืนยันอีเมลสมาชิก', 'ตั้งรหัสผ่านใหม่', 'ทดสอบ'][i]}</td><td><span class="chip" style="font-size:11px">เก็บในเครื่อง</span></td></tr>`).join('')}</table>`);

  const aAudit = () => shell('audit', 'บันทึกการใช้งาน', `
    <table class="atbl" data-note="ใครทำอะไร เมื่อไร (เข้าสู่ระบบ ลบสมาชิก ลบข้อความ ส่งออกข้อมูล ฯลฯ)">${th(['เวลา', 'ผู้ใช้', 'ทำอะไร', 'กับอะไร'])}${Array.from({ length: 12 }, (_, i) => `<tr><td>${bar(100)}</td><td>${bar(150)}</td><td>${['เข้าสู่ระบบ', 'ลบสมาชิก', 'เข้าสู่ระบบ', 'ลบข้อความ', 'สมัครสมาชิก', 'เข้าสู่ระบบ'][i % 6]}</td><td>${bar(130, 'lt')}</td></tr>`).join('')}</table>
    <div class="row" style="justify-content:space-between;margin-top:8px"><span class="tiny">แสดง 1–50 จาก N รายการ</span><span class="row g6">${btn('ก่อนหน้า', { sm: 1 })}<span class="tiny">หน้า 1 / N</span>${btn('ถัดไป', { sm: 1 })}</span></div>`);

  const aAccount = () => shell('account', 'บัญชีของฉัน', `
    <div class="a2e">
      <div class="acard" data-note="รายการสิ่งที่บัญชีนี้ทำได้ ตามสิทธิ์"><b>${icon('user', 14)} ข้อมูลบัญชี</b>${['ชื่อ', 'อีเมล', 'สิทธิ์', 'เข้าระบบล่าสุด'].map((t) => `<div class="row g16 tiny" style="color:#2e2e2e;margin:4px 0"><span style="width:100px">${t}</span>${bar(150)}</div>`).join('')}
        <b style="display:block;margin-top:10px">ทำอะไรได้บ้าง</b>${['ดูเนื้อหาทั้งหมด รวมฉบับร่าง', 'เพิ่มและแก้ไขเนื้อหา', 'เผยแพร่เนื้อหา', 'ลบเนื้อหาและกู้คืนจากถังขยะ', 'อัปโหลดรูปและไฟล์', 'แก้ไขหน้าเกี่ยวกับเรา', 'จัดการวิดีโอ', 'จัดการสมาชิกเว็บไซต์', 'อ่านข้อความติดต่อ', 'จัดการบัญชีผู้ดูแลระบบ', 'ดูรายงาน', 'ดูบันทึกการใช้งาน'].map((t) => `<div class="row g6 tiny" style="color:#2e2e2e">${icon('check', 12)} ${t}</div>`).join('')}</div>
      <div class="acard" style="display:flex;flex-direction:column;gap:8px;align-self:start"><b>เปลี่ยนรหัสผ่าน</b>${field('รหัสผ่านปัจจุบัน', 420)}<div>${field('รหัสผ่านใหม่', 420)}<span class="tiny">อย่างน้อย 8 ตัว มีทั้งตัวอักษรและตัวเลข</span></div>${field('ยืนยันรหัสผ่านใหม่', 420)}<div>${btn('เปลี่ยนรหัสผ่าน', { pri: 1, icon: 'check' })}</div></div>
    </div>`);

  const admin = { aSetup, aLogin, aHome, aReports, aItems, aItem, aPages, aVideos, aFiles, aTrash, aMembers, aMessages, aUsers, aEmails, aAudit, aAccount };

  // ================= phone =================
  const W = 358;
  const mHead = () => `<div class="mstrip">${icon('user', 11)} เครื่องมือช่วยการเข้าถึง</div>
<div class="mhead">${X(34, 34, 'round')}<div style="flex:1;line-height:1.15"><b style="font-size:13px">สถาบันนโยบายศึกษา</b><div style="font-size:10px">Institute of Public Policy Studies</div></div>${circ('user', 30)}${circ('search', 30)}<span class="circ" style="width:30px;height:30px">${burger}</span></div>`;
  const mHero = ({ badge, title, lead = 2, b1, b2, extra = '' }) => `<div class="mhero">${chip(badge)}<h1>${title}</h1>${lead ? bars(...Array.from({ length: lead }, (_, i) => (i === lead - 1 ? 200 : 326))) : ''}${extra}${b1 ? `<span class="btn pri mfull">${b1}${icon('arrow', 14)}</span>` : ''}${b2 ? `<span class="btn mfull">${b2}</span>` : ''}</div>`;
  const mCrumbs = (c) => `<div class="mcrumb">${c.join(' / ')}</div>`;
  const mFoot = () => `<div class="mfoot"><div class="row g8">${X(36, 36, 'round')}<div><b style="font-size:13px">สถาบันนโยบายศึกษา</b>${bar(180, 'lt')}</div></div>
  <div class="frow">${icon('pin', 13)}${bars(260, 200)}</div><div class="frow">${icon('phone', 13)}${bars(120)}</div><div class="frow">${icon('mail', 13)}${bars(140, 140)}</div>
  ${X(326, 130, '', '<span class="xlabel">แผนที่</span>')}<div class="row g8" style="margin-top:10px">${circ('globe', 30)}<span class="circ" style="width:30px;height:30px;font-size:9px">LINE</span></div><div class="row g6" style="margin:8px 0">${icon('sitemap', 15)} ผังเว็บไซต์</div>
  <div class="tiny center" style="border-top:1px solid #999;padding-top:8px">วิดีโอ · รายการวิทยุ · กิจกรรม · English<br>แบบประเมินความพึงพอใจ</div><div class="tiny center" style="margin-top:6px">© 2569 สถาบันนโยบายศึกษา</div></div>`;
  const mp = (hero, crumbs, body) => `${mHead()}${hero}${mCrumbs(crumbs)}<div class="mwrap">${body}</div>${mFoot()}`;
  const mCard = (imgH = 180, o = {}) => `<div class="card" style="width:${W}px">${X(W - 4, imgH, 'flat', o.play ? `<span class="playc">${icon('play', 16)}</span>` : '')}<div class="cb">${o.date !== false ? `<span class="dchip">${icon('cal', 11)} วันที่</span>` : ''}${bars(300, 260)}${o.text !== false ? bars(320, 220) : ''}</div></div>`;
  const mRow = (o = {}) => `<div class="mrow2">${X(o.w || 64, o.h || 84)}<div style="flex:1">${o.title || bar(220, 'dk')}<div class="row g6 tiny">${icon('cal', 11)}${bar(70, 'lt')}</div>${o.ex || bars(260, 200)}</div></div>`;
  const mH2 = (t, ic) => `<div class="h2row line" style="margin:22px 0 10px"><h2 style="font-size:18px">${ic ? icon(ic, 16) : ''} ${t}</h2></div>`;
  const mBtn = (t) => `<div class="center" style="margin:12px 0">${btn(t, { sm: 1, arrow: 1 })}</div>`;
  const mChips = (list) => `<div class="mchips">${list.map((t, i) => chip(t, i === 0)).join('')}</div>`;
  const mFilt = () => `<div style="display:flex;flex-direction:column;gap:8px;margin:10px 0">${sel('ทุกปี (พ.ศ.)', W)}${inp('ค้นหาในหมวดนี้', W, 'search')}</div>`;
  const mPager = () => `<div class="pager">${circ('prev', 28)}<span class="pg on">1</span><span class="pg">2</span><span class="pg">…</span><span class="pg">N</span>${circ('next', 28)}</div>`;
  const mMenu = (on) => `<div class="side" style="margin-top:16px">${['เกี่ยวกับสถาบัน', 'IPPS in last year', 'เว็บไซต์แนะนำ', 'ภาพกิจกรรม', 'ติดต่อเรา'].map((t) => `<div class="si${t === on ? ' on' : ''}">${t}${icon('next', 13)}</div>`).join('')}</div>`;
  const mTiles = () => `<div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">${[['users', 'กิจกรรม'], ['user', 'สมัครสมาชิก ดาวน์โหลดเอกสาร'], ['globe', 'About IPPS in English']].map(([i, t], k) => `<div class="tile${k === 2 ? ' lt' : ''}" style="height:64px;flex-direction:row">${icon(i, 22)}<span>${t}</span></div>`).join('')}</div>`;
  const mF = (l, inner) => field(l, W, inner);
  const mShelf = (n, w, hh, tag = -1) => `<div class="shelf" style="flex-wrap:wrap;gap:14px 0;padding:14px 6px 10px">${Array.from({ length: n }, (_, i) => `<div class="bk" style="width:${Math.floor(330 / Math.min(n, w === 100 ? 3 : 2))}px">${X(w, hh)}${i === tag ? `<span class="ltag">${icon('info', 11)} ข้อมูลหนังสือ</span>` : ''}${bars(w - 10)}</div>`).join('')}</div>`;
  const hl = '<span class="hlw">ประชาธิปไตย</span>';
  const card2 = (inner) => `<div class="box" style="margin-top:16px">${inner}</div>`;

  const m = {};
  m.intro = () => `<div class="introst" style="height:760px"><div class="ishape s1" style="left:-120px"></div><div class="ishape s2" style="right:-200px"></div>
    <div class="icenter" data-note="หน้าเปิดบนมือถือ: โลโก้ ชื่อ และปุ่มเข้าสู่เว็บไซต์">${X(90, 90)}<h1 style="font-size:30px;margin-top:12px">สถาบันนโยบายศึกษา</h1><div>Institute of Public Policy Studies</div><i class="bar" style="width:60px;height:4px;margin:12px auto"></i><div class="tiny">มูลนิธิส่งเสริมนโยบายศึกษา</div><div style="margin-top:18px">${btn('เข้าสู่เว็บไซต์', { pri: 1, arrow: 1 })}</div><div class="row g8 center" style="margin-top:14px"><span class="dots sm" style="margin:0"><i class="on"></i><i></i></span>${circ('pause', 26)}</div></div></div>`;
  m.home = () => `${mHead()}<div class="mhero" style="position:relative" data-note="สไลด์ภาพหลัก บนมือถือแสดงเฉพาะข้อความและปุ่ม"><div class="row g6" style="justify-content:flex-end">${circ('prev', 24)}${circ('pause', 24)}${circ('next', 24)}</div>${chip('Institute of Public Policy Studies (IPPS)')}<h1>สถาบันนโยบายศึกษา</h1>${bars(326, 326, 326, 200)}<span class="btn pri mfull">เกี่ยวกับ IPPS${icon('arrow', 14)}</span><span class="btn mfull">${icon('user', 14)} สมัครสมาชิก</span><div class="dots sm"><i class="on"></i><i></i><i></i><i></i></div></div>
  <div class="mwrap"><div class="pc" style="margin-top:14px">${circ('user', 40)}<div><span class="tiny">สมาชิก</span><b>สมัครสมาชิกฟรี</b>${bar(200, 'lt')}</div></div><div class="pc dk" style="margin-top:10px">${circ('book', 40)}<div><span class="tiny">e-Library</span><b>อ่านสิ่งพิมพ์แบบ e-Book</b>${bar(200, 'lt')}</div></div>
  ${mH2('บริการข้อมูลของสถาบัน')}<div class="row" style="justify-content:space-around" data-note="ปัดซ้าย-ขวาเพื่อดูบริการอื่น">${[['news', 'จดหมายข่าว'], ['doc', 'บทความ']].map(([i, t]) => `<div class="sv"><span class="svi">${icon(i, 30)}</span>${t}</div>`).join('')}</div><div class="dots sm"><i class="on"></i><i></i><i></i><i></i></div>
  ${mH2('หมวดเนื้อหา')}${[['news', 'จดหมายข่าว', ['จากสถาบันนโยบายศึกษา', 'ติดตามประชาธิปไตย', 'ฉบับย้อนหลัง']], ['doc', 'บทความ', ['ปฏิรูปสังคม', 'ปฏิรูปการเมือง', 'ปุจฉา-วิสัชนา', 'บทความทั่วไป']], ['book', 'สิ่งพิมพ์', ['สิ่งพิมพ์ของสถาบัน', 'สื่อการศึกษา', 'แนะนำสื่อความรู้']]].map(([i, t, rows]) => `<div class="cat" style="margin-bottom:10px"><div class="cath">${icon(i, 15)} ${t}<span style="flex:1"></span>${icon('arrow', 14)}</div>${rows.map((r) => `<div class="catr">${icon('list', 12)} ${r}<span style="flex:1"></span><span class="cnt"></span></div>`).join('')}</div>`).join('')}<div class="tiny center">(ต่อด้วย กิจกรรมและสื่อ, เกี่ยวกับ IPPS, English)</div>
  ${mH2('เรื่องเด่น')}${X(W, 190)}${bars(300, 200)}<div class="dots sm"><i class="on"></i><i></i><i></i></div>
  ${mH2('เรื่องล่าสุด')}${[1, 1, 0].map((n) => `<div class="lat">${icon('doc', 16)}<div style="flex:1">${bars(250)}${bar(130, 'lt')}</div>${n ? '<span class="new">NEW</span>' : ''}</div>`).join('')}
  ${mH2('ปฏิทินการเผยแพร่')}<div class="calw"><div class="calh">${icon('prev', 13)} เดือน ปี ${icon('next', 13)}</div><div class="calg">${['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map((d) => `<b>${d}</b>`).join('')}${Array.from({ length: 35 }, (_, i) => `<span>${i >= 1 && i <= 31 ? i : ''}</span>`).join('')}</div></div>
  ${mH2('กิจกรรมล่าสุด')}${[0, 1].map(() => `<div class="act"><span class="dbox">วัน<br>เดือน ปี</span><div>${bars(250, 200)}</div></div>`).join('')}
  ${mH2('เนื้อหาล่าสุด')}${mChips(['บทความ', 'จดหมายข่าว', 'สิ่งพิมพ์', 'กิจกรรม'])}<div style="margin-top:10px">${mCard(170)}</div><div class="row g6" style="justify-content:flex-end;margin-top:8px">${circ('prev', 28)}${circ('next', 28)}</div>
  ${mH2('สิ่งพิมพ์')}${mChips(['สิ่งพิมพ์ของสถาบัน', 'สื่อการศึกษา', 'แนะนำสื่อความรู้'])}<div style="margin-top:10px">${mShelf(2, 130, 175)}</div></div>${mFoot()}`;
  m.about = () => mp(mHero({ badge: 'เกี่ยวกับ IPPS', title: 'สถาบันนโยบายศึกษา', b1: 'อ่านเกี่ยวกับสถาบัน', b2: 'สมัครสมาชิก' }), ['หน้าแรก', 'เกี่ยวกับ IPPS'],
    `<div data-note="บนมือถือ เมนูย่อยอยู่ก่อนเนื้อหา และทางลัดอยู่ท้ายหน้า">${mMenu('เกี่ยวกับสถาบัน')}</div><div class="art" style="margin-top:16px;padding:16px"><h2 class="center" style="font-size:18px">สถาบันนโยบายศึกษา</h2>${para(5, 320)}<h3 class="center">กำเนิด</h3>${para(6, 320)}<div class="row g10 center">${[0, 1, 2].map(() => `<div class="ph">${X(90, 105)}${bars(70)}</div>`).join('')}</div>${para(4, 320)}<h3 class="center">วัตถุประสงค์</h3><ol class="ol">${[0, 1, 2, 3].map(() => `<li>${bars(290, 200)}</li>`).join('')}</ol></div>${mTiles()}`);
  m.activities = () => mp(mHero({ badge: 'เกี่ยวกับ IPPS', title: 'กิจกรรม', b1: 'ดูกิจกรรม', b2: 'เกี่ยวกับ IPPS' }), ['หน้าแรก', 'กิจกรรม'],
    `${mFilt()}<div class="tiny">พบ N รายการ · หน้า 1 จาก N</div><div style="display:flex;flex-direction:column;gap:14px;margin-top:10px" data-note="การ์ดเรียงลงมาทีละใบ">${[0, 1, 2].map(() => mCard(200)).join('')}</div>${mPager()}`);
  m.lastyear = () => mp(mHero({ badge: 'เกี่ยวกับ IPPS', title: 'IPPS in last year', lead: 1, b1: 'อ่านสรุปผลงาน', b2: 'กิจกรรม' }), ['หน้าแรก', 'เกี่ยวกับ IPPS', 'IPPS in last year'],
    `${mMenu('IPPS in last year')}${mH2('IPPS in last year')}<div class="tl" data-note="ไทม์ไลน์ เรียงจากปีล่าสุด">${[0, 1, 2].map(() => `<div class="tli"><span class="tldot"></span><div class="tlc">${X(70, 90)}<div style="flex:1"><span class="dchip">ปี ค.ศ. (พ.ศ.)</span>${bar(120, 'dk')}${bars(190, 170, 140)}${btn('อ่านต่อ', { sm: 1, arrow: 1 })}</div></div></div>`).join('')}</div>`);
  m.links = () => mp(mHero({ badge: 'เกี่ยวกับ IPPS', title: 'เว็บไซต์แนะนำ', lead: 1, b1: 'ดูเว็บไซต์แนะนำ', b2: 'ติดต่อเรา' }), ['หน้าแรก', 'เกี่ยวกับ IPPS', 'เว็บไซต์แนะนำ'],
    `${mMenu('เว็บไซต์แนะนำ')}${mH2('เว็บไซต์แนะนำ')}<div data-note="ลิงก์เปิดในแท็บใหม่">${['KA', 'PU', 'TH', 'PA', 'MD', 'NH'].map((k) => `<div class="lnk"><span class="ini">${k}</span><div style="flex:1">${bar(220, 'dk')}${bar(100, 'lt')}</div>${icon('link', 15)}</div>`).join('')}</div>`);
  m.newsletter = () => mp(mHero({ badge: 'จดหมายข่าวรายเดือน', title: 'จดหมายข่าว', lead: 3, b1: 'อ่านจดหมายข่าว', b2: 'ฉบับย้อนหลัง' }), ['หน้าแรก', 'จดหมายข่าว', 'ทั้งหมด'],
    `<div style="margin-top:14px" data-note="แถบหมวดเลื่อนซ้าย-ขวาได้">${mChips(['ทั้งหมด', 'จากสถาบันนโยบายศึกษา', 'ติดตามประชาธิปไตย'])}</div>${mFilt()}${mH2('จากสถาบันนโยบายศึกษา', 'news')}${[0, 1, 2].map(() => mRow()).join('')}${mBtn('ดูทั้งหมด')}${mH2('ติดตามประชาธิปไตย', 'globe')}${[0, 1].map(() => mRow()).join('')}${mBtn('ดูทั้งหมด')}${mH2('ฉบับย้อนหลัง', 'cal')}${[0, 1].map(() => `<div class="iss" style="margin-bottom:8px"><span class="ibox">เดือน<br>ปี</span><div>${bars(200, 120)}</div></div>`).join('')}${mBtn('ดูฉบับย้อนหลังทั้งหมด')}`);
  m.articles = () => mp(mHero({ badge: 'บทความ', title: 'บทความ', lead: 3, b1: 'อ่านบทความ', b2: 'ค้นหาบทความ' }), ['หน้าแรก', 'บทความ', 'ทั้งหมด'],
    `<div style="margin-top:14px">${mChips(['ทั้งหมด', 'ปฏิรูปสังคม', 'ปฏิรูปการเมือง', 'ปุจฉา-วิสัชนา'])}</div>${mFilt()}${mH2('ปฏิรูปสังคม', 'users')}<div style="display:flex;flex-direction:column;gap:12px" data-note="แต่ละหมวดเรียงการ์ดลงมา + ปุ่มดูทั้งหมด">${mCard(180)}${mCard(180)}</div>${mBtn('ดูปฏิรูปสังคมทั้งหมด')}${mH2('ปฏิรูปการเมือง', 'building')}${mCard(180)}${mBtn('ดูปฏิรูปการเมืองทั้งหมด')}<div class="tiny center">(ต่อด้วย ปุจฉา-วิสัชนา และบทความทั่วไป)</div>`);
  m.publications = () => mp(mHero({ badge: 'สิ่งพิมพ์', title: 'สิ่งพิมพ์', lead: 3, b1: 'ดูสิ่งพิมพ์', b2: 'วิดีโอ' }), ['หน้าแรก', 'สิ่งพิมพ์', 'ทั้งหมด'],
    `<div style="margin-top:14px">${mChips(['ทั้งหมด', 'สิ่งพิมพ์ของสถาบัน', 'สื่อการศึกษา', 'แนะนำสื่อความรู้'])}</div>${mFilt()}${mH2('สิ่งพิมพ์ของสถาบัน', 'book')}<div data-note="ชั้นหนังสือ 2 เล่มต่อแถว ป้าย ข้อมูลหนังสือ ยังอยู่ใต้ปก">${mShelf(4, 130, 175, 3)}</div>${mBtn('ดูสิ่งพิมพ์ของสถาบันทั้งหมด')}${mH2('สื่อการศึกษา', 'grid')}${mShelf(2, 130, 175)}${mBtn('ดูสื่อการศึกษาทั้งหมด')}`);
  m.radio = () => mp(mHero({ badge: 'สิ่งพิมพ์และสื่อ', title: 'รายการวิทยุ', b1: 'ฟังรายการวิทยุ', b2: 'สิ่งพิมพ์' }), ['หน้าแรก', 'รายการวิทยุ'],
    `${mFilt()}<div class="tiny">พบ N รายการ · หน้า 1 จาก N</div><div data-note="รายการเรียงลงมา 12 รายการต่อหน้า">${[0, 1, 2, 3, 4].map(() => mRow({ w: 70, h: 56 })).join('')}</div>${mPager()}`);
  m.videos = () => mp(mHero({ badge: 'สื่อการศึกษา', title: 'วิดีโอเพื่อการศึกษา', lead: 1, b1: 'ชมวิดีโอ', b2: 'สิ่งพิมพ์' }), ['หน้าแรก', 'สิ่งพิมพ์', 'วิดีโอ'],
    `<div style="display:flex;flex-direction:column;gap:14px;margin-top:16px" data-note="กดภาพเพื่อเล่นวิดีโอ YouTube">${mCard(200, { play: 1, date: false, text: false })}${mCard(200, { play: 1, date: false, text: false })}</div>`);
  m.archive = () => mp(mHero({ badge: 'จดหมายข่าว', title: 'ฉบับย้อนหลัง', b1: 'ดูทุกฉบับ', b2: 'จดหมายข่าว' }), ['หน้าแรก', 'จดหมายข่าว', 'ฉบับย้อนหลัง'],
    `${mH2('อ่านแบบ e-Book')}<div data-note="ชั้นหนังสือ 3 ฉบับต่อแถว">${mShelf(6, 100, 135)}</div>${mH2('ทุกฉบับ แยกตามปี')}<div class="row g6 wrapr">${chip('ทุกปี')}${chip('พ.ศ. 2563', 1)}${chip('พ.ศ. 2562')}${chip('พ.ศ. 2561')}${chip('พ.ศ. 2560')}${chip('…')}</div><div style="margin-top:10px">${[0, 1, 2, 3].map(() => `<div class="iss" style="margin-bottom:8px"><span class="ibox">เดือน<br>ปี</span><div>${bars(200, 120)}</div></div>`).join('')}</div>`);
  m.issue = () => mp(mHero({ badge: 'จดหมายข่าวรายเดือน', title: 'ฉบับเดือน (เดือน ปี)', lead: 1, b1: 'อ่านฉบับนี้', b2: 'ฉบับย้อนหลัง' }), ['หน้าแรก', 'จดหมายข่าว', 'ฉบับย้อนหลัง', 'ฉบับเดือน…'],
    `<div class="isum" style="flex-direction:column;align-items:stretch" data-note="ปุ่มอ่าน e-Book และดาวน์โหลด PDF กว้างเต็มจอ">${X(120, 160)}<span class="tiny">เดือน ปี</span><b>จดหมายข่าว ฉบับเดือน…</b>${bars(300)}<span class="btn pri mfull">${icon('book', 14)} อ่านแบบ e-Book</span><span class="btn mfull">${icon('download', 14)} ดาวน์โหลด PDF</span><span class="tiny center">หน้าเดิมบนเว็บไซต์เก่า</span></div>
    ${mH2('จากสถาบันนโยบายศึกษา', 'news')}${mRow()}${mH2('ติดตามประชาธิปไตย', 'globe')}${mRow()}${mH2('ปฏิรูปสังคม', 'users')}${mRow()}${mRow()}${card2(`<span class="tiny">${icon('prev', 11)} ฉบับก่อนหน้า</span>${bars(240)}`)}`);
  const share = `<div class="row g6 center" style="margin:10px 0">แชร์ <span class="circ" style="width:28px;height:28px">f</span><span class="circ" style="width:28px;height:28px;font-size:8px">LINE</span><span class="circ" style="width:28px;height:28px">X</span>${circ('link', 28)}${circ('print', 28)}</div>`;
  m.article = () => mp(mHero({ badge: 'บทความทั่วไป', title: 'บทความ', lead: 0, b1: 'อ่านเรื่องนี้', b2: 'บทความทั้งหมด' }), ['หน้าแรก', 'บทความ', 'บทความทั่วไป', 'ชื่อเรื่อง'],
    `<div class="reader" style="width:auto;padding:16px;margin-top:16px"><div class="row g6 center">${chip('บทความทั่วไป')}${chip('ปฏิรูปสังคม')}</div><h1 class="center" style="font-size:22px;margin:10px 0">ชื่อบทความ</h1><div class="tiny center">วันที่ · ผู้เขียน · อ่านประมาณ N นาที</div><div data-note="ปุ่มแชร์อยู่ใต้ชื่อเรื่อง">${share}</div>${[5, 4, 6, 4].map((n) => `<div class="p">${para(n, 320)}</div>`).join('')}<div class="tiny" style="border-top:2px solid #333;padding-top:6px">เชิงอรรถ / ที่มา</div>${card2(`<span class="tiny">${icon('prev', 11)} เรื่องก่อนหน้า</span>${bars(240)}`)}</div>${card2(`<h3 style="margin-top:0">ล่าสุดในบทความทั่วไป</h3>${[0, 1, 2].map(() => `<div class="lat">${X(54, 42)}<div>${bars(230)}${bar(90, 'lt')}</div></div>`).join('')}`)}`);
  m.book = () => mp(mHero({ badge: 'สิ่งพิมพ์ของสถาบัน', title: 'สิ่งพิมพ์', lead: 0, b1: 'อ่านเรื่องนี้', b2: 'สิ่งพิมพ์ทั้งหมด' }), ['หน้าแรก', 'สิ่งพิมพ์', 'ชื่อหนังสือ'],
    `<div class="reader" style="width:auto;padding:16px;margin-top:16px"><div class="row center">${chip('สิ่งพิมพ์ของสถาบัน')}</div><h1 class="center" style="font-size:22px;margin:10px 0">ชื่อหนังสือ</h1><div class="tiny center">ผู้เขียน · อ่านประมาณ N นาที</div>${share}<div style="display:flex;justify-content:center">${X(190, 260)}</div>${bars(320, 300, 200)}<table class="meta">${['ผู้เขียน', 'ปีที่พิมพ์', 'จำนวนหน้า', 'ISBN', 'คำสำคัญ'].map((t) => `<tr><td>${t}</td><td>${bar(150)}</td></tr>`).join('')}</table>
    <div class="att" data-note="ปุ่มอ่าน e-Book และดาวน์โหลด กว้างเต็มกล่อง"><div class="row g6" style="font-weight:600">${icon('doc', 14)} เอกสารแนบ</div><div class="row g8" style="margin:8px 0"><span class="pdf">PDF</span><div>${bar(200, 'dk')}${bar(160, 'lt')}</div></div><span class="btn mfull">${icon('book', 14)} อ่าน e-Book</span><span class="btn pri mfull">${icon('download', 14)} ดาวน์โหลด</span></div>
    ${card2(`<span class="tiny">${icon('prev', 11)} เรื่องก่อนหน้า</span>${bars(240)}`)}${card2(`<span class="tiny">เรื่องถัดไป ${icon('next', 11)}</span>${bars(240)}`)}</div><div class="box center" style="background:#5a5a5a;color:#fff;margin-top:16px"><h3 style="margin-top:0">สมัครสมาชิกฟรี</h3>${bars(280)}${btn('สมัครสมาชิก', { sm: 1, icon: 'user' })}</div>${mH2('เรื่องที่เกี่ยวข้อง')}${mCard(260)}`);
  m.flip = () => `<div class="fbm"><div class="center">${X(34, 34, 'round')}</div><div class="row g6 center" style="margin-top:8px">${['home', 'download', 'prev', 'next', 'zin', 'zout', 'search', 'list'].map((n) => `<span class="tb">${icon(n, 15)}</span>`).join('')}</div><div class="row g6 center" style="margin-top:6px">${['full', 'page'].map((n) => `<span class="tb">${icon(n, 15)}</span>`).join('')}</div><div class="row g6 center" style="margin-top:8px" data-note="แถบเครื่องมือเรียง 2 แถว และเลขหน้าอยู่ใต้"><span class="tb" style="width:30px">1</span> / N</div></div>
    <div class="fbnote" data-note="แถบนี้ขึ้นเฉพาะไฟล์ ข้อมูลหนังสือ">${icon('info', 15)} ไฟล์นี้มีเฉพาะปกและข้อมูลหนังสือ N หน้า ไม่ใช่เนื้อหาทั้งเล่ม<span style="flex:1"></span>${icon('x', 14)}</div>
    <div class="stage" style="min-height:520px;padding:24px 0" data-note="บนมือถือแสดงทีละหน้า ปัดเพื่อพลิก"><div class="pgw" style="width:290px;height:410px;border:2px solid #333">${bar(150, 'dk')}${X(170, 210)}${para(4, 220)}</div></div>`;
  m.search = () => mp(mHero({ badge: 'ค้นหา', title: 'ค้นหาเนื้อหา', lead: 1, extra: `<span class="inp val" style="width:326px">ประชาธิปไตย</span><span class="btn pri mfull">${icon('search', 14)} ค้นหา</span>` }), ['หน้าแรก', 'ค้นหา'],
    `<div style="display:flex;flex-direction:column;gap:8px;margin:14px 0" data-note="ตัวกรองเรียงลงมา">${sel('ทุกส่วนของเว็บไซต์', W)}${sel('ทุกหมวดหมู่', W)}${sel('ทุกปี (พ.ศ.)', W)}<span class="tiny">${icon('x', 11)} ล้างตัวกรอง</span></div><div class="tiny">พบ N รายการ สำหรับ "ประชาธิปไตย"</div>
    <div data-note="คำที่ค้นมีไฮไลต์">${[0, 1, 2, 3].map((i) => mRow({ w: 54, h: 70, title: `<div class="row g6">${i % 2 ? hl + bar(90, 'dk') : bar(80, 'dk') + hl}</div>`, ex: `<div class="row g6">${bar(80)}${hl}</div>${bars(240)}` })).join('')}</div>${mPager()}`);
  m.sitemap = () => mp(mHero({ badge: 'Sitemap', title: 'ผังเว็บไซต์', lead: 1, b1: 'ดูผังเว็บไซต์', b2: 'ค้นหา' }), ['หน้าแรก', 'ผังเว็บไซต์'],
    `<div style="display:flex;flex-direction:column;gap:10px;margin-top:16px" data-note="กลุ่มลิงก์เรียงลงมาทีละกล่อง">${[['home', 'หน้าแรก', ['หน้าแรก', 'ค้นหา']], ['info', 'เกี่ยวกับ IPPS', ['เกี่ยวกับสถาบัน', 'IPPS in last year', 'เว็บไซต์แนะนำ', 'กิจกรรม']], ['news', 'จดหมายข่าว', ['จดหมายข่าวทั้งหมด', 'จากสถาบันนโยบายศึกษา', 'ติดตามประชาธิปไตย', 'ฉบับย้อนหลัง']], ['doc', 'บทความ', ['บทความทั้งหมด', 'ปฏิรูปสังคม', 'ปฏิรูปการเมือง', 'ปุจฉา-วิสัชนา', 'บทความทั่วไป']]].map(([i, t, ls]) => `<div class="smc"><div class="row g6" style="font-weight:600;margin-bottom:6px">${icon(i, 15)} ${t}</div>${ls.map((l) => `<div class="sml">• <u>${l}</u></div>`).join('')}</div>`).join('')}<div class="tiny center">(ต่อด้วย สิ่งพิมพ์, English, สมาชิก, ติดต่อ)</div></div>`);
  m.english = () => mp(mHero({ badge: 'English', title: 'Institute of Public Policy Studies', b1: 'Browse', b2: 'ภาษาไทย' }), ['หน้าแรก', 'English'],
    `<div class="reader" style="width:auto;padding:16px;margin-top:16px" data-note="เนื้อหาภาษาอังกฤษ คอลัมน์เดียว"><h2 class="center" style="font-size:19px">About IPPS</h2>${para(4, 320)}<h3 class="center">Establishment</h3>${para(6, 320)}<div class="row g10 center">${[0, 1, 2].map(() => `<div class="ph">${X(90, 105)}${bars(70)}</div>`).join('')}</div><h3 class="center">Objectives</h3><ol class="ol">${[0, 1, 2, 3].map(() => `<li>${bars(290, 200)}</li>`).join('')}</ol><h3 class="center">Programs and Project Activities</h3>${para(6, 320)}</div>`);
  m.p404 = () => mp(mHero({ badge: '404', title: 'ไม่พบหน้าที่ต้องการ', lead: 1, b1: 'กลับหน้าแรก', b2: 'ค้นหา' }), ['หน้าแรก', 'ไม่พบหน้า'],
    `<div class="center" style="display:flex;flex-direction:column;align-items:center;gap:10px;padding:26px 0"><div style="font-size:80px;font-weight:600;color:#c4c4c4;line-height:1">404</div><div>ขออภัย สิ่งที่คุณต้องการอาจถูกย้ายหรือลบไปแล้ว</div><div data-note="ค้นหาจากหน้านี้ได้ทันที">${inp('ค้นหาบทความ สิ่งพิมพ์...', W, 'search')}</div><span class="btn pri mfull">${icon('search', 14)} ค้นหา</span><div class="row g16">${btn('กลับหน้าแรก', { sm: 1, icon: 'home' })}<span class="row g6">${icon('sitemap', 14)} ผังเว็บไซต์</span></div></div>`);
  const mForm = (inner, note) => `<div class="login" style="width:auto;margin:18px 0;padding:20px 16px;align-items:stretch"${note ? ` data-note="${note}"` : ''}>${inner}</div>`;
  const W2 = 322;
  m.login = () => mp(mHero({ badge: 'สมาชิก IPPS', title: 'เข้าสู่ระบบสมาชิก', b1: 'เข้าสู่ระบบ', b2: 'สมัครสมาชิกฟรี' }), ['หน้าแรก', 'เข้าสู่ระบบ'],
    mForm(`<h2 class="center">เข้าสู่ระบบสมาชิก</h2>${bar(260, 'lt')}${field('อีเมล', W2)}${field('รหัสผ่าน', W2, `<span class="inp" style="width:${W2}px;justify-content:flex-end">${icon('eye', 15)}</span>`)}<div class="row" style="justify-content:space-between"><span class="row g6 tiny"><span class="cbox"></span> จดจำการเข้าสู่ระบบ</span><u class="tiny">ลืมรหัสผ่าน?</u></div><span class="btn pri" style="justify-content:center">${icon('arrow', 14)} เข้าสู่ระบบ</span><div class="center tiny">ยังไม่เป็นสมาชิก? <u>สมัครสมาชิกฟรี</u></div>`, 'ฟอร์มกว้างเต็มจอ'));
  m.register = () => mp(mHero({ badge: 'สมาชิก IPPS', title: 'สมัครสมาชิก', b1: 'กรอกใบสมัคร', b2: 'เป็นสมาชิกแล้ว? เข้าสู่ระบบ' }), ['หน้าแรก', 'สมัครสมาชิก'],
    mForm(`<h2 class="center">สมัครสมาชิก</h2>${bar(260, 'lt')}${['ชื่อ *', 'นามสกุล *', 'อีเมล *'].map((l) => field(l, W2)).join('')}${field('รหัสผ่าน *', W2, `<span class="inp" style="width:${W2}px;justify-content:flex-end">${icon('eye', 15)}</span>`)}<i class="bar" style="width:${W2}px;height:5px"></i><span class="tiny">อย่างน้อย 8 ตัว มีตัวอักษรและตัวเลข</span>${field('ยืนยันรหัสผ่าน *', W2, `<span class="inp" style="width:${W2}px;justify-content:flex-end">${icon('eye', 15)}</span>`)}${field('หน่วยงาน / สถานศึกษา *', W2)}${field('อาชีพ *', W2, sel('เลือกอาชีพ', W2))}${field('เบอร์โทรศัพท์', W2)}${field('จังหวัด', W2)}<span class="row g6 tiny"><span class="cbox"></span> รับข่าวสารจากสถาบันฯ ทางอีเมล (ไม่บังคับ)</span><span class="btn pri" style="justify-content:center">${icon('user', 14)} สมัครสมาชิก</span><div class="center tiny">เป็นสมาชิกอยู่แล้ว? <u>เข้าสู่ระบบ</u></div>`, 'บนมือถือทุกช่องเรียงลงมาช่องเดียว'));
  m.forgot = () => mp(mHero({ badge: 'สมาชิก IPPS', title: 'ลืมรหัสผ่าน', lead: 1, b1: 'ตั้งรหัสผ่านใหม่', b2: 'เข้าสู่ระบบ' }), ['หน้าแรก', 'ลืมรหัสผ่าน'],
    mForm(`<h2 class="center">ลืมรหัสผ่าน</h2>${bars(280, 200)}${field('อีเมล', W2)}<span class="btn pri" style="justify-content:center">${icon('mail', 14)} ส่งลิงก์ตั้งรหัสผ่านใหม่</span><div class="center tiny"><u>กลับไปหน้าเข้าสู่ระบบ</u></div>`, 'ส่งลิงก์ตั้งรหัสใหม่ทางอีเมล'));
  m.profile = () => mp(mHero({ badge: 'สมาชิก', title: 'สวัสดี คุณ(ชื่อสมาชิก)', lead: 0 }), ['หน้าแรก', 'โปรไฟล์สมาชิก'],
    `<div class="side" style="margin-top:16px" data-note="เมนูสมาชิกอยู่ด้านบน">${[['user', 'ข้อมูลส่วนตัว', 1], ['eye', 'เปลี่ยนรหัสผ่าน'], ['clock', 'ประวัติการดาวน์โหลด'], ['back', 'ออกจากระบบ']].map(([i, t, on]) => `<div class="si${on ? ' on' : ''}" style="justify-content:flex-start;gap:8px">${icon(i, 14)} ${t}</div>`).join('')}</div>
    ${mForm(`<h2 style="font-size:18px">ข้อมูลส่วนตัว</h2>${field('ชื่อ', W2)}${field('นามสกุล', W2)}${field('อีเมล', W2, `<span class="inp" style="width:${W2}px;background:#ececec">${bar(140, 'lt')}</span>`)}<span class="tiny">หากต้องการเปลี่ยนอีเมล กรุณาติดต่อเจ้าหน้าที่</span>${field('หน่วยงาน / สถานศึกษา', W2)}${field('อาชีพ', W2, sel('เลือกอาชีพ', W2))}${field('เบอร์โทรศัพท์', W2)}${field('จังหวัด', W2)}<span class="row g6 tiny"><span class="cbox"></span> รับข่าวสารจากสถาบันฯ ทางอีเมล</span><div>${btn('บันทึกข้อมูล', { pri: 1, icon: 'check' })}</div>`)}`);
  m.contact = () => mp(mHero({ badge: 'Contact us', title: 'ติดต่อเรา', lead: 3, b1: 'ส่งข้อความถึงเรา', b2: 'ประเมินความพึงพอใจ' }), ['หน้าแรก', 'ติดต่อเรา'],
    `<div class="cinfo" style="margin-top:16px"><div class="cih">${icon('pin', 16)} สถานที่ติดต่อ</div>${[['building', 'สถาบันนโยบายศึกษา', [260, 200]], ['globe', 'Institute of Public Policy Studies', [260, 180]], ['phone', 'โทรศัพท์', [120]], ['mail', 'อีเมล', [150, 150]]].map(([i, t, b]) => `<div class="ci">${circ(i, 28)}<div><b>${t}</b>${bars(...b)}</div></div>`).join('')}</div>${X(W, 170, '', '<span class="xlabel">แผนที่ (Google Maps)</span>')}
    <div class="form" style="margin-top:18px" data-note="ฟอร์มเรียงลงมาช่องเดียว"><h2>ส่งข้อความถึงสถาบันฯ</h2>${bar(300, 'lt')}${['ชื่อ-นามสกุล *', 'อีเมล *', 'เบอร์โทรศัพท์'].map((l) => mF(l)).join('')}${mF('เรื่องที่ติดต่อ *', sel('เลือกเรื่อง', W))}${mF('ข้อความ *', '<span class="inp area"></span>')}<span class="tiny">0/2000 ตัวอักษร</span><div class="cap2"><span class="cbox"></span> ฉันไม่ใช่โปรแกรมอัตโนมัติ<span style="flex:1"></span><span class="tiny">reCAPTCHA</span></div><div>${btn('ส่งข้อความ', { pri: 1, icon: 'mail' })}</div></div>`);
  m.survey = () => mp(mHero({ badge: 'แบบประเมิน', title: 'ประเมินความพึงพอใจ', b1: 'เริ่มทำแบบประเมิน', b2: 'ติดต่อเรา' }), ['หน้าแรก', 'แบบประเมินความพึงพอใจ'],
    `<div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">${mF('ท่านคือ', sel('ประชาชนทั่วไป', W))}<div data-note="ดาวอยู่ใต้คำถามแต่ละข้อ">${['ความสะดวกในการค้นหาข้อมูล', 'ความถูกต้องและครบถ้วนของเนื้อหา', 'ความสวยงามและการจัดวางหน้าเว็บ', 'ความเร็วในการเปิดหน้าเว็บ', 'ความพึงพอใจโดยรวม'].map((t, i) => `<div class="srow" style="flex-direction:column;align-items:flex-start;gap:6px"><span>${i + 1}. ${t}</span><span class="row g6">${[0, 1, 2, 3, 4].map(() => icon('star', 24)).join('')}</span></div>`).join('')}</div>${mF('ข้อเสนอแนะเพิ่มเติม', '<span class="inp area"></span>')}<div>${btn('ส่งแบบประเมิน', { pri: 1, icon: 'check' })}</div></div>`);
  m.menu = () => `<div style="position:relative;height:760px;background:#bdbdbd">${mHead()}<div class="mhero" style="opacity:.5"><h1>(หน้าที่เปิดอยู่)</h1>${bars(300, 200)}</div>
    <div class="drawer" data-note="เมนูหลักบนมือถือ เปิดจากปุ่มสามขีด เลื่อนออกมาจากด้านข้าง"><div class="row" style="justify-content:space-between"><b>เมนูหลัก</b>${icon('x', 18)}</div><div class="row" style="margin:12px 0">${inp('ค้นหาบทความ สิ่งพิมพ์...', 250, '')}<span class="btn pri" style="padding:8px 10px">${icon('search', 15)}</span></div>
      ${[['หน้าแรก', 'home'], ['เกี่ยวกับ IPPS', 'down'], ['จดหมายข่าว', 'down'], ['บทความ', 'down'], ['สิ่งพิมพ์', 'down'], ['ติดต่อเรา', ''], ['หน้าเสริม', 'down'], ['English', 'globe']].map(([t, i]) => `<div class="dri"><span>${t}</span>${i ? icon(i, 15) : ''}</div>`).join('')}
      <div style="flex:1"></div><span class="btn pri mfull" data-note="ปุ่มเข้าสู่ระบบ / สมัครสมาชิก อยู่ท้ายเมนู">${icon('arrow', 14)} เข้าสู่ระบบ</span><span class="btn mfull">${icon('user', 14)} สมัครสมาชิก</span></div></div>`;
  return { admin, m };
};

export const css3 = `
.adm{display:grid;grid-template-columns:230px minmax(0,1fr);min-height:760px}
.asb{background:#4f4f4f;color:#fff;padding:14px 10px}
.asg{font-size:11px;color:#cfcfcf;margin:14px 6px 4px}
.asi{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:6px;font-size:13px}.asi.on{background:#2e2e2e;font-weight:600;outline:2px solid #ddd}
.asi.sub{padding-left:30px;font-size:12px}
.amain-wrap{display:flex;flex-direction:column}
.atop{display:flex;align-items:center;justify-content:space-between;padding:10px 20px;border-bottom:2px solid #333;background:#fff}
.amain{background:#f1f1f1;padding:18px 20px;flex:1}
.acard{background:#fff;border:2px solid #333;border-radius:8px;padding:12px 14px}
.acard .lbl{font-size:12px}
.st{display:flex;flex-direction:column;gap:2px}.big{font-size:26px;line-height:1.1}
.agrid5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}.agrid4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.a2{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px}.a2e{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
.aedit{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:14px}
.hbar{display:flex;align-items:center;gap:10px;margin:6px 0;font-size:12px}.hbar>span:first-child{width:110px}.hbar i{height:10px;background:#555;border-radius:2px;display:block}
.exrow{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-top:1px solid #ccc}
.atbl{width:100%;border-collapse:collapse;background:#fff;border:2px solid #333}
.atbl th{background:#e0e0e0;text-align:left;font-size:12px;padding:7px 8px;font-weight:600}
.atbl td{border-top:1px solid #ccc;padding:6px 8px;font-size:12px;vertical-align:middle}
.atbl td .bar{margin:3px 0}
.ainfo{background:#fff;border:2px dashed #333;border-radius:6px;padding:8px 12px;font-size:12px}
.drop{border:2px dashed #333;border-radius:6px;padding:16px;text-align:center;font-size:12px;color:#666;margin-top:6px}
.edtb{display:flex;gap:4px;border:2px solid #333;border-bottom:0;border-radius:6px 6px 0 0;padding:5px;background:#eee}.edtb span{border:1px solid #999;border-radius:3px;padding:0 5px;font-size:11px;background:#fff}
.edar{border:2px solid #333;border-radius:0 0 6px 6px;padding:10px 14px;overflow:hidden}
.vrow{display:flex;gap:10px;align-items:center;border:2px solid #333;border-radius:6px;padding:8px;margin-top:8px}
.mrow{display:flex;gap:12px;align-items:center;padding:10px 14px;border-top:1px solid #ccc}.mrow:first-child{border-top:0}
.aauth{min-height:760px;background:repeating-linear-gradient(135deg,#cfcfcf 0 24px,#c6c6c6 24px 26px);display:flex;align-items:center;justify-content:center;padding:30px}
/* phone */
.board.mob{padding:24px 214px 32px 24px}
.phone{width:396px;border:3px solid #333;border-radius:30px;overflow:hidden;background:#fff;position:relative}
.pstat{height:30px;display:flex;align-items:center;justify-content:space-between;padding:0 22px;font-size:11px;font-weight:600;border-bottom:2px solid #333;background:#f2f2f2}
.notch{width:110px;height:18px;background:#333;border-radius:0 0 12px 12px;position:absolute;left:50%;top:0;transform:translateX(-50%)}
.mstrip{background:#4a4a4a;color:#fff;font-size:11px;padding:4px 12px;display:flex;align-items:center;gap:6px}
.mhead{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#e2e2e2;border-bottom:3px solid #333}
.mhero{background:#d2d2d2;padding:18px 16px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;border-bottom:2px solid #333}
.mhero h1{font-size:26px;line-height:1.25}
.mfull{width:100%;justify-content:center}
.mcrumb{padding:6px 16px;font-size:12px;background:#bdbdbd;border-bottom:2px solid #333}
.mwrap{padding:0 16px 24px}
.mfoot{border-top:5px solid #333;background:#d4d4d4;padding:18px 16px 12px;display:flex;flex-direction:column;gap:6px}
.mchips{display:flex;gap:6px;overflow:hidden;white-space:nowrap}
.mrow2{display:flex;gap:12px;padding:10px 0;border-bottom:1px solid #bbb}
.fbm{background:#4a4a4a;color:#fff;padding:12px 10px;border-bottom:3px solid #333}
.drawer{position:absolute;right:0;top:0;bottom:0;width:300px;background:#fff;border-left:3px solid #333;padding:16px;display:flex;flex-direction:column;gap:2px;box-shadow:-8px 0 0 rgba(0,0,0,.15)}
.dri{display:flex;justify-content:space-between;align-items:center;padding:10px 4px;border-bottom:1px solid #ccc;font-weight:600}
`;
