// The 16 pages added on 2026-12-21 (second round). Imported by gen.mjs.
export default (h) => {
  const { X, bar, bars, para, btn, chip, inp, sel, circ, h2, icon, hero, card, listRow, pager, field } = h;
  const sideMenu = (on) => `<div class="side">${['เกี่ยวกับสถาบัน', 'IPPS in last year', 'เว็บไซต์แนะนำ', 'ภาพกิจกรรม', 'ติดต่อเรา'].map((t) => `<div class="si${t === on ? ' on' : ''}">${t}${icon('next', 13)}</div>`).join('')}</div>`;
  const tiles = () => `<div class="tiles">${[['users', 'กิจกรรม'], ['user', 'สมัครสมาชิก<br>ดาวน์โหลดเอกสาร'], ['globe', 'About IPPS<br>in English']].map(([i, t], k) => `<div class="tile${k === 2 ? ' lt' : ''}">${icon(i, 26)}<span>${t}</span></div>`).join('')}</div>`;
  const filt = (note) => `<div class="row" style="justify-content:flex-end;margin-top:22px"${note ? ` data-note="${note}"` : ''}><span class="row g8">${sel('ทุกปี (พ.ศ.)', 130)}${inp('ค้นหาในหมวดนี้', 220, 'search')}</span></div>`;
  const stars = () => `<span class="row g6">${[0, 1, 2, 3, 4].map(() => icon('star', 22)).join('')}</span>`;

  const intro = () => `
<div class="introst">
  <div class="ishape s1"></div><div class="ishape s2"></div><div class="ishape s3"></div>
  <div class="icenter" data-note="หน้าเปิดก่อนเข้าเว็บ แสดงครั้งเดียวต่อการเปิดเบราว์เซอร์">${X(120, 120)}<h1 style="font-size:44px;margin-top:14px">สถาบันนโยบายศึกษา</h1><div style="font-size:18px">Institute of Public Policy Studies</div>
    <i class="bar" style="width:70px;height:4px;margin:14px auto"></i><div class="tiny">มูลนิธิส่งเสริมนโยบายศึกษา</div>
    <div style="margin-top:22px" data-note="กดปุ่มหรือ Enter เพื่อเข้าหน้าแรก">${btn('เข้าสู่เว็บไซต์', { pri: 1, arrow: 1 })}</div>
    <div class="row g8 center" style="margin-top:18px" data-note="ภาพพื้นหลังเป็นสไลด์ เลื่อนเอง หยุดได้"><span class="dots sm" style="margin:0"><i class="on"></i><i></i></span>${circ('pause', 28)}</div>
  </div>
</div>`;

  const lastyear = () => `${hero({ badge: 'เกี่ยวกับ IPPS', title: 'IPPS in last year', lead: 1, buttons: btn('อ่านสรุปผลงาน', { pri: 1, arrow: 1 }) + btn('กิจกรรม', { icon: 'users' }), crumbs: ['หน้าแรก', 'เกี่ยวกับ IPPS', 'IPPS in last year'] })}
<div class="wrap three">${sideMenu('IPPS in last year')}
  <div><h2 style="font-size:21px;border-bottom:2px solid #333;padding-bottom:6px;margin-bottom:14px">IPPS in last year</h2>
    <div class="tl">${[0, 1, 2, 3, 4].map((k) => `<div class="tli"${k === 2 ? ' data-side="L" data-note="ไทม์ไลน์รายงานประจำปี เรียงจากปีล่าสุด"' : ''}><span class="tldot"></span><div class="tlc">${X(96, 120)}<div style="flex:1"><span class="dchip">${icon('cal', 12)} ปี ค.ศ. (พ.ศ.)</span>${bar(150, 'dk')}${bars(330, 320, 300, 200)}${btn('อ่านต่อ', { sm: 1, arrow: 1 })}</div></div></div>`).join('')}</div>
  </div>${tiles()}
</div>`;

  const links = () => `${hero({ badge: 'เกี่ยวกับ IPPS', title: 'เว็บไซต์แนะนำ', lead: 1, buttons: btn('ดูเว็บไซต์แนะนำ', { pri: 1, arrow: 1 }) + btn('ติดต่อเรา', { icon: 'phone' }), crumbs: ['หน้าแรก', 'เกี่ยวกับ IPPS', 'เว็บไซต์แนะนำ'] })}
<div class="wrap three">${sideMenu('เว็บไซต์แนะนำ')}
  <div>${h2('เว็บไซต์แนะนำ', 'LINKS', 'line')}
    <div>${['KA', 'PU', 'TH', 'PA', 'MD', 'NH', 'EC', 'SE'].map((k, n) => `<div class="lnk"${n === 4 ? ' data-side="L" data-note="ลิงก์ไปเว็บหน่วยงานอื่น เปิดในแท็บใหม่"' : ''}><span class="ini">${k}</span><div style="flex:1">${bar(260, 'dk')}${bar(110, 'lt')}</div>${icon('link', 16)}</div>`).join('')}</div>
  </div>${tiles()}
</div>`;

  const articles = () => `${hero({ badge: 'บทความ', title: 'บทความ', lead: 3, buttons: btn('อ่านบทความ', { pri: 1, arrow: 1 }) + btn('ค้นหาบทความ', { icon: 'search' }), crumbs: ['หน้าแรก', 'บทความ', 'ทั้งหมด'] })}
<div class="wrap" style="padding-bottom:36px">
  <div class="filters" data-note="กรองตามหมวด ปี และค้นหาในหมวด"><div class="row g8">${chip('ทั้งหมด', 1)}${chip('ปฏิรูปสังคม')}${chip('ปฏิรูปการเมือง')}${chip('ปุจฉา-วิสัชนา')}${chip('บทความทั่วไป')}</div><div class="row g8">${sel('ทุกปี (พ.ศ.)', 130)}${inp('ค้นหาในหมวดนี้', 190, 'search')}</div></div>
  <div class="tiny" style="margin:8px 0 4px">ทั้งหมด N เรื่อง แยกเป็น 4 หมวด</div>
  ${[['ปฏิรูปสังคม', 'SOCIAL REFORM', 'users'], ['ปฏิรูปการเมือง', 'POLITICAL REFORM', 'building'], ['ปุจฉา-วิสัชนา', 'Q&amp;A', 'info'], ['บทความทั่วไป', 'GENERAL ARTICLES', 'doc']].map(([t, en, i], k) => `
  ${h2(icon(i, 18) + ' ' + t, en, 'line')}
  <div class="row g16"${k === 0 ? ' data-note="แต่ละหมวดแสดง 3 เรื่องล่าสุด + ปุ่มดูทั้งหมด"' : ''}>${[0, 1, 2].map(() => card(357, 190, { date: 1, text: 1, by: 1 })).join('')}</div>
  <div class="center" style="margin:14px 0">${btn('ดู' + t + 'ทั้งหมด', { sm: 1, arrow: 1 })}</div>`).join('')}
</div>`;

  const radio = () => `${hero({ badge: 'สิ่งพิมพ์และสื่อ', title: 'รายการวิทยุ', lead: 2, buttons: btn('ฟังรายการวิทยุ', { pri: 1, arrow: 1 }) + btn('สิ่งพิมพ์', { icon: 'book' }), crumbs: ['หน้าแรก', 'รายการวิทยุ'] })}
<div class="wrap" style="padding-bottom:36px">
  ${filt('กรองตามปี และค้นหาในหมวด')}
  <div class="tiny" style="margin:10px 0">พบ N รายการ · หน้า 1 จาก N</div>
  <div data-note="12 รายการต่อหน้า: ชื่อตอน วันที่ ผู้ดำเนินรายการ เนื้อหาย่อ">${[0, 1, 2, 3, 4, 5].map((i) => listRow({ tw: i % 3 === 1 ? 100 : 62, th: 76, mi: 'radio' })).join('')}</div>
  ${pager('N')}
</div>`;

  const videos = () => `${hero({ badge: 'สื่อการศึกษา', title: 'วิดีโอเพื่อการศึกษา', lead: 1, buttons: btn('ชมวิดีโอ', { pri: 1, arrow: 1 }) + btn('สิ่งพิมพ์', { icon: 'book' }), crumbs: ['หน้าแรก', 'สิ่งพิมพ์', 'วิดีโอ'] })}
<div class="wrap" style="padding:28px 48px 48px">
  <div class="row g16" data-note="กดภาพเพื่อเล่นวิดีโอ YouTube ในหน้านี้">${[0, 1].map(() => `<div class="card" style="width:330px">${X(326, 180, 'flat', `<span class="playc">${icon('play', 18)}</span>`)}<div class="cb">${bars(280, 200)}<div class="row g6 tiny">${icon('play', 12)} YouTube · ${bar(90, 'lt')}</div></div></div>`).join('')}</div>
</div>`;

  const archive = () => `${hero({ badge: 'จดหมายข่าว', title: 'ฉบับย้อนหลัง', lead: 2, buttons: btn('ดูทุกฉบับ', { pri: 1, arrow: 1 }) + btn('จดหมายข่าว', { icon: 'news' }), crumbs: ['หน้าแรก', 'จดหมายข่าว', 'ฉบับย้อนหลัง'] })}
<div class="band" style="margin-top:0;border-top:0"><div class="wrap">
  ${h2('อ่านแบบ e-Book', '', 'center')}<div class="center">${bar(380, 'lt')}</div>
  <div class="shelf sm6" style="margin-top:16px" data-note="ฉบับที่มี PDF เปิดอ่านแบบพลิกหน้าได้">${Array.from({ length: 6 }, () => `<div class="bk" style="width:120px">${X(110, 150)}${bars(100)}</div>`).join('')}</div>
  <div class="shelf sm6" style="margin-top:10px">${Array.from({ length: 6 }, () => `<div class="bk" style="width:120px">${X(110, 150)}${bars(100)}</div>`).join('')}</div>
</div></div>
<div class="wrap" style="padding-bottom:36px">
  ${h2('ทุกฉบับ แยกตามปี', 'ALL ISSUES', 'line')}
  <div class="row g8 wrapr" data-note="เลือกปีเพื่อดูฉบับในปีนั้น">${chip('ทุกปี')}${chip('พ.ศ. 2563', 1)}${[2562, 2561, 2560, 2559, 2558, 2557, 2556, 2555, 2554, 2553, 2552].map((y) => chip('พ.ศ. ' + y)).join('')}${chip('…')}</div>
  <div class="tiny" style="margin:10px 0">N ฉบับ</div>
  <div class="issues">${Array.from({ length: 12 }, () => `<div class="iss"><span class="ibox">เดือน<br>ปี</span><div>${bars(120, 80)}${bar(70, 'lt')}</div></div>`).join('')}</div>
</div>`;

  const issue = () => `${hero({ badge: 'จดหมายข่าวรายเดือน ปฏิรูปการเมือง-กระจายอำนาจ', title: 'ฉบับเดือน (เดือน ปี)', lead: 1, buttons: btn('อ่านฉบับนี้', { pri: 1, arrow: 1 }) + btn('ฉบับย้อนหลัง', { icon: 'cal' }), crumbs: ['หน้าแรก', 'จดหมายข่าว', 'ฉบับย้อนหลัง', 'ฉบับเดือน…'] })}
<div class="wrap" style="padding-bottom:36px">
  <div class="isum" data-note="สรุปฉบับ: อ่านแบบ e-Book ดาวน์โหลด PDF หรือเปิดหน้าเดิมบนเว็บเก่า">${X(110, 150)}<div style="flex:1"><span class="tiny">${icon('cal', 12)} เดือน ปี</span><div style="font-size:18px;font-weight:600">จดหมายข่าว ฉบับเดือน…</div>${bars(520)}<div class="row g10" style="margin-top:10px">${btn('อ่านแบบ e-Book', { pri: 1, sm: 1, icon: 'book' })}${btn('ดาวน์โหลด PDF', { sm: 1, icon: 'download' })}<span class="tiny">${icon('link', 12)} หน้าเดิมบนเว็บไซต์เก่า</span></div></div></div>
  ${[['news', 'จากสถาบันนโยบายศึกษา', 1], ['globe', 'ติดตามประชาธิปไตย', 1], ['users', 'ปฏิรูปสังคม', 2], ['star', 'แนะนำสื่อความรู้', 1]].map(([i, t, n], k) => `${h2(icon(i, 18) + ' ' + t, 'ดูหมวด', 'line')}<div${k === 0 ? ' data-note="เรื่องในฉบับนี้ แยกตามหมวด"' : ''}>${Array.from({ length: n }, () => listRow()).join('')}</div>`).join('')}
  <div class="box center" style="margin:20px auto 0;width:420px" data-note="ไปฉบับก่อนหน้า"><span class="tiny">${icon('prev', 12)} ฉบับก่อนหน้า</span>${bars(240)}</div>
</div>`;

  const bookPage = () => `${hero({ badge: 'สิ่งพิมพ์ของสถาบัน', title: 'สิ่งพิมพ์', lead: 0, buttons: btn('อ่านเรื่องนี้', { pri: 1, arrow: 1 }) + btn('สิ่งพิมพ์ทั้งหมด', { icon: 'grid' }), crumbs: ['หน้าแรก', 'สิ่งพิมพ์', 'สิ่งพิมพ์ของสถาบัน', 'ชื่อหนังสือ'] })}
<div class="wrap">
  <div class="reader">
    <div class="row g8 center">${chip('สิ่งพิมพ์ของสถาบัน')}</div>
    <h1 class="center" style="font-size:28px;margin:12px 0" data-note="ถ้ามีแค่ปกและข้อมูล ชื่อเรื่องมีป้าย ข้อมูลหนังสือ">ชื่อหนังสือ</h1>
    <div class="row g16 center tiny">${icon('user', 13)} ผู้เขียน ${icon('clock', 13)} อ่านประมาณ N นาที</div>
    <div class="row g8 center" style="margin:14px 0">แชร์ <span class="circ" style="width:30px;height:30px">f</span><span class="circ" style="width:30px;height:30px;font-size:9px">LINE</span><span class="circ" style="width:30px;height:30px">X</span>${circ('link', 30)}${circ('print', 30)}</div>
    <div class="row g16" style="align-items:flex-start">${X(170, 235)}<div style="flex:1">${bars(520, 500, 300)}<table class="meta">${['ผู้เขียน', 'ปีที่พิมพ์', 'จำนวนหน้า', 'ISBN', 'คำสำคัญ', 'หมวดใน e-Library'].map((t) => `<tr><td>${t}</td><td>${bar(180)}</td></tr>`).join('')}</table></div></div>
    <div class="att" data-note="ไฟล์เฉพาะสมาชิก: ถ้ายังไม่เข้าสู่ระบบ จะพาไปหน้าเข้าสู่ระบบก่อน"><div class="row g6" style="font-weight:600">${icon('doc', 15)} เอกสารแนบ</div><div class="row g10" style="margin-top:8px"><span class="pdf">PDF</span><div style="flex:1">${bar(200, 'dk')}${bar(260, 'lt')}</div>${btn('อ่าน e-Book', { sm: 1, icon: 'book' })}${btn('ดาวน์โหลด', { sm: 1, pri: 1, icon: 'download' })}</div></div>
    <div class="center tiny" style="margin:12px 0">ต้นฉบับบนเว็บไซต์เดิม ${bar(160, 'lt')}</div>
    <div class="two" style="gap:16px"><div class="box"><span class="tiny">${icon('prev', 12)} เรื่องก่อนหน้า</span>${bars(240)}</div><div class="box" style="text-align:right"><span class="tiny">เรื่องถัดไป ${icon('next', 12)}</span>${bars(240)}</div></div>
  </div>
  <div class="reader" style="margin-top:16px;padding:16px 30px"><h3 class="center" style="margin-top:0">ล่าสุดในสิ่งพิมพ์ของสถาบัน</h3><div class="two" style="gap:10px 24px">${Array.from({ length: 6 }, () => `<div class="lat">${X(40, 54)}<div>${bars(250)}${bar(90, 'lt')}</div></div>`).join('')}</div></div>
  <div class="two" style="width:860px;margin:16px auto 0;gap:16px"><div class="box center"><h3 style="margin-top:0">หมวดสิ่งพิมพ์</h3><div class="row g6 center wrapr">${chip('สิ่งพิมพ์ของสถาบัน')}${chip('สื่อการศึกษา')}${chip('แนะนำสื่อความรู้')}</div></div><div class="box center" style="background:#5a5a5a;color:#fff" data-note="ชวนสมัครสมาชิกเพื่อดาวน์โหลดไฟล์"><h3 style="margin-top:0">สมัครสมาชิกฟรี</h3>${bars(300, 240)}${btn('สมัครสมาชิก', { sm: 1, icon: 'user' })}</div></div>
</div>
<div class="band" style="margin-top:30px"><div class="wrap">${h2('เรื่องที่เกี่ยวข้อง', '', 'center')}<div class="row g16">${[0, 1, 2, 3].map(() => card(266, 300, { date: 1, text: 1, by: 1 })).join('')}</div></div></div>`;

  const english = () => `${hero({ badge: 'English', title: 'Institute of Public Policy Studies', lead: 2, buttons: btn('Browse', { pri: 1, arrow: 1 }) + btn('ภาษาไทย', { icon: 'globe' }), crumbs: ['หน้าแรก', 'English'], note: 'ปุ่ม ภาษาไทย กลับไปหน้าภาษาไทย' })}
<div class="wrap" style="padding-bottom:36px">
  <div class="reader" data-note="เนื้อหาเกี่ยวกับสถาบันเป็นภาษาอังกฤษ">
    <h2 class="center" style="font-size:22px">About IPPS</h2><div class="center" style="font-weight:600;margin:6px 0">Institute of Public Policy Studies (IPPS)</div>${para(4, 700)}
    <h3 class="center">Establishment</h3>${para(7, 700)}
    <div class="row g16 center" style="margin:14px 0">${[0, 1, 2].map(() => `<div class="ph">${X(100, 115)}${bars(80)}</div>`).join('')}</div>
    <div class="row g16 center">${[0, 1].map(() => `<div class="ph">${X(100, 115)}${bars(80)}</div>`).join('')}</div>
    ${para(3, 700)}<h3 class="center">Objectives</h3>${para(2, 700)}<ol class="ol">${[0, 1, 2, 3].map(() => `<li>${bars(640, 420)}</li>`).join('')}</ol>
    <h3 class="center">Programs and Project Activities</h3>${para(7, 700)}${para(5, 700)}
  </div>
</div>`;

  const SMG = [['home', 'หน้าแรก', ['หน้าแรก', 'ค้นหา']], ['info', 'เกี่ยวกับ IPPS', ['เกี่ยวกับสถาบัน', 'IPPS in last year', 'เว็บไซต์แนะนำ', 'กิจกรรม']], ['news', 'จดหมายข่าว', ['จดหมายข่าวทั้งหมด', 'จากสถาบันนโยบายศึกษา', 'ติดตามประชาธิปไตย', 'ฉบับย้อนหลัง']], ['doc', 'บทความ', ['บทความทั้งหมด', 'ปฏิรูปสังคม', 'ปฏิรูปการเมือง', 'ปุจฉา-วิสัชนา', 'บทความทั่วไป']],
    ['book', 'สิ่งพิมพ์', ['สิ่งพิมพ์ทั้งหมด', 'สิ่งพิมพ์ของสถาบัน', 'สื่อการศึกษา', 'แนะนำสื่อความรู้', 'วิดีโอ', 'รายการวิทยุ']], ['globe', 'English', ['About IPPS', 'Publications', 'Educational Media', 'Democracy Monitoring', 'Radio Programme']], ['user', 'สมาชิก', ['เข้าสู่ระบบ', 'สมัครสมาชิก', 'ลืมรหัสผ่าน', 'โปรไฟล์สมาชิก']], ['phone', 'ติดต่อ', ['ติดต่อเรา', 'แบบประเมินความพึงพอใจ']]];
  const sitemapPage = () => `${hero({ badge: 'Sitemap', title: 'ผังเว็บไซต์', lead: 1, buttons: btn('ดูผังเว็บไซต์', { pri: 1, arrow: 1 }) + btn('ค้นหา', { icon: 'search' }), crumbs: ['หน้าแรก', 'ผังเว็บไซต์'] })}
<div class="wrap" style="padding:28px 48px 40px"><div class="smg" data-note="ทุกหน้าของเว็บในที่เดียว แยก 8 กลุ่มตามเมนู">${SMG.map(([i, t, ls]) => `<div class="smc"><div class="row g6" style="font-weight:600;margin-bottom:8px">${icon(i, 16)} ${t}</div>${ls.map((l) => `<div class="sml">• <u>${l}</u></div>`).join('')}</div>`).join('')}</div></div>`;

  const p404 = () => `${hero({ badge: '404', title: 'ไม่พบหน้าที่ต้องการ', lead: 1, buttons: btn('กลับหน้าแรก', { pri: 1, icon: 'home' }) + btn('ค้นหา', { icon: 'search' }), crumbs: ['หน้าแรก', 'ไม่พบหน้า'] })}
<div class="wrap center" style="padding:36px 0 56px;display:flex;flex-direction:column;align-items:center;gap:10px">
  <div style="font-size:96px;font-weight:600;color:#c4c4c4;line-height:1">404</div><div>ขออภัย สิ่งที่คุณต้องการอาจถูกย้ายหรือลบไปแล้ว ลองค้นหาเนื้อหาที่ต้องการ</div>
  <div class="row g8" data-note="ค้นหาจากหน้านี้ได้ทันที">${inp('ค้นหาบทความ สิ่งพิมพ์...', 380, 'search')}${btn('ค้นหา', { pri: 1, icon: 'search' })}</div>
  <div class="row g16" data-note="ทางออก: กลับหน้าแรก หรือดูผังเว็บไซต์">${btn('กลับหน้าแรก', { sm: 1, icon: 'home' })}<span class="row g6">${icon('sitemap', 15)} ผังเว็บไซต์</span></div>
</div>`;

  const formCard = (w, inner) => `<div class="wrap" style="padding:36px 0 48px"><div class="login" style="width:${w}px">${inner}</div></div>`;
  const pw = (label, w) => field(label, w, `<span class="inp" style="width:${w}px;justify-content:flex-end">${icon('eye', 16)}</span>`);
  const register = () => `${hero({ badge: 'สมาชิก IPPS', title: 'สมัครสมาชิก', lead: 2, buttons: btn('กรอกใบสมัคร', { pri: 1, arrow: 1 }) + btn('เป็นสมาชิกแล้ว? เข้าสู่ระบบ', { icon: 'arrow' }), crumbs: ['หน้าแรก', 'สมัครสมาชิก'] })}
${formCard(640, `<h2 class="center">สมัครสมาชิก</h2><div class="center">${bar(380, 'lt')}</div>
  <div class="row g16">${field('ชื่อ *', 270)}${field('นามสกุล *', 270)}</div>
  <div>${field('อีเมล *', 556)}<span class="tiny">ใช้อีเมลนี้เข้าสู่ระบบ และรับลิงก์ยืนยันตัวตน</span></div>
  <div class="row g16" style="align-items:flex-start" data-note="ตรวจความแข็งแรงของรหัสผ่าน และให้พิมพ์ซ้ำ"><div>${pw('รหัสผ่าน *', 270)}<i class="bar" style="width:270px;height:5px;margin-top:6px"></i><span class="tiny">อย่างน้อย 8 ตัว มีตัวอักษรและตัวเลข</span></div>${pw('ยืนยันรหัสผ่าน *', 270)}</div>
  <div class="row g16">${field('หน่วยงาน / สถานศึกษา *', 270)}${field('อาชีพ *', 270, sel('เลือกอาชีพ', 270))}</div>
  <div class="row g16">${field('เบอร์โทรศัพท์', 270)}${field('จังหวัด', 270)}</div>
  <div class="row g6" style="width:556px;margin:6px 0"><span class="cbox"></span> รับข่าวสารจากสถาบันฯ ทางอีเมล (ไม่บังคับ)</div>
  <span class="btn pri" style="width:556px;justify-content:center" data-note="สมัครแล้วระบบส่งอีเมลยืนยัน ลิงก์ใช้ได้ 24 ชม.">${icon('user', 15)} สมัครสมาชิก</span>
  <div class="center tiny" style="margin-top:10px">เป็นสมาชิกอยู่แล้ว? <u>เข้าสู่ระบบ</u></div>`)}`;

  const forgot = () => `${hero({ badge: 'สมาชิก IPPS', title: 'ลืมรหัสผ่าน', lead: 1, buttons: btn('ตั้งรหัสผ่านใหม่', { pri: 1, arrow: 1 }) + btn('เข้าสู่ระบบ', { icon: 'arrow' }), crumbs: ['หน้าแรก', 'ลืมรหัสผ่าน'] })}
${formCard(460, `<h2 class="center">ลืมรหัสผ่าน</h2><div class="center">${bars(300, 200)}</div>${field('อีเมล', 380)}
  <span class="btn pri" style="width:380px;justify-content:center;margin-top:8px" data-note="ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมล">${icon('mail', 15)} ส่งลิงก์ตั้งรหัสผ่านใหม่</span>
  <div class="center tiny" style="margin-top:12px"><u>กลับไปหน้าเข้าสู่ระบบ</u></div>`)}`;

  const profile = () => `${hero({ badge: 'สมาชิก', title: 'สวัสดี คุณ(ชื่อสมาชิก)', lead: 0, buttons: '', crumbs: ['หน้าแรก', 'โปรไฟล์สมาชิก'] })}
<div class="wrap" style="display:grid;grid-template-columns:240px 1fr;gap:28px;padding:32px 48px 44px;align-items:start">
  <div class="side" data-note="เมนูของสมาชิก">${[['user', 'ข้อมูลส่วนตัว', 1], ['eye', 'เปลี่ยนรหัสผ่าน'], ['clock', 'ประวัติการดาวน์โหลด'], ['back', 'ออกจากระบบ']].map(([i, t, on]) => `<div class="si${on ? ' on' : ''}" style="justify-content:flex-start;gap:8px">${icon(i, 15)} ${t}</div>`).join('')}</div>
  <div class="box" style="padding:22px 30px;display:flex;flex-direction:column;gap:10px"><h2 style="font-size:20px">ข้อมูลส่วนตัว</h2>
    <div class="row g16">${field('ชื่อ', 380)}${field('นามสกุล', 380)}</div>
    <div data-note="อีเมลแก้เองไม่ได้ ต้องติดต่อเจ้าหน้าที่">${field('อีเมล', 776, `<span class="inp" style="width:776px;background:#ececec">${bar(160, 'lt')}</span>`)}<span class="tiny">หากต้องการเปลี่ยนอีเมล กรุณาติดต่อเจ้าหน้าที่</span></div>
    <div class="row g16">${field('หน่วยงาน / สถานศึกษา', 380)}${field('อาชีพ', 380, sel('เลือกอาชีพ', 380))}</div>
    <div class="row g16">${field('เบอร์โทรศัพท์', 380)}${field('จังหวัด', 380)}</div>
    <div class="row g6"><span class="cbox"></span> รับข่าวสารจากสถาบันฯ ทางอีเมล</div><span class="tiny">สมัครสมาชิกเมื่อ (วันที่)</span>
    <div>${btn('บันทึกข้อมูล', { pri: 1, icon: 'check' })}</div>
  </div>
</div>`;

  const survey = () => `${hero({ badge: 'แบบประเมิน', title: 'ประเมินความพึงพอใจ', lead: 1, buttons: btn('เริ่มทำแบบประเมิน', { pri: 1, arrow: 1 }) + btn('ติดต่อเรา', { icon: 'phone' }), crumbs: ['หน้าแรก', 'แบบประเมินความพึงพอใจ'] })}
<div class="wrap" style="padding:30px 0 44px"><div style="width:860px;margin:0 auto;display:flex;flex-direction:column;gap:12px">
  ${field('ท่านคือ', 860, sel('ประชาชนทั่วไป', 860))}
  <div data-note="ให้คะแนน 1–5 ดาว ทั้ง 5 ข้อ">${['ความสะดวกในการค้นหาข้อมูล', 'ความถูกต้องและครบถ้วนของเนื้อหา', 'ความสวยงามและการจัดวางหน้าเว็บ', 'ความเร็วในการเปิดหน้าเว็บ', 'ความพึงพอใจโดยรวม'].map((t, i) => `<div class="srow"><span>${i + 1}. ${t}</span>${stars()}</div>`).join('')}</div>
  ${field('ข้อเสนอแนะเพิ่มเติม', 860, '<span class="inp area"></span>')}
  <div data-note="ส่งแล้วไปอยู่ในกล่องข้อความของหลังบ้าน">${btn('ส่งแบบประเมิน', { pri: 1, icon: 'check' })}</div>
</div></div>`;

  return { intro, lastyear, links, articles, radio, videos, archive, issue, bookPage, english, sitemapPage, p404, register, forgot, profile, survey };
};

export const css2 = `
.introst{position:relative;height:640px;background:#c9c9c9;display:flex;align-items:center;justify-content:center;overflow:hidden}
.ishape{position:absolute;border:2px solid #999;background:#d8d8d8}
.ishape.s1{left:-60px;top:40px;width:300px;height:420px;transform:rotate(18deg)}.ishape.s2{right:-80px;top:-60px;width:320px;height:300px;transform:rotate(-22deg)}.ishape.s3{left:300px;bottom:-140px;width:600px;height:200px;transform:rotate(-6deg)}
.icenter{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center}
.tl{border-left:3px solid #333;margin-left:8px;padding-left:22px}
.tli{position:relative;margin-bottom:16px}.tldot{position:absolute;left:-33px;top:14px;width:18px;height:18px;border-radius:50%;background:#fff;border:3px solid #333}
.tlc{display:flex;gap:16px;border:2px solid #333;border-radius:6px;padding:12px}
.lnk{display:flex;align-items:center;gap:12px;border:2px solid #333;border-radius:6px;padding:10px 12px;margin-bottom:10px}
.ini{width:38px;height:38px;border-radius:6px;background:#d6d6d6;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:13px;flex:none}
.shelf.sm6{justify-content:space-around;padding:16px 10px 10px}
.isum{display:flex;gap:20px;align-items:center;border:2px solid #333;border-radius:8px;padding:16px;background:#f2f2f2;margin-top:24px}
.meta{border-collapse:collapse;margin-top:8px;font-size:13px}.meta td{padding:3px 14px 3px 0;border-bottom:1px solid #ddd}
.att{border:2px solid #333;border-radius:8px;padding:12px 16px;margin-top:18px;background:#f4f4f4}
.pdf{width:38px;height:44px;background:#4a4a4a;color:#fff;font-size:11px;font-weight:600;display:flex;align-items:center;justify-content:center;border-radius:3px;flex:none}
.smg{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}.smc{border:2px solid #333;border-radius:6px;padding:12px 14px}.sml{font-size:13px;margin:3px 0}
.srow{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #bbb}
.kcode{display:block;font-size:10px;color:#555;margin-top:2px}
.kid{flex-direction:column}
`;
