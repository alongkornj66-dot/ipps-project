// Low-fi wireframes (picture-1 style) + sitemap (picture-2 style) for IPPS → draft.html
// Notes are marked with data-note and placed by place.mjs (measured in Chrome), then the result goes to Figma.
import fs from 'node:fs';
import pages2, { css2 } from './pages2.mjs';
import pages3, { css3 } from './pages3.mjs';
const font = (w) => fs.readFileSync(new URL(`./font/Mali-${w}.ttf`, import.meta.url)).toString('base64');

// ---------- icons ----------
const P = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  prev: '<path d="M15 6l-6 6 6 6"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 7l9 6 9-6"/>',
  phone: '<path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1z"/><path d="M12 6v14"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  zin: '<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5M8 11h6M11 8v6"/>',
  zout: '<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5M8 11h6"/>',
  grid: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  page: '<rect x="6" y="3" width="12" height="18" rx="1"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><path d="M7 14h10v7H7z"/>',
  pause: '<path d="M9 5v14M15 5v14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  building: '<path d="M4 21V5l8-3 8 3v16M9 21v-5h6v5M8 8h2M14 8h2M8 12h2M14 12h2"/>',
  sitemap: '<rect x="9" y="3" width="6" height="5"/><rect x="3" y="16" width="6" height="5"/><rect x="15" y="16" width="6" height="5"/><path d="M12 8v4M6 16v-4h12v4"/>',
  reload: '<path d="M20 12a8 8 0 1 1-3-6.3M20 4v5h-5"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.5M4 12h.5M4 18h.5"/>',
  contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>',
  survey: '<rect x="5" y="4" width="14" height="17" rx="1"/><path d="M9 4V2h6v2M9 12l2 2 4-4"/>',
  news: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M7 8h10M7 12h10M7 16h6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><circle cx="17" cy="8" r="2.5"/><path d="M17 14c3 0 5 2 5 5"/>',
  radio: '<rect x="3" y="8" width="18" height="12" rx="1"/><circle cx="8" cy="14" r="2.5"/><path d="M14 12h4M14 16h4M7 8l10-5"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
};
const icon = (n, s = 16, extra = '') => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${n === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${extra}>${P[n]}</svg>`;

// ---------- low-fi parts ----------
const X = (w, h, cls = '', inner = '') => `<div class="x ${cls}" style="width:${w}px;height:${h}px"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><line x1="0" y1="0" x2="${w}" y2="${h}" stroke="#555" stroke-width="1.5"/><line x1="${w}" y1="0" x2="0" y2="${h}" stroke="#555" stroke-width="1.5"/></svg>${inner}</div>`;
const bar = (w, cls = '') => `<i class="bar ${cls}" style="width:${w}px"></i>`;
const bars = (...ws) => `<div class="bars">${ws.map((w) => bar(w)).join('')}</div>`;
const para = (n, w = 640) => bars(...Array.from({ length: n }, (_, i) => (i === n - 1 ? Math.round(w * 0.55) : w - ((i * 37) % 60))));
const btn = (t, o = {}) => `<span class="btn${o.pri ? ' pri' : ''}${o.sm ? ' sm' : ''}"${o.note ? ` data-note="${o.note}"` : ''}>${o.icon ? icon(o.icon, 15) : ''}${t}${o.arrow ? icon('arrow', 15) : ''}</span>`;
const chip = (t, on, note) => `<span class="chip${on ? ' on' : ''}"${note ? ` data-note="${note}"` : ''}>${t}</span>`;
const inp = (t, w, ic, cls = '') => `<span class="inp ${cls}" style="width:${w}px">${ic ? icon(ic, 15) : ''}<span>${t}</span></span>`;
const sel = (t, w) => `<span class="inp" style="width:${w}px;justify-content:space-between"><span>${t}</span>${icon('down', 14)}</span>`;
const circ = (n, s = 34, cls = '') => `<span class="circ ${cls}" style="width:${s}px;height:${s}px">${icon(n, Math.round(s * 0.5))}</span>`;
const h2 = (t, right = '', cls = '') => `<div class="h2row ${cls}"><h2>${t}</h2>${right ? `<span class="tiny">${right}</span>` : ''}</div>`;

// ---------- page frame ----------
const NAV = [['about', 'เกี่ยวกับ IPPS'], ['news', 'จดหมายข่าว'], ['art', 'บทความ'], ['pub', 'สิ่งพิมพ์'], ['contact', 'ติดต่อเรา']];
const header = (active) => `
<div class="util">${circ('contrast', 26)}<span class="uchip">ก ก ก</span><span class="uchip">Aa  −  +</span><span class="uchip">f</span><span class="uchip">LINE</span>${circ('link', 26)}<span class="uchip">TH / EN</span>${circ('search', 26)}</div>
<div class="banner">
  <div class="quick"><span>${icon('star', 13)} IPPS in 2018</span><span>${icon('mail', 13)} Contact us</span><span>${icon('sitemap', 13)} Site map</span></div>
  <div class="brand">${X(70, 62)}<div><div class="bname">สถาบันนโยบายศึกษา</div><div class="bsub">INSTITUTE OF PUBLIC POLICY STUDIES</div></div></div>
  <div style="width:150px"></div>
</div>
<div class="nav">${icon('home', 18)}${NAV.map(([k, t]) => `<span class="ni${k === active ? ' on' : ''}">${t}${k === 'contact' ? '' : icon('down', 13)}</span>`).join('')}<span style="flex:1"></span>${btn('เข้าสู่ระบบ', { icon: 'user', sm: true })}</div>`;

const hero = ({ badge, title, lead = 2, buttons, crumbs, extra = '', note }) => `
<div class="hero"${note ? ` data-note="${note}"` : ''}>
  <div class="hl">${chip(badge)}<h1>${title}</h1>${lead ? para(lead, 420) : ''}${extra}<div class="row g10">${buttons}</div></div>
  <div class="hr">${X(250, 165, 'tilt1')}${X(210, 140, 'tilt2')}</div>
  <span class="fab">${icon('survey', 20)}</span>
</div>
<div class="crumbs">${crumbs.join(' <span class="sep">/</span> ')}</div>`;

const footer = () => `
<div class="footer">
  <div class="fcols">
    <div class="fcol">
      <div class="row g10">${X(44, 44, 'round')}<div><b>สถาบันนโยบายศึกษา</b>${bars(230)}</div></div>
      <div class="frow">${icon('pin', 15)}${bars(250, 200)}</div>
      <div class="frow">${icon('phone', 15)}${bars(160)}</div>
      <div class="frow">${icon('mail', 15)}${bars(150, 150)}</div>
    </div>
    ${X(300, 170, '', '<span class="xlabel">แผนที่ (Google Maps)</span>')}
    <div class="fcol right"><div class="row g10">${circ('globe', 34)}<span class="circ" style="width:34px;height:34px;font-size:11px">LINE</span></div><div class="row g6">${icon('sitemap', 18)} ผังเว็บไซต์</div></div>
  </div>
  <div class="flinks">วิดีโอ  ·  รายการวิทยุ  ·  กิจกรรม  ·  English  ·  แบบประเมินความพึงพอใจ</div>
  <div class="copy">© 2569 สงวนลิขสิทธิ์โดย สถาบันนโยบายศึกษา มูลนิธิส่งเสริมนโยบายศึกษา</div>
</div>`;

const board = (code, name, url, page, { site = true, active } = {}) => `
<section class="board ${+code.slice(1) <= 13 ? 'g1' : 'g2'}" id="${code}">
  <div class="cap"><span class="code">${code}</span> ${name}<span class="url2">${url}</span></div>
  <div class="win">
    <div class="tbar">IPPS · ${name}<span class="close">${icon('x', 18)}</span></div>
    <div class="addr"><span class="nb">${icon('back', 16)}${icon('arrow', 16)}</span><span class="nb">${icon('reload', 16)}</span><span class="url">https://www.fpps.or.th${url}</span></div>
    <div class="page">${site ? header(active) : ''}${page}${site ? footer() : ''}</div>
  </div>
</section>`;

// ---------- pages ----------
const card = (w, imgH, o = {}) => `<div class="card" style="width:${w}px">${X(w - 4, imgH, 'flat')}<div class="cb">${o.date ? `<span class="dchip">${icon('cal', 12)} วันที่</span>` : ''}${o.cat ? bar(70, 'lt') : ''}${bars(w - 50, w - 90)}${o.text ? bars(w - 40, w - 60, w - 110) : ''}${o.by ? `<div class="row g6 tiny">${icon('user', 12)}${bar(80, 'lt')}</div>` : ''}</div></div>`;
const listRow = (o = {}) => `<div class="lrow">${X(o.tw || 78, o.th || 100)}<div class="lb">${o.title || bar(330, 'dk')}<div class="row g10 tiny">${icon('cal', 12)}${bar(90, 'lt')}${icon(o.mi || 'news', 12)}${bar(120, 'lt')}</div>${o.ex || bars(760, 520)}</div></div>`;
const book = (cap = true, tag = false) => `<div class="bk">${X(150, 205)}${tag ? `<span class="ltag">${icon('info', 12)} ข้อมูลหนังสือ</span>` : ''}${cap ? bars(140, 90) : ''}</div>`;
const shelf = (n = 4, tagAt = -1, note) => `<div class="shelf"${note ? ` data-note="${note}"` : ''}>${Array.from({ length: n }, (_, i) => book(true, i === tagAt)).join('')}</div>`;
const pager = (last) => `<div class="pager">${circ('prev', 30)}<span class="pg on">1</span><span class="pg">2</span><span class="pg">…</span><span class="pg">${last}</span>${circ('next', 30)}</div>`;

const home = () => `
<div class="slider" data-note="สไลด์ภาพหลัก 5 ภาพ เลื่อนเองทุก 6 วินาที หยุดได้">
  <div class="hl">${chip('Institute of Public Policy Studies (IPPS)')}<h1 style="font-size:36px">สถาบันนโยบายศึกษา</h1>${para(4, 440)}<div class="row g10">${btn('เกี่ยวกับ IPPS', { pri: 1, arrow: 1 })}${btn('สมัครสมาชิก', { icon: 'user' })}</div></div>
  <div class="hr">${X(270, 175, 'tilt1')}${X(230, 150, 'tilt2')}</div>
  <div class="sctl">${circ('prev', 28)}${circ('pause', 28)}${circ('next', 28)}</div>
  <div class="dots"><i class="on"></i><i></i><i></i><i></i><i></i></div>
  <span class="fab">${icon('survey', 20)}</span>
</div>
<div class="wrap">
  <div class="promo" data-note="ทางลัด: สมัครสมาชิก และอ่าน e-Book">
    <div class="pc">${circ('user', 46)}<div><span class="tiny">สมาชิก</span><b>สมัครสมาชิกฟรี</b>${bar(260, 'lt')}</div></div>
    <div class="pc dk">${circ('book', 46)}<div><span class="tiny">e-Library</span><b>อ่านสิ่งพิมพ์แบบ e-Book</b>${bar(260, 'lt')}</div>${icon('arrow', 18)}</div>
  </div>
  ${h2('บริการข้อมูลของสถาบัน', '', 'center')}
  <div class="svc" data-note="บริการข้อมูล เลื่อนซ้าย-ขวาได้">${circ('prev', 30)}${[['news', 'จดหมายข่าว'], ['doc', 'บทความ'], ['book', 'สิ่งพิมพ์'], ['page', 'สื่อการศึกษา'], ['star', 'แนะนำสื่อความรู้']].map(([i, t]) => `<div class="sv"><span class="svi">${icon(i, 34)}</span>${t}</div>`).join('')}${circ('next', 30)}</div>
  <div class="center tiny" style="margin-top:18px">ดูทั้งหมด ${icon('arrow', 12)}</div>
</div>
<div class="band">
  <div class="wrap">${h2('หมวดเนื้อหา', '', 'center')}
  <div class="cats" data-note="6 หมวดหลัก พร้อมจำนวนเรื่องในแต่ละหมวด">
  ${[['news', 'จดหมายข่าว', ['จากสถาบันนโยบายศึกษา', 'ติดตามประชาธิปไตย', 'ฉบับย้อนหลัง']], ['doc', 'บทความ', ['ปฏิรูปสังคม', 'ปฏิรูปการเมือง', 'ปุจฉา-วิสัชนา', 'บทความทั่วไป']], ['book', 'สิ่งพิมพ์', ['สิ่งพิมพ์ของสถาบัน', 'สื่อการศึกษา', 'แนะนำสื่อความรู้']],
     ['users', 'กิจกรรมและสื่อ', ['กิจกรรม', 'รายการวิทยุ', 'วิดีโอ']], ['info', 'เกี่ยวกับ IPPS', ['เกี่ยวกับสถาบัน', 'IPPS in last year', 'เว็บไซต์แนะนำ']], ['globe', 'English', ['Publications', 'Educational Media', 'Democracy Monitoring', 'Radio Programme']]]
    .map(([i, t, rows]) => `<div class="cat"><div class="cath">${icon(i, 16)} ${t}<span style="flex:1"></span>${icon('arrow', 15)}</div>${rows.map((r) => `<div class="catr">${icon('list', 13)} ${r}<span style="flex:1"></span><span class="cnt"></span></div>`).join('')}</div>`).join('')}
  </div></div>
</div>
<div class="band dk2"><div class="wrap"><div class="feat">
  <div><h3 class="center">เรื่องเด่น</h3>${X(470, 220)}${bars(420, 220)}<div class="dots sm"><i class="on"></i><i></i><i></i><i></i></div><div class="center tiny">อ่านทั้งหมด ${icon('arrow', 12)}</div></div>
  <div data-note="เรื่องล่าสุด 5 เรื่อง เรื่องใหม่มีป้าย NEW"><h3 class="center">เรื่องล่าสุด</h3>${[1, 1, 1, 0, 0].map((n) => `<div class="lat">${icon('doc', 18)}<div style="flex:1">${bars(330)}${bar(160, 'lt')}</div>${n ? '<span class="new">NEW</span>' : ''}</div>`).join('')}<div class="tiny" style="text-align:right">ดูทั้งหมด ${icon('arrow', 12)}</div></div>
</div></div></div>
<div class="wrap two">
  <div>${h2('ปฏิทินการเผยแพร่', '', 'center')}
    <div class="calw" data-note="ปฏิทิน: วันที่มีเรื่องเผยแพร่ กดดูได้ + วิดีโอแนะนำ 2 เรื่อง"><div class="calh">${icon('prev', 14)} ธันวาคม 2569 ${icon('next', 14)}</div>
    <div class="calg">${['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map((d) => `<b>${d}</b>`).join('')}${Array.from({ length: 35 }, (_, i) => { const d = i - 1; return `<span${d === 21 ? ' class="today"' : ''}>${d >= 1 && d <= 31 ? d : ''}</span>`; }).join('')}</div></div>
    <div class="row g16" style="margin-top:16px">${[0, 1].map(() => `<div class="vid">${X(250, 140, '', `<span class="playc">${icon('play', 18)}</span>`)}${bars(200)}</div>`).join('')}</div>
  </div>
  <div>${h2('กิจกรรมล่าสุด', '', 'center')}
    ${[0, 1, 2, 3, 4].map(() => `<div class="act"><span class="dbox">วัน<br>เดือน ปี</span><div>${bars(380, 300)}${bar(340, 'lt')}</div></div>`).join('')}
    <div style="text-align:right">${btn('ดูทั้งหมด', { sm: 1 })}</div>
  </div>
</div>
<div class="band"><div class="wrap">
  ${h2('เนื้อหาล่าสุด', 'LATEST')}
  <div class="row g8 wrapr" data-note="แท็บเลือกประเภท และหมวดย่อย">${chip('บทความ', 1)}${chip('จดหมายข่าว')}${chip('สิ่งพิมพ์')}${chip('กิจกรรม')}${chip('รายการวิทยุ')}</div>
  <div class="row g8 wrapr" style="margin-top:8px">${chip('ทั้งหมด', 1)}${chip('ปฏิรูปสังคม')}${chip('ปฏิรูปการเมือง')}${chip('ปุจฉา-วิสัชนา')}${chip('บทความทั่วไป')}</div>
  <div class="row g16" style="margin-top:16px">${[0, 1, 2, 3, 4].map(() => card(204, 170, { date: 1, cat: 1, text: 1, by: 1 })).join('')}</div>
  <div class="row" style="justify-content:space-between;margin-top:14px">${btn('ดูบทความทั้งหมด', { sm: 1 })}<span class="row g6">${circ('prev', 30)}${circ('next', 30)}</span></div>
</div></div>
<div class="wrap" style="padding-bottom:36px">
  ${h2('สิ่งพิมพ์', '', 'center')}<div class="center">${bar(420)}</div>
  <div class="row g8 center" style="margin:14px 0">${chip('สิ่งพิมพ์ของสถาบัน', 1)}${chip('สื่อการศึกษา')}${chip('แนะนำสื่อความรู้')}${chip('จดหมายข่าว e-Book')}</div>
  ${shelf(4, -1, 'ชั้นหนังสือ: กดปกเพื่อเปิดหน้าหนังสือ / e-Book')}
</div>`;

const about = () => `${hero({ badge: 'เกี่ยวกับ IPPS', title: 'สถาบันนโยบายศึกษา', buttons: btn('อ่านเกี่ยวกับสถาบัน', { pri: 1, arrow: 1 }) + btn('สมัครสมาชิก', { icon: 'user' }), crumbs: ['หน้าแรก', 'เกี่ยวกับ IPPS'] })}
<div class="wrap three">
  <div class="side" data-note="เมนูย่อยของหมวด เกี่ยวกับ IPPS">${[['เกี่ยวกับสถาบัน', 1], ['IPPS in last year'], ['เว็บไซต์แนะนำ'], ['ภาพกิจกรรม'], ['ติดต่อเรา']].map(([t, on]) => `<div class="si${on ? ' on' : ''}">${t}${icon('next', 13)}</div>`).join('')}</div>
  <div class="art">
    <h2 class="center">สถาบันนโยบายศึกษา<br>(Institute of Public Policy Studies)</h2>${para(5, 560)}
    <h3 class="center">กำเนิด</h3>${para(7, 560)}
    <div class="row g16 center wrapr" style="margin:16px 0">${[0, 1, 2].map((i) => `<div class="ph"${i ? '' : ' data-note="รูปผู้ก่อตั้งและผู้บริหาร พร้อมชื่อใต้รูป"'}>${X(110, 130)}${bars(90)}</div>`).join('')}</div>
    <div class="row g16 center">${[0, 1].map(() => `<div class="ph">${X(110, 130)}${bars(90)}</div>`).join('')}</div>
    ${para(4, 560)}<h3 class="center">วัตถุประสงค์</h3>${para(3, 560)}
    <ol class="ol">${[0, 1, 2, 3].map(() => `<li>${bars(520, 420)}</li>`).join('')}</ol>
    <h3 class="center">กิจกรรม</h3>${para(3, 560)}
    <ol class="ol">${[0, 1, 2, 3, 4].map(() => `<li>${bars(520, 500, 380)}</li>`).join('')}</ol>${para(5, 560)}
  </div>
  <div class="tiles" data-note="ทางลัด 3 ปุ่ม">${[['users', 'กิจกรรม'], ['user', 'สมัครสมาชิก<br>ดาวน์โหลดเอกสาร'], ['globe', 'About IPPS<br>in English']].map(([i, t], k) => `<div class="tile${k === 2 ? ' lt' : ''}">${icon(i, 26)}<span>${t}</span></div>`).join('')}</div>
</div>`;

const newsletter = () => `${hero({ badge: 'จดหมายข่าวรายเดือน', title: 'จดหมายข่าว', lead: 4, buttons: btn('อ่านจดหมายข่าว', { pri: 1, arrow: 1 }) + btn('ฉบับย้อนหลัง', { icon: 'cal' }), crumbs: ['หน้าแรก', 'จดหมายข่าว', 'ทั้งหมด'] })}
<div class="wrap">
  <div class="filters" data-note="กรองตามหมวด ปี พ.ศ. และค้นหาในหมวด"><div class="row g8">${chip('ทั้งหมด', 1)}${chip('จากสถาบันนโยบายศึกษา')}${chip('ติดตามประชาธิปไตย')}${chip('ฉบับย้อนหลัง →')}</div><div class="row g8">${sel('ทุกปี (พ.ศ.)', 130)}${inp('ค้นหาในหมวดนี้', 190, 'search')}</div></div>
  <div class="tiny" style="margin:8px 0 4px">ทั้งหมด N เรื่อง แยกเป็น 2 หมวด</div>
  ${h2(icon('news', 18) + ' จากสถาบันนโยบายศึกษา', 'FROM IPPS', 'line')}
  ${[0, 1, 2, 3].map(() => listRow()).join('')}
  <div class="center" style="margin:14px 0">${btn('ดูจากสถาบันนโยบายศึกษาทั้งหมด', { sm: 1, arrow: 1 })}</div>
  ${h2(icon('globe', 18) + ' ติดตามประชาธิปไตย', 'DEMOCRACY MONITORING', 'line')}
  ${[0, 1, 2].map(() => listRow({ mi: 'globe' })).join('')}
  <div class="center" style="margin:14px 0">${btn('ดูติดตามประชาธิปไตยทั้งหมด', { sm: 1, arrow: 1 })}</div>
  ${h2(icon('cal', 18) + ' ฉบับย้อนหลัง', 'BACK ISSUES', 'line')}
  <div class="issues" data-note="ฉบับย้อนหลัง: กดเพื่อเปิดจดหมายข่าวรายฉบับ">${Array.from({ length: 8 }, () => `<div class="iss"><span class="ibox">เดือน<br>ปี</span><div>${bars(120, 80)}${bar(70, 'lt')}</div></div>`).join('')}</div>
  <div class="center" style="margin:16px 0 36px">${btn('ดูฉบับย้อนหลังทั้งหมด', { sm: 1, arrow: 1 })}</div>
</div>`;

const article = () => `${hero({ badge: 'บทความทั่วไป', title: 'บทความ', lead: 0, buttons: btn('อ่านเรื่องนี้', { pri: 1, arrow: 1 }) + btn('บทความทั้งหมด', { icon: 'grid' }), crumbs: ['หน้าแรก', 'บทความ', 'บทความทั่วไป', 'ชื่อเรื่อง'] })}
<div class="wrap">
  <div class="reader">
    <div class="row g8 center">${chip('บทความทั่วไป')}${chip('ปฏิรูปสังคม')}</div>
    <h1 class="center" style="font-size:28px;margin:12px 0">ชื่อบทความ</h1>
    <div class="row g16 center tiny">${icon('cal', 13)} วันที่เผยแพร่ ${icon('user', 13)} ผู้เขียน ${icon('clock', 13)} อ่านประมาณ N นาที</div>
    <div class="row g8 center" style="margin:14px 0" data-note="แชร์: Facebook, LINE, X, คัดลอกลิงก์, พิมพ์">แชร์ <span class="circ" style="width:30px;height:30px">f</span><span class="circ" style="width:30px;height:30px;font-size:9px">LINE</span><span class="circ" style="width:30px;height:30px">X</span>${circ('link', 30)}${circ('print', 30)}</div>
    ${[6, 4, 7, 5, 6, 4].map((n) => `<div class="p">${para(n, 740)}</div>`).join('')}
    <div class="tiny" style="border-top:2px solid #333;padding-top:8px;margin-top:16px">เชิงอรรถ / ที่มา ${bar(420, 'lt')}</div>
    <div class="center" style="margin-top:20px" data-note="เรื่องก่อนหน้า / ถัดไป ในหมวดเดียวกัน"><span class="tiny">${icon('prev', 12)} เรื่องก่อนหน้า</span>${bars(260)}</div>
  </div>
  <div class="two" style="padding:24px 0 36px">
    <div class="box"><h3>หน้าจดหมายข่าว</h3>${X(500, 260)}</div>
    <div class="box" data-note="ล่าสุดในหมวดเดียวกัน"><h3>ล่าสุดในบทความทั่วไป</h3>${[0, 1, 2].map(() => `<div class="lat">${X(64, 50)}<div>${bars(330)}${bar(120, 'lt')}</div></div>`).join('')}</div>
  </div>
</div>`;

const publications = () => `${hero({ badge: 'สิ่งพิมพ์', title: 'สิ่งพิมพ์', lead: 3, buttons: btn('ดูสิ่งพิมพ์', { pri: 1, arrow: 1 }) + btn('วิดีโอ', { icon: 'play' }), crumbs: ['หน้าแรก', 'สิ่งพิมพ์', 'ทั้งหมด'] })}
<div class="wrap" style="padding-bottom:36px">
  <div class="row g8 wrapr" style="margin-top:22px" data-note="แท็บหมวด + ลิงก์ไปหน้าวิดีโอ / รายการวิทยุ">${chip('ทั้งหมด', 1)}${chip('สิ่งพิมพ์ของสถาบัน')}${chip('สื่อการศึกษา')}${chip('แนะนำสื่อความรู้')}${chip('วิดีโอ →')}${chip('รายการวิทยุ →')}</div>
  <div class="row g8" style="margin-top:10px">${sel('ทุกปี (พ.ศ.)', 130)}${inp('ค้นหาในหมวดนี้', 220, 'search')}</div>
  <div class="tiny" style="margin:10px 0">ทั้งหมด N เรื่อง แยกเป็น 3 หมวด</div>
  ${h2(icon('book', 18) + ' สิ่งพิมพ์ของสถาบัน', 'IPPS PUBLICATIONS', 'line')}${shelf(4, 3, 'ป้าย ข้อมูลหนังสือ = มีแค่ปกและข้อมูล ไม่ใช่ทั้งเล่ม')}
  <div class="center" style="margin:14px 0">${btn('ดูสิ่งพิมพ์ของสถาบันทั้งหมด', { sm: 1, arrow: 1 })}</div>
  ${h2(icon('grid', 18) + ' สื่อการศึกษา', 'EDUCATIONAL MEDIA', 'line')}${shelf(4)}
  <div class="center" style="margin:14px 0">${btn('ดูสื่อการศึกษาทั้งหมด', { sm: 1, arrow: 1 })}</div>
  ${h2(icon('star', 18) + ' แนะนำสื่อความรู้', 'RECOMMENDED MEDIA', 'line')}${shelf(4, 0, 'กดปกเพื่อเปิดหน้าหนังสือ แล้วอ่านแบบ e-Book')}
  <div class="center" style="margin:14px 0">${btn('ดูแนะนำสื่อความรู้ทั้งหมด', { sm: 1, arrow: 1 })}</div>
</div>`;

const flipbook = () => `
<div class="fbbar"><span class="row g10">${X(30, 30, 'round')}<b>ชื่อหนังสือ (e-Book)</b></span>
  <span class="row g6" data-note="หน้าแรก ดาวน์โหลด ย้อน/ถัดไป ซูม ค้นหา ภาพย่อ เต็มจอ หน้าเดี่ยว/คู่">${['home', 'download', 'prev', 'next', 'zin', 'zout', 'search', 'grid', 'full', 'page'].map((n) => `<span class="tb">${icon(n, 16)}</span>`).join('')}</span>
  <span class="row g6"><span class="tb" style="width:36px">1</span> / N</span></div>
<div class="fbnote" data-note="แถบนี้ขึ้นเฉพาะไฟล์ ข้อมูลหนังสือ (2–3 หน้า)">${icon('info', 16)} ไฟล์นี้มีเฉพาะปกและข้อมูลหนังสือ N หน้า ไม่ใช่เนื้อหาทั้งเล่ม<span style="flex:1"></span>${icon('x', 15)}</div>
<div class="stage" data-note="พลิกหน้าด้วยการลาก คลิกขอบหน้า หรือปุ่มลูกศร">
  <span class="side-arrow">${icon('prev', 22)}</span>
  <div class="spread"><div class="pgw">${para(3, 220)}<div style="height:40px"></div>${para(9, 240)}</div><div class="pgw">${bar(140, 'dk')}${X(240, 150)}${para(8, 240)}</div></div>
  <span class="side-arrow">${icon('next', 22)}</span>
</div>`;

const activities = () => `${hero({ badge: 'เกี่ยวกับ IPPS', title: 'กิจกรรม', buttons: btn('ดูกิจกรรม', { pri: 1, arrow: 1 }) + btn('เกี่ยวกับ IPPS', { icon: 'info' }), crumbs: ['หน้าแรก', 'กิจกรรม'] })}
<div class="wrap" style="padding-bottom:36px">
  <div class="row" style="justify-content:flex-end;margin-top:22px" data-note="กรองตามปี และค้นหาในหมวด"><span class="row g8">${sel('ทุกปี (พ.ศ.)', 130)}${inp('ค้นหาในหมวดนี้', 220, 'search')}</span></div>
  <div class="tiny" style="margin:10px 0">พบ N รายการ · หน้า 1 จาก N</div>
  <div class="row g16" data-note="12 เรื่องต่อหน้า เรื่องล่าสุด 2 เรื่องแรกเป็นภาพใหญ่">${card(544, 250, { date: 1, text: 1 })}${card(544, 250, { date: 1, text: 1 })}</div>
  <div class="row g16" style="margin-top:16px">${[0, 1, 2, 3].map(() => card(266, 170, { date: 1, text: 1 })).join('')}</div>
  <div class="row g16" style="margin-top:16px">${[0, 1, 2].map(() => card(357, 200, { date: 1, text: 1 })).join('')}</div>
  <div class="row g16" style="margin-top:16px">${[0, 1, 2].map(() => card(357, 200, { date: 1, text: 1 })).join('')}</div>
  ${pager('N')}
</div>`;

const hl = '<span class="hlw">ประชาธิปไตย</span>';
const search = () => `${hero({ badge: 'ค้นหา', title: 'ค้นหาเนื้อหา', buttons: '', crumbs: ['หน้าแรก', 'ค้นหา'], note: 'พิมพ์คำค้น แล้วกดค้นหา (หรือ Enter)', extra: `<div class="row g8" style="margin:12px 0 4px">${inp('ประชาธิปไตย', 400, '', 'val')}${btn('ค้นหา', { pri: 1, icon: 'search' })}</div>` })}
<div class="wrap" style="padding-bottom:36px">
  <div class="filters" style="margin-top:22px" data-note="กรองตามส่วนของเว็บ หมวด และปี"><div class="row g8">${sel('ทุกส่วนของเว็บไซต์', 190)}${sel('ทุกหมวดหมู่', 190)}${sel('ทุกปี (พ.ศ.)', 130)}</div><span class="tiny">${icon('x', 12)} ล้างตัวกรอง</span></div>
  <div class="tiny" style="margin:10px 0">พบ N รายการ สำหรับ "ประชาธิปไตย"</div>
  <div data-note="คำที่ค้นมีไฮไลต์ ทั้งในชื่อเรื่องและเนื้อหา">${[0, 1, 2, 3, 4, 5].map((i) => listRow({ tw: 62, th: 80, title: `<div class="row g6">${i % 2 ? hl + bar(200, 'dk') : bar(140, 'dk') + hl + bar(90, 'dk')}</div>`, ex: `<div class="row g6">${bar(240)}${hl}${bar(300)}</div>${bars(520)}` })).join('')}</div>
  ${pager('N')}
</div>`;

const field = (label, w, inner) => `<div class="fld" style="width:${w}px"><span class="lbl">${label}</span>${inner || inp('', w)}</div>`;
const contact = () => `${hero({ badge: 'Contact us', title: 'ติดต่อเรา', lead: 2, buttons: btn('ส่งข้อความถึงเรา', { pri: 1, icon: 'mail' }) + btn('ประเมินความพึงพอใจ', { icon: 'survey' }), crumbs: ['หน้าแรก', 'ติดต่อเรา'] })}
<div class="wrap two" style="padding:28px 48px 40px;align-items:start">
  <div>
    <div class="cinfo"><div class="cih">${icon('pin', 18)} สถานที่ติดต่อ</div>
      ${[['building', 'สถาบันนโยบายศึกษา มูลนิธิส่งเสริมนโยบายศึกษา', [380, 300]], ['globe', 'Institute of Public Policy Studies, Foundation for the Promotion of Public Policy Studies', [380, 260]], ['phone', 'โทรศัพท์', [130]], ['mail', 'อีเมล', [160, 160]]].map(([i, t, b]) => `<div class="ci">${circ(i, 30)}<div><b>${t}</b>${bars(...b)}</div></div>`).join('')}
    </div>
    ${X(520, 230, '', '<span class="xlabel">แผนที่ (Google Maps)</span>')}
  </div>
  <div class="form" data-note="ช่องที่มี * ต้องกรอก ตรวจรูปแบบอีเมลก่อนส่ง">
    <h2>ส่งข้อความถึงสถาบันฯ</h2>${bar(380, 'lt')}
    <div class="row g16 wrapr">${field('ชื่อ-นามสกุล *', 262)}${field('อีเมล *', 262)}${field('เบอร์โทรศัพท์', 262)}${field('เรื่องที่ติดต่อ *', 262, sel('เลือกเรื่อง', 262))}</div>
    ${field('ข้อความ *', 540, '<span class="inp area"></span>')}
    <span class="tiny">0/2000 ตัวอักษร</span>
    <div class="cap2" data-note="reCAPTCHA กันข้อความสแปม"><span class="cbox"></span> ฉันไม่ใช่โปรแกรมอัตโนมัติ<span style="flex:1"></span><span class="tiny">reCAPTCHA</span></div>
    ${btn('ส่งข้อความ', { pri: 1, icon: 'mail' })}
  </div>
</div>`;

const login = () => `${hero({ badge: 'สมาชิก IPPS', title: 'เข้าสู่ระบบสมาชิก', buttons: btn('เข้าสู่ระบบ', { pri: 1, arrow: 1 }) + btn('สมัครสมาชิกฟรี', { icon: 'user' }), crumbs: ['หน้าแรก', 'เข้าสู่ระบบ'] })}
<div class="wrap" style="padding:36px 0 48px">
  <div class="login" data-note="สมาชิกเข้าสู่ระบบเพื่อดาวน์โหลดไฟล์เฉพาะสมาชิก">
    <h2 class="center">เข้าสู่ระบบสมาชิก</h2><div class="center">${bar(300, 'lt')}</div>
    ${field('อีเมล', 380)}
    ${field('รหัสผ่าน', 380, `<span class="inp" style="width:380px;justify-content:flex-end">${icon('eye', 16)}</span>`)}
    <div class="row" style="justify-content:space-between;width:380px;margin:4px 0 14px"><span class="row g6"><span class="cbox"></span> จดจำการเข้าสู่ระบบ</span><u data-note="ลืมรหัสผ่าน: ส่งลิงก์ตั้งรหัสใหม่ทางอีเมล">ลืมรหัสผ่าน?</u></div>
    <span class="btn pri" style="width:380px;justify-content:center">${icon('arrow', 15)} เข้าสู่ระบบ</span>
    <div class="center tiny" style="margin-top:14px">ยังไม่เป็นสมาชิก? <u>สมัครสมาชิกฟรี</u></div>
  </div>
</div>`;

// ---------- sitemap ----------
const COLS = [
  ['info', 'เกี่ยวกับ IPPS', '#d9b8f2', ['เกี่ยวกับสถาบัน', 'IPPS in last year', 'เว็บไซต์แนะนำ', 'กิจกรรม']],
  ['news', 'จดหมายข่าว', '#f2b9a8', ['จากสถาบันนโยบายศึกษา', 'ติดตามประชาธิปไตย', 'ฉบับย้อนหลัง', '*จดหมายข่าวรายฉบับ']],
  ['doc', 'บทความ', '#fcd98a', ['ปฏิรูปสังคม', 'ปฏิรูปการเมือง', 'ปุจฉา-วิสัชนา', 'บทความทั่วไป', '*หน้าอ่านเรื่อง']],
  ['book', 'สิ่งพิมพ์', '#cbc8b2', ['สิ่งพิมพ์ของสถาบัน', 'สื่อการศึกษา', 'แนะนำสื่อความรู้', 'วิดีโอ', 'รายการวิทยุ', '*หน้าหนังสือ', '*อ่าน e-Book แบบพลิกหน้า']],
  ['phone', 'ติดต่อเรา', '#f6c3da', ['ติดต่อเรา (ส่งข้อความ)', 'แบบประเมินความพึงพอใจ']],
  ['user', 'สมาชิก', '#c9e8ab', ['เข้าสู่ระบบ', 'สมัครสมาชิก', 'ลืมรหัสผ่าน', 'ข้อมูลสมาชิก (โปรไฟล์)']],
  ['globe', 'อื่น ๆ', '#bcd5f7', ['English', 'ค้นหา', 'ผังเว็บไซต์', 'หน้าไม่พบ (404)']],
  ['gear', 'ระบบหลังบ้าน', '#dedede', ['เข้าสู่ระบบหลังบ้าน', 'ภาพรวมและรายงาน', 'จัดการเนื้อหา ไฟล์ วิดีโอ', 'สมาชิกและกล่องข้อความ', 'ตั้งค่าระบบ']],
];
const KC = {"เกี่ยวกับสถาบัน": "W03", "IPPS in last year": "W05", "เว็บไซต์แนะนำ": "W06", "กิจกรรม": "W04", "จากสถาบันนโยบายศึกษา": "W07", "ติดตามประชาธิปไตย": "W07", "ฉบับย้อนหลัง": "W12", "*จดหมายข่าวรายฉบับ": "W13", "ปฏิรูปสังคม": "W08", "ปฏิรูปการเมือง": "W08", "ปุจฉา-วิสัชนา": "W08", "บทความทั่วไป": "W08", "*หน้าอ่านเรื่อง": "W14", "สิ่งพิมพ์ของสถาบัน": "W09", "สื่อการศึกษา": "W09", "แนะนำสื่อความรู้": "W09", "วิดีโอ": "W11", "รายการวิทยุ": "W10", "*หน้าหนังสือ": "W15", "*อ่าน e-Book แบบพลิกหน้า": "W16", "ติดต่อเรา (ส่งข้อความ)": "W25", "แบบประเมินความพึงพอใจ": "W26", "เข้าสู่ระบบ": "W21", "สมัครสมาชิก": "W22", "ลืมรหัสผ่าน": "W23", "ข้อมูลสมาชิก (โปรไฟล์)": "W24", "English": "W19", "ค้นหา": "W17", "ผังเว็บไซต์": "W18", "หน้าไม่พบ (404)": "W20", "เข้าสู่ระบบหลังบ้าน": "A01–A02", "ภาพรวมและรายงาน": "A03–A04", "จัดการเนื้อหา ไฟล์ วิดีโอ": "A05–A10", "สมาชิกและกล่องข้อความ": "A11–A12", "ตั้งค่าระบบ": "A13–A16"};
const CW = 180, GAP = 20, NCOL = COLS.length, TW = NCOL * CW + (NCOL - 1) * GAP;
const sitemap = () => `
<section class="board sm g1" id="SITEMAP">
  <div class="cap"><span class="code">SITEMAP</span> ผังเว็บไซต์ สถาบันนโยบายศึกษา (IPPS)<span class="url2">โครงสร้างเมนูและหน้าทั้งหมดของเว็บไซต์</span></div>
  <div class="smap" style="width:${TW + 80}px">
    <div class="smtop" style="width:${TW}px">
      <div class="intro">หน้าเปิด (Intro) <span class="kcode" style="display:inline;margin-left:6px">W01</span></div><div class="iarrow">${icon('arrow', 20)}</div>
      <div class="root">หน้าแรก <span class="kcode" style="display:inline;font-size:12px;margin-left:6px">W02</span><span class="sic">${icon('home', 26)}</span></div>
    </div>
    <div class="vline" style="left:${40 + TW / 2 - 1}px;top:130px;height:30px"></div>
    <div class="hline" style="left:${40 + CW / 2}px;top:160px;width:${TW - CW}px"></div>
    <div class="cols" style="width:${TW}px">
      ${COLS.map(([ic, t, col, kids], i) => `<div class="col" style="width:${CW}px">
        <div class="vstub"></div>
        <div class="l1${i === NCOL - 1 ? ' adm' : ''}">${t}<span class="sic">${icon(ic, 22)}</span></div>
        <div class="kids">${kids.map((k, j) => `<div class="krow${j === kids.length - 1 ? ' last' : ''}"><i class="seg"></i><i class="stub"></i><div class="kid${k[0] === '*' ? ' detail' : ''}" style="background:${col}">${k.replace(/^\*/, '')}<span class="kcode">${KC[k] || ''}</span></div></div>`).join('')}</div>
      </div>`).join('')}
    </div>
    <div class="legend"><span><i style="background:#9fe3f5"></i>หน้าแรก</span><span><i style="background:#8fe6cf"></i>เมนูหลัก</span><span><i style="background:#fcd98a"></i>หน้าในเมนู</span><span><i class="dash"></i>หน้ารายละเอียด (เปิดจากรายการ ไม่อยู่ในเมนู)</span><span><i style="background:#dedede"></i>ระบบหลังบ้าน /admin (เฉพาะเจ้าหน้าที่)</span><span>W01–W26 / A01–A16 = รหัสหน้าจอในเอกสาร DOC-04</span></div>
  </div>
</section>`;

// ---------- css ----------
const css = `
@font-face{font-family:'Mali';src:url(data:font/ttf;base64,${font('Regular')}) format('truetype');font-weight:400}
@font-face{font-family:'Mali';src:url(data:font/ttf;base64,${font('SemiBold')}) format('truetype');font-weight:600}
*{box-sizing:border-box;margin:0;padding:0}
body{background:#e4e4e4;font-family:'Mali',sans-serif;color:#2e2e2e;font-size:14px;line-height:1.45;padding:40px;display:flex;flex-direction:column;gap:60px;align-items:flex-start}
b,h1,h2,h3{font-weight:600}
.ic{flex:none;display:inline-block;vertical-align:middle}
.row{display:flex;align-items:center}.g6{gap:6px}.g8{gap:8px}.g10{gap:10px}.g16{gap:16px}.wrapr{flex-wrap:wrap}
.center{text-align:center;justify-content:center}.center>.bars{align-items:center}
.board{background:#fff;position:relative;padding:24px 214px 32px 214px;border-radius:4px}
.cap{font-size:22px;font-weight:600;margin-bottom:14px;display:flex;align-items:baseline;gap:12px}
.code{background:#2f4b6e;color:#fff;font-size:14px;padding:2px 10px;border-radius:3px}
.url2{font-size:14px;font-weight:400;color:#777}
.win{width:1200px;border:3px solid #333;border-radius:6px;overflow:hidden;background:#fff}
.tbar{height:34px;background:#dcdcdc;border-bottom:2px solid #333;display:flex;align-items:center;justify-content:center;font-weight:600;position:relative}
.close{position:absolute;right:10px;top:6px}
.addr{display:flex;gap:8px;padding:8px;border-bottom:3px solid #333;background:#f1f1f1}
.nb{border:2px solid #333;border-radius:6px;height:34px;padding:0 10px;display:flex;align-items:center;gap:8px;background:linear-gradient(#fff,#e4e4e4)}
.url{flex:1;border:2px solid #333;border-radius:6px;height:34px;display:flex;align-items:center;padding:0 12px;background:#fff}
.x{position:relative;border:2px solid #444;background:#fff;flex:none;overflow:hidden}
.x>svg{position:absolute;left:0;top:0}
.x.flat{border-width:0 0 2px 0}.x.round{border-radius:50%}
.xlabel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;padding:2px 8px;border:2px solid #444;border-radius:4px;font-size:13px;white-space:nowrap}
.bars{display:flex;flex-direction:column;gap:7px;margin:7px 0}
.bar{display:block;height:9px;background:#8d8d8d;border-radius:2px;max-width:100%}
.bar.lt{background:#c4c4c4;height:7px}.bar.dk{background:#555;height:12px}
.btn{display:inline-flex;align-items:center;gap:7px;border:2px solid #333;border-radius:8px;padding:7px 18px;background:linear-gradient(#fff,#e2e2e2);font-size:14px;white-space:nowrap}
.btn.sm{padding:4px 14px;font-size:13px}.btn.pri{background:#4a4a4a;color:#fff}
.chip{display:inline-flex;align-items:center;gap:6px;border:2px solid #333;border-radius:999px;padding:2px 12px;font-size:13px;background:#fff;white-space:nowrap}
.chip.on{background:#4a4a4a;color:#fff}
.inp{display:inline-flex;align-items:center;gap:8px;border:2px solid #333;border-radius:8px;height:36px;padding:0 12px;color:#888;background:#fff;font-size:13px}
.inp.val{color:#2e2e2e}.inp.area{height:110px;width:100%}
.circ{display:inline-flex;align-items:center;justify-content:center;border:2px solid #333;border-radius:50%;background:#fff;flex:none;font-weight:600;font-size:12px}
.tiny{font-size:12px;color:#666}
.util{display:flex;justify-content:flex-end;align-items:center;gap:8px;padding:6px 20px;border-bottom:2px solid #333}
.uchip{border:2px solid #333;border-radius:999px;padding:0 10px;height:26px;display:inline-flex;align-items:center;font-size:12px;white-space:pre}
.banner{display:flex;align-items:center;justify-content:space-between;padding:14px 28px;background:#efefef;border-bottom:2px solid #333;height:112px}
.quick{display:flex;flex-direction:column;gap:4px;font-size:12px;width:150px}.quick span{display:flex;gap:6px;align-items:center}
.brand{display:flex;align-items:center;gap:14px}.bname{font-size:26px;font-weight:600;line-height:1.2}.bsub{font-size:13px;letter-spacing:1px}
.nav{display:flex;align-items:center;gap:22px;padding:0 28px;height:50px;background:#e2e2e2;border-bottom:3px solid #333;font-size:14px}
.ni{display:flex;align-items:center;gap:4px;height:50px;border-bottom:3px solid transparent}.ni.on{border-bottom-color:#333;font-weight:600}
.hero,.slider{position:relative;display:flex;justify-content:space-between;align-items:center;padding:30px 48px;background:#d2d2d2;border-bottom:2px solid #333}
.slider{min-height:380px;background:#c9c9c9}
.hl{display:flex;flex-direction:column;gap:6px;align-items:flex-start;max-width:520px}
.hl h1{font-size:32px;line-height:1.25;margin:4px 0}
.hr{position:relative;width:420px;height:230px}
.tilt1{position:absolute;right:0;top:0}.tilt2{position:absolute;left:30px;bottom:0}
.fab{position:absolute;right:14px;bottom:-24px;width:46px;height:46px;border-radius:50%;background:#4a4a4a;color:#fff;display:flex;align-items:center;justify-content:center;border:2px solid #333}
.sctl{position:absolute;right:48px;top:16px;display:flex;gap:6px}
.dots{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:6px}
.dots i{width:9px;height:9px;border-radius:50%;background:#fff;border:2px solid #333}.dots i.on{width:26px;border-radius:6px;background:#4a4a4a}
.dots.sm{position:static;transform:none;justify-content:center;margin:8px 0}
.crumbs{padding:7px 48px;font-size:13px;background:#bdbdbd;border-bottom:2px solid #333}.sep{color:#666;margin:0 4px}
.wrap{padding:0 48px}
.h2row{display:flex;align-items:baseline;justify-content:space-between;margin:28px 0 14px}
.h2row h2{font-size:21px;display:flex;align-items:center;gap:8px}.h2row.center{justify-content:center}
.h2row.line{border-bottom:2px solid #333;padding-bottom:6px;margin-top:24px}
h3{font-size:17px;margin:18px 0 10px}
.promo{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:22px}
.pc{display:flex;align-items:center;gap:14px;border:2px solid #333;border-radius:8px;padding:14px 18px;background:#f4f4f4}.pc.dk{background:#5a5a5a;color:#fff}.pc.dk .circ{color:#333}
.pc b{display:block;font-size:17px}.pc .tiny{color:inherit}
.svc{display:flex;align-items:center;justify-content:center;gap:34px}
.sv{display:flex;flex-direction:column;align-items:center;gap:8px;font-size:13px;width:110px}.svi{width:76px;height:76px;border:2px solid #333;border-radius:12px;display:flex;align-items:center;justify-content:center}
.band+.band{margin-top:0}.band{background:#f0f0f0;border-top:2px solid #333;border-bottom:2px solid #333;padding-bottom:30px;margin-top:30px}.band.dk2{background:#cfcfcf;padding-top:30px}
.cats{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.cat{border:2px solid #333;border-radius:6px;background:#fff;overflow:hidden}
.cath{display:flex;align-items:center;gap:6px;background:#555;color:#fff;padding:7px 12px;font-weight:600}
.catr{display:flex;align-items:center;gap:8px;padding:6px 12px;border-top:1px solid #bbb;font-size:13px}.cnt{width:30px;height:16px;border-radius:8px;background:#c4c4c4}
.feat{display:grid;grid-template-columns:1fr 1fr;gap:32px;background:#fff;border:2px solid #333;border-radius:8px;padding:20px 28px}
.lat{display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid #bbb}
.new{border:2px solid #333;border-radius:4px;font-size:11px;padding:0 6px;font-weight:600}
.two{display:grid;grid-template-columns:1fr 1fr;gap:32px}
.three{display:grid;grid-template-columns:200px 1fr 200px;gap:28px;padding-top:28px;padding-bottom:40px;align-items:start}
.calw{border:2px solid #333;border-radius:8px;overflow:hidden}
.calh{display:flex;align-items:center;justify-content:center;gap:40px;padding:8px;border-bottom:2px solid #333;font-weight:600}
.calg{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:13px}
.calg b{background:#555;color:#fff;padding:4px 0}.calg span{padding:6px 0;border-top:1px solid #ddd}
.calg span.today{background:#4a4a4a;color:#fff;border-radius:50%;width:30px;height:30px;padding:0;margin:3px auto;display:flex;align-items:center;justify-content:center}
.vid{display:flex;flex-direction:column}.playc{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:42px;height:42px;border-radius:50%;background:#fff;border:2px solid #333;display:flex;align-items:center;justify-content:center}
.act{display:flex;gap:14px;align-items:center;padding:8px 0;border-bottom:1px solid #bbb}
.dbox{width:66px;height:62px;background:#4a4a4a;color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:4px;flex:none}
.card{border:2px solid #333;border-radius:6px;background:#fff;overflow:hidden;flex:none}.cb{padding:10px 12px}
.dchip{display:inline-flex;align-items:center;gap:4px;font-size:11px;border:2px solid #333;border-radius:4px;padding:0 6px;margin-bottom:4px}
.shelf{display:flex;justify-content:space-around;align-items:flex-end;padding:22px 20px 14px;background:repeating-linear-gradient(90deg,#e9e9e9 0 14px,#dedede 14px 16px);border:2px solid #333;border-radius:6px;border-bottom-width:8px}
.bk{display:flex;flex-direction:column;align-items:center;position:relative;width:160px}
.ltag{display:inline-flex;align-items:center;gap:4px;font-size:12px;border:2px solid #333;border-radius:999px;padding:0 8px;background:#fff;margin-top:6px;font-weight:600}
.side{border:2px solid #333;border-radius:6px;overflow:hidden}
.si{display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border-top:1px solid #bbb;font-size:13px}.si:first-child{border-top:0}.si.on{background:#4a4a4a;color:#fff;font-weight:600}
.art{border:2px solid #333;border-radius:6px;padding:24px 30px;border-top-width:5px}.art h2{font-size:20px}
.ph{display:flex;flex-direction:column;align-items:center}
.ol{padding-left:22px}.ol li{margin:4px 0}
.tiles{display:flex;flex-direction:column;gap:14px}
.tile{height:120px;border:2px solid #333;border-radius:6px;background:#5a5a5a;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;font-size:13px}.tile.lt{background:#cfcfcf;color:#2e2e2e}
.filters{display:flex;justify-content:space-between;align-items:center;margin-top:22px;flex-wrap:wrap;gap:10px}
.lrow{display:flex;gap:18px;padding:12px 0;border-bottom:1px solid #bbb}.lb{flex:1}.lb .row{margin:6px 0}
.issues{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.iss{display:flex;gap:10px;align-items:center;border:2px solid #333;border-radius:6px;padding:8px;background:#f4f4f4}
.ibox{width:62px;height:58px;background:#4a4a4a;color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center;text-align:center;flex:none;border-radius:3px}
.reader{width:860px;margin:28px auto 0;border:2px solid #333;border-radius:8px;padding:26px 50px;border-top-width:5px}
.reader .row.tiny{gap:8px}.p{margin:10px 0}
.box{border:2px solid #333;border-radius:8px;padding:12px 18px}.box h3{margin-top:0}
.pager{display:flex;justify-content:center;align-items:center;gap:8px;margin-top:26px}
.pg{width:30px;height:30px;border:2px solid #333;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:13px}.pg.on{background:#4a4a4a;color:#fff}
.hlw{background:#cfcfcf;border:2px solid #333;border-radius:3px;padding:0 4px;font-size:13px;font-weight:600}
.fbbar{display:flex;justify-content:space-between;align-items:center;padding:8px 16px;background:#4a4a4a;color:#fff;border-bottom:3px solid #333}
.tb{width:30px;height:30px;border:2px solid #ddd;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font-size:13px}
.fbnote{display:flex;align-items:center;gap:8px;padding:8px 16px;background:#f2f2f2;border-bottom:2px solid #333;font-size:13px}
.stage{display:flex;align-items:center;justify-content:center;gap:28px;padding:36px 0;background:repeating-linear-gradient(90deg,#d9d9d9 0 18px,#cfcfcf 18px 20px);min-height:560px}
.side-arrow{width:44px;height:44px;border-radius:50%;background:#fff;border:2px solid #333;display:flex;align-items:center;justify-content:center}
.spread{display:flex;border:2px solid #333;box-shadow:6px 6px 0 #999}
.pgw{width:320px;height:450px;background:#fff;padding:30px 36px;border-left:1px solid #999;display:flex;flex-direction:column;align-items:center}
.cinfo{border:4px solid #4a4a4a;border-radius:14px;padding:16px;margin-bottom:16px;background:#f4f4f4}
.cih{display:flex;align-items:center;justify-content:center;gap:8px;border:2px solid #333;border-radius:8px;padding:8px;background:#fff;font-weight:600;margin-bottom:8px}
.ci{display:flex;gap:12px;padding:8px 0;align-items:flex-start}.ci b{font-size:13px}
.form h2{font-size:20px}.form{display:flex;flex-direction:column;gap:10px}
.fld{display:flex;flex-direction:column;gap:4px}.lbl{font-size:13px}
.cap2{display:flex;align-items:center;gap:10px;border:2px dashed #333;border-radius:6px;padding:10px 14px;font-size:13px}
.cbox{width:18px;height:18px;border:2px solid #333;border-radius:3px;background:#fff;display:inline-block;flex:none}
.login{width:460px;margin:0 auto;border:2px solid #333;border-radius:10px;padding:26px 40px;display:flex;flex-direction:column;align-items:center;gap:8px;box-shadow:6px 6px 0 #bbb}
.login h2{font-size:21px}.login u{font-size:13px}
.footer{border-top:6px solid #333;background:#d4d4d4;padding:26px 48px 14px}
.fcols{display:flex;justify-content:space-between;align-items:flex-start}
.fcol{display:flex;flex-direction:column;gap:6px}.fcol.right{align-items:flex-start;gap:14px}
.frow{display:flex;gap:10px;align-items:flex-start}.frow .bars{margin:2px 0}
.flinks{text-align:center;font-size:13px;margin-top:22px;padding-top:12px;border-top:1px solid #999;white-space:pre}.copy{text-align:center;font-size:12px;color:#555;margin-top:6px}
.note{position:absolute;background:#2f4b6e;color:#fff;font-size:13px;line-height:1.35;padding:5px 10px;border-radius:3px;width:180px;z-index:5}
.arrow{position:absolute;overflow:visible;z-index:4}
/* sitemap */
.board.sm{padding:24px}
.smap{position:relative;background:#e6e6e6;border:2px solid #bbb;padding:30px 40px 36px;border-radius:4px}
.smtop{display:flex;align-items:center;justify-content:center;gap:10px;height:100px;position:relative}
.root{width:180px;height:100px;background:#9fe3f5;border:2px solid #4a9bb3;display:flex;align-items:center;justify-content:center;font-size:20px;position:relative;font-weight:600}
.intro{position:absolute;left:calc(50% - 360px);width:160px;height:56px;background:#fff;border:2px dashed #4a9bb3;display:flex;align-items:center;justify-content:center;font-size:14px}
.iarrow{position:absolute;left:calc(50% - 164px);color:#333}
.sic{position:absolute;right:8px;bottom:6px;color:#fff}
.vline{position:absolute;width:2px;background:#333}.hline{position:absolute;height:2px;background:#333}
.cols{display:flex;gap:${GAP}px;margin-top:30px;align-items:flex-start}
.col{display:flex;flex-direction:column;align-items:stretch}
.vstub{width:2px;height:30px;background:#333;margin-left:${CW / 2 - 1}px}
.l1{height:76px;background:#8fe6cf;border:2px solid #3fa88b;display:flex;align-items:center;justify-content:center;text-align:center;font-size:17px;position:relative;font-weight:600;padding:0 10px}
.l1.adm{background:#bdbdbd;border-color:#777}
.kids{margin-left:26px}
.krow{position:relative;padding-top:14px;display:flex;align-items:center}
.seg{position:absolute;left:0;top:0;bottom:0;width:2px;background:#333}.krow.last .seg{bottom:auto;height:calc(7px + 50%)}
.stub{width:22px;height:2px;background:#333;flex:none}
.kid{width:128px;min-height:46px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px;border:1.5px solid rgba(0,0,0,.25);padding:4px 8px;line-height:1.3}
.kid.detail{border:2px dashed #333}
.legend{display:flex;gap:22px;margin-top:30px;font-size:13px;flex-wrap:wrap}.legend span{display:flex;align-items:center;gap:6px}
.legend i{width:22px;height:14px;border:1.5px solid rgba(0,0,0,.3);display:inline-block}.legend i.dash{border:2px dashed #333;background:#fff}
`;

const P2 = pages2({ X, bar, bars, para, btn, chip, inp, sel, circ, h2, icon, hero, card, listRow, pager, field });
const B = [
  ['W01', 'หน้าเปิด (Intro)', '/intro.html', P2.intro(), { site: false }],
  ['W02', 'หน้าแรก', '/index.html', home(), { active: '' }],
  ['W03', 'เกี่ยวกับสถาบัน', '/about.html', about(), { active: 'about' }],
  ['W04', 'กิจกรรม', '/activities.html', activities(), { active: 'about' }],
  ['W05', 'IPPS in last year', '/ipps-last-year.html', P2.lastyear(), { active: 'about' }],
  ['W06', 'เว็บไซต์แนะนำ', '/links.html', P2.links(), { active: 'about' }],
  ['W07', 'จดหมายข่าว', '/newsletter.html', newsletter(), { active: 'news' }],
  ['W08', 'บทความ', '/articles.html', P2.articles(), { active: 'art' }],
  ['W09', 'สิ่งพิมพ์และสื่อการศึกษา', '/publications.html', publications(), { active: 'pub' }],
  ['W10', 'รายการวิทยุ', '/radio.html', P2.radio(), { active: 'pub' }],
  ['W11', 'วิดีโอ', '/videos.html', P2.videos(), { active: 'pub' }],
  ['W12', 'จดหมายข่าวฉบับย้อนหลัง', '/newsletter-archive.html', P2.archive(), { active: 'news' }],
  ['W13', 'จดหมายข่าวรายฉบับ', '/issue.html?id=…', P2.issue(), { active: 'news' }],
  ['W14', 'หน้าอ่านเรื่อง (บทความ)', '/content.html?id=…', article(), { active: 'art' }],
  ['W15', 'หน้าอ่านเรื่อง (หนังสือ มีไฟล์แนบ)', '/content.html?id=book…', P2.bookPage(), { active: 'pub' }],
  ['W16', 'อ่าน e-Book แบบพลิกหน้า', '/flipbook.html?file=…', flipbook(), { site: false }],
  ['W17', 'ผลการค้นหา', '/search.html?q=…', search(), { active: '' }],
  ['W18', 'ผังเว็บไซต์', '/sitemap.html', P2.sitemapPage(), { active: '' }],
  ['W19', 'ภาษาอังกฤษ (English)', '/english.html', P2.english(), { active: '' }],
  ['W20', 'หน้าไม่พบ (404)', '/(ที่อยู่ที่ไม่มีอยู่จริง)', P2.p404(), { active: '' }],
  ['W21', 'เข้าสู่ระบบสมาชิก', '/login.html', login(), { active: '' }],
  ['W22', 'สมัครสมาชิก', '/register.html', P2.register(), { active: '' }],
  ['W23', 'ลืมรหัสผ่าน', '/forgot-password.html', P2.forgot(), { active: '' }],
  ['W24', 'ข้อมูลสมาชิก (โปรไฟล์)', '/profile.html', P2.profile(), { active: '' }],
  ['W25', 'ติดต่อเรา', '/contact.html', contact(), { active: 'contact' }],
  ['W26', 'แบบประเมินความพึงพอใจ', '/survey.html', P2.survey(), { active: 'contact' }],
];
const html = `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>IPPS Wireframe + Sitemap</title><style>${css}${css2}</style></head><body>
${sitemap()}
${B.map(([c, n, u, p, o]) => board(c, n, u, p, o)).join('\n')}
</body></html>`;
fs.writeFileSync(new URL('./draft.html', import.meta.url), html);
console.log('draft.html', (html.length / 1024).toFixed(0) + ' KB');

// ---------- round 3: back office + phone ----------
const P3 = pages3({ X, bar, bars, para, btn, chip, inp, sel, circ, icon, field });
const A = [
  ['A01', 'ตั้งค่าผู้ดูแลระบบคนแรก', '/admin/setup.html', P3.admin.aSetup()],
  ['A02', 'เข้าสู่ระบบหลังบ้าน', '/admin/login.html', P3.admin.aLogin()],
  ['A03', 'ภาพรวม (Dashboard)', '/admin/', P3.admin.aHome()],
  ['A04', 'รายงาน', '/admin/reports.html', P3.admin.aReports()],
  ['A05', 'เนื้อหาทั้งหมด', '/admin/items.html', P3.admin.aItems()],
  ['A06', 'เพิ่ม / แก้ไขเนื้อหา', '/admin/item.html?id=…', P3.admin.aItem()],
  ['A07', 'หน้าเกี่ยวกับเรา', '/admin/pages.html', P3.admin.aPages()],
  ['A08', 'วิดีโอ', '/admin/videos.html', P3.admin.aVideos()],
  ['A09', 'ไฟล์ให้ดาวน์โหลด', '/admin/files.html', P3.admin.aFiles()],
  ['A10', 'ถังขยะ', '/admin/trash.html', P3.admin.aTrash()],
  ['A11', 'สมาชิก', '/admin/members.html', P3.admin.aMembers()],
  ['A12', 'กล่องข้อความ', '/admin/messages.html', P3.admin.aMessages()],
  ['A13', 'ผู้ดูแลระบบ', '/admin/users.html', P3.admin.aUsers()],
  ['A14', 'อีเมลจากระบบ', '/admin/emails.html', P3.admin.aEmails()],
  ['A15', 'บันทึกการใช้งาน', '/admin/audit.html', P3.admin.aAudit()],
  ['A16', 'บัญชีของฉัน', '/admin/account.html', P3.admin.aAccount()],
];
const aboard = (code, name, url, page) => `
<section class="board ga" id="${code}">
  <div class="cap"><span class="code">${code}</span> ${name}<span class="url2">${url}</span></div>
  <div class="win">
    <div class="tbar">IPPS หลังบ้าน · ${name}<span class="close">${icon('x', 18)}</span></div>
    <div class="addr"><span class="nb">${icon('back', 16)}${icon('arrow', 16)}</span><span class="nb">${icon('reload', 16)}</span><span class="url">https://www.fpps.or.th${url}</span></div>
    <div class="page">${page}</div>
  </div>
</section>`;
const MK = { W01: 'intro', W02: 'home', W03: 'about', W04: 'activities', W05: 'lastyear', W06: 'links', W07: 'newsletter', W08: 'articles', W09: 'publications', W10: 'radio', W11: 'videos', W12: 'archive', W13: 'issue', W14: 'article', W15: 'book', W16: 'flip', W17: 'search', W18: 'sitemap', W19: 'english', W20: 'p404', W21: 'login', W22: 'register', W23: 'forgot', W24: 'profile', W25: 'contact', W26: 'survey' };
const mboard = (code, name, url, page, g) => `
<section class="board mob ${g}" id="M-${code}">
  <div class="cap"><span class="code">${code}</span> ${name} · มือถือ<span class="url2">${url}</span></div>
  <div class="phone"><div class="notch"></div><div class="pstat"><span>9:41</span><span>${icon('globe', 12)} 100%</span></div>${page}</div>
</section>`;
const M = B.map(([c, n, u]) => mboard(c, n, u, P3.m[MK[c]](), +c.slice(1) <= 13 ? 'gm1' : 'gm2'));
M.splice(13, 0, mboard('W00', 'เมนูหลัก (เปิดจากปุ่มสามขีด)', 'ทุกหน้า', P3.m.menu(), 'gm1'));
const html3 = `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>IPPS Wireframe หลังบ้าน + มือถือ</title><style>${css}${css2}${css3}</style></head><body>
${A.map(([c, n, u, p]) => aboard(c, n, u, p)).join('')}
${M.join('')}
</body></html>`;
fs.writeFileSync(new URL('./draft3.html', import.meta.url), html3);
console.log('draft3.html', (html3.length / 1024).toFixed(0) + ' KB');
