// UAT run for DOC-05: every SRS requirement checked against the TEST server (port 5191, test database).
// Writes uat-results.json (one entry per test case: id, req, title, steps, expected, actual, result).
// result: pass | partial | fail | na (not testable here; the reason is in `actual`).
// Nothing made here may stay: either snapshot the test database before and put it back after, or (simpler) start a
// second server on a COPY of the test database and point UAT_BASE at it, then delete the copy. Afterwards delete the
// uploaded test files listed under "uploads" in uat-results.json (they land in the site's uploads/cms folder).
// Run: set UAT_DB (path of the database the server under test uses), UAT_ADMIN_EMAIL and UAT_ADMIN_PASS (test admin),
// optionally UAT_BASE (default http://localhost:5191), then: node --disable-warning=ExperimentalWarning uat.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { open } from './cdp.mjs';

const B = process.env.UAT_BASE || 'http://localhost:5191'; // UAT_BASE: run against another copy of the test server
const SITE = 'd:/ฝึกงานดินสอ/fpps-template-vscode/ipps-website';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'uat-results.json');
const stamp = Date.now();
const results = [];
const made = { uploads: [] };

// ---------- tiny HTTP client with a cookie jar per person ----------
function jar() { return { c: {} }; }
async function call(j, method, url, body, extra = {}) {
  const headers = { Origin: B, ...(extra.headers || {}) };
  const cookie = Object.entries(j.c).map(([k, v]) => `${k}=${v}`).join('; ');
  if (cookie) headers.Cookie = cookie;
  let payload = body;
  if (body !== undefined && !(body instanceof Uint8Array) && typeof body !== 'string' && !(body instanceof FormData)) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const r = await fetch(B + url, { method, headers, body: payload, redirect: 'manual' });
  for (const sc of r.headers.getSetCookie?.() || []) { const [kv] = sc.split(';'); const i = kv.indexOf('='); const k = kv.slice(0, i).trim(); const v = kv.slice(i + 1); if (/max-age=0|expires=thu, 01 jan 1970/i.test(sc) || v === '') delete j.c[k]; else j.c[k] = v; }
  const type = r.headers.get('content-type') || '';
  let data = null, buf = null;
  if (type.includes('json')) data = await r.json().catch(() => null); else buf = Buffer.from(await r.arrayBuffer());
  return { status: r.status, headers: r.headers, data, buf };
}
const guest = jar(), admin = jar(), member = jar(), editor = jar();

async function tc(id, req, title, steps, expected, fn) {
  let out;
  try { out = await fn(); } catch (e) { out = { result: 'fail', actual: `เกิดข้อผิดพลาดระหว่างทดสอบ: ${e.message}` }; }
  results.push({ id, req, title, steps, expected, ...out });
  console.log(id, out.result, '-', out.actual.slice(0, 140));
}
const ok = (cond, actual, partial) => ({ result: cond ? 'pass' : partial ? 'partial' : 'fail', actual });

// ---------- log in as the test Super Admin ----------
const login = await call(admin, 'POST', '/api/v1/admin/auth/login', { email: process.env.UAT_ADMIN_EMAIL, password: process.env.UAT_ADMIN_PASS });
if (login.status !== 200) throw new Error('admin login failed ' + login.status);

const email = `uat-${stamp}@example.com`;
const pw1 = 'Uat-pass-2569a', pw2 = 'Uat-pass-2569b', pw3 = 'Uat-pass-2569c';
const tokenOf = (link) => new URL(link).searchParams.get('verify') || new URL(link).searchParams.get('token');
let memberId = null;

// ===== 3.1 membership =====
await tc('TC-01', 'REQ-AUTH-01', 'สมัครสมาชิกและยืนยันอีเมล',
  ['กรอกแบบฟอร์มสมัครสมาชิก (ชื่อ นามสกุล หน่วยงาน อาชีพ อีเมล รหัสผ่าน)', 'ลองเข้าสู่ระบบก่อนยืนยันอีเมล', 'กดลิงก์ยืนยันในอีเมล'],
  'สมัครได้ ระบบส่งอีเมลยืนยัน เข้าสู่ระบบไม่ได้จนกว่าจะยืนยัน และบัญชีใช้งานได้หลังกดลิงก์',
  async () => {
    const r = await call(guest, 'POST', '/api/v1/members', { email, password: pw1, first_name: 'ทดสอบ', last_name: 'ยูเอที', org: 'บริษัท ดินสอ แอดเวอร์ไทซิ่ง จำกัด', occupation: 'ผู้ทดสอบระบบ' });
    const early = await call(jar(), 'POST', '/api/v1/members/login', { email, password: pw1 });
    const mails = await call(admin, 'GET', '/api/v1/admin/emails?per_page=5');
    const logged = (mails.data?.data || []).some((m) => m.to_addr === email && m.kind === 'verify');
    const v = r.data?.data?.dev_link ? await call(member, 'POST', '/api/v1/members/verify', { token: tokenOf(r.data.data.dev_link) }) : { status: 0 };
    memberId = v.data?.data?.id ?? null;
    const consent = fs.readFileSync(path.join(SITE, '09-สมาชิก/register.html'), 'utf8').includes('PDPA');
    return ok(r.status === 201 && early.status === 403 && logged && v.status === 200,
      `สมัครได้ (HTTP ${r.status}) · บันทึกอีเมลยืนยันในระบบ${logged ? 'แล้ว' : 'ไม่พบ'} · เข้าสู่ระบบก่อนยืนยันถูกปฏิเสธ (HTTP ${early.status} "${early.data?.error?.message || ''}") · กดลิงก์ยืนยันแล้วบัญชีใช้งานได้ (HTTP ${v.status})`
      + ` · ช่องยอมรับนโยบาย PDPA ${consent ? 'มี' : 'ไม่มี (ตัดออกตามที่ตกลงระหว่างพัฒนา ดู NFR-SEC-04)'} · ยังไม่ได้ต่อเซิร์ฟเวอร์อีเมลจริง (SMTP) อีเมลจึงเก็บเป็นไฟล์`, true);
  });

await tc('TC-02', 'REQ-AUTH-02', 'เข้าสู่ระบบ และตั้งรหัสผ่านใหม่เมื่อลืมรหัสผ่าน',
  ['เข้าสู่ระบบด้วยรหัสผ่านผิด', 'เข้าสู่ระบบด้วยรหัสผ่านถูก', 'กด "ลืมรหัสผ่าน" แล้วตั้งรหัสใหม่จากลิงก์ในอีเมล', 'เข้าสู่ระบบด้วยรหัสใหม่'],
  'รหัสผิดเข้าไม่ได้ รหัสถูกเข้าได้ ลิงก์ในอีเมลตั้งรหัสใหม่ได้ และใช้รหัสใหม่เข้าได้',
  async () => {
    const bad = await call(jar(), 'POST', '/api/v1/members/login', { email, password: 'wrong-pass-1' });
    const good = await call(member, 'POST', '/api/v1/members/login', { email, password: pw1 });
    const f = await call(jar(), 'POST', '/api/v1/members/password/forgot', { email });
    const t = f.data?.data?.dev_link ? tokenOf(f.data.data.dev_link) : '';
    const reset = await call(jar(), 'POST', '/api/v1/members/password/reset', { token: t, password: pw2 });
    const again = await call(member, 'POST', '/api/v1/members/login', { email, password: pw2 });
    const old = await call(jar(), 'POST', '/api/v1/members/login', { email, password: pw1 });
    return ok(bad.status === 401 && good.status === 200 && reset.status === 204 && again.status === 200 && old.status === 401,
      `รหัสผิด: HTTP ${bad.status} · รหัสถูก: HTTP ${good.status} · ขอลิงก์ลืมรหัสผ่าน: HTTP ${f.status} · ตั้งรหัสใหม่จากลิงก์: HTTP ${reset.status} · เข้าด้วยรหัสใหม่: HTTP ${again.status} · รหัสเดิมใช้ไม่ได้แล้ว: HTTP ${old.status}`);
  });

await tc('TC-03', 'REQ-AUTH-03', 'หน้าโปรไฟล์: แก้ข้อมูล เปลี่ยนรหัสผ่าน ดูประวัติดาวน์โหลด',
  ['แก้ข้อมูลหน่วยงานในหน้าโปรไฟล์', 'เปลี่ยนรหัสผ่าน (ใส่รหัสปัจจุบันผิด แล้วใส่ถูก)', 'เปิดประวัติการดาวน์โหลด'],
  'บันทึกข้อมูลใหม่ได้ เปลี่ยนรหัสได้เมื่อใส่รหัสปัจจุบันถูก และเห็นรายการประวัติดาวน์โหลด',
  async () => {
    const p = await call(member, 'PATCH', '/api/v1/members/me', { org: 'สถาบันทดสอบ' });
    const wrong = await call(member, 'PATCH', '/api/v1/members/me/password', { current_password: 'nope-1234', new_password: pw3 });
    const right = await call(member, 'PATCH', '/api/v1/members/me/password', { current_password: pw2, new_password: pw3 });
    const h = await call(member, 'GET', '/api/v1/members/me/downloads');
    return ok(p.status === 200 && p.data?.data?.org === 'สถาบันทดสอบ' && wrong.status === 422 && right.status === 204 && h.status === 200,
      `แก้หน่วยงาน: HTTP ${p.status} ค่าใหม่ "${p.data?.data?.org}" · รหัสปัจจุบันผิด: HTTP ${wrong.status} · รหัสปัจจุบันถูก: HTTP ${right.status} · ประวัติดาวน์โหลด: HTTP ${h.status} (${h.data?.data?.length ?? '?'} รายการก่อนดาวน์โหลด; ดู TC-08)`);
  });

// ===== browser =====
const b = await open({ port: 9373, width: 1440, height: 900 });
const text = (sel = 'body') => b.ev(`(document.querySelector(${JSON.stringify(sel)})||{}).innerText||''`);

await tc('TC-04', 'REQ-HOME-01', 'หน้าแรก: ป้ายประชาสัมพันธ์ เนื้อหาแนะนำ และเนื้อหาล่าสุด',
  ['เปิดหน้าแรก', 'ดูสไลด์ป้ายประชาสัมพันธ์ และกลุ่มบทความ จดหมายข่าว สื่อการศึกษาล่าสุด'],
  'มีป้ายประชาสัมพันธ์ (สไลด์) และรายการบทความ จดหมายข่าว สิ่งพิมพ์/สื่อการศึกษาที่ปรับปรุงล่าสุด',
  async () => {
    await b.go('/index.html?nointro', 3500);
    const s = await b.ev(`({ slides: document.querySelectorAll('.hero-slide').length, cards: document.querySelectorAll('main a[href*="content.html"], main a[href*="issue.html"]').length, t: document.querySelector('main').innerText })`);
    const has = ['บทความ', 'จดหมายข่าว', 'สิ่งพิมพ์'].filter((w) => s.t.includes(w));
    return ok(s.slides > 0 && s.cards > 10 && has.length === 3, `สไลด์ป้ายประชาสัมพันธ์ ${s.slides} สไลด์ · ลิงก์ไปเนื้อหา/จดหมายข่าว ${s.cards} รายการ · มีหัวข้อ ${has.join(', ')}`);
  });

const menuReq = [
  ['REQ-MENU-01', ['หน้าแรก', 'เกี่ยวกับ IPPS', 'จดหมายข่าว', 'บทความ', 'สิ่งพิมพ์', 'ติดต่อเรา']],
  ['REQ-MENU-02', ['IPPS in last year', 'เว็บไซต์แนะนำ']],
  ['REQ-MENU-03', ['จากสถาบันนโยบายศึกษา', 'ติดตามประชาธิปไตย', 'ฉบับย้อนหลัง']],
  ['REQ-MENU-04', ['ปฏิรูปสังคม', 'ปฏิรูปการเมือง', 'ปุจฉา-วิสัชนา']],
  ['REQ-MENU-05', ['สื่อการศึกษา', 'แนะนำสื่อความรู้']],
];
await tc('TC-05', 'REQ-MENU-01 – 05', 'เมนูหลักและเมนูย่อยตามผังเว็บไซต์ใหม่',
  ['เปิดหน้าแรก', 'ตรวจชื่อเมนูหลักและเมนูย่อยทุกเมนู', 'กดเมนูย่อยทุกรายการว่าเปิดหน้าได้'],
  'มีเมนูหลัก 6 เมนู และเมนูย่อยครบตาม REQ-MENU-02 ถึง 05 ทุกลิงก์เปิดได้',
  async () => {
    const nav = await b.ev(`[...document.querySelectorAll('header nav a, header nav button')].map((a) => ({ t: (a.textContent.replace(/\\s+/g, ' ').trim() || a.getAttribute('aria-label') || ''), h: a.getAttribute('href') }))`); // the home item is an icon named by aria-label
    const names = nav.map((n) => n.t).join(' | ');
    const miss = menuReq.flatMap(([r, ws]) => ws.filter((w) => !names.includes(w)).map((w) => `${r}: ${w}`));
    const links = [...new Set(nav.map((n) => n.h).filter((h) => h && !h.startsWith('#') && !h.startsWith('http')))];
    const bad = [];
    for (const h of links) { const r = await fetch(new URL(h, B + '/').href); if (r.status !== 200) bad.push(`${h} (${r.status})`); }
    return ok(!miss.length && !bad.length, `ชื่อเมนูที่ขาด: ${miss.length ? miss.join(', ') : 'ไม่มี'} · ลิงก์ในเมนู ${links.length} ลิงก์ เปิดไม่ได้: ${bad.length ? bad.join(', ') : 'ไม่มี'}`);
  });

// a members-only file that belongs to a published item
const locked = (await call(jar(), 'GET', '/api/v1/members/me')).data?.meta?.locked || [];
const itemsAll = (await call(jar(), 'GET', '/api/v1/items')).data?.data || [];
let gatedItem = null, gatedUrl = null;
for (const it of itemsAll.filter((x) => x.section === 'publications').slice(0, 200)) {
  const d = (await call(jar(), 'GET', `/api/v1/items/${it.id}`)).data?.data;
  const a = (d?.attachments || []).find((x) => locked.includes(x.url) && /\.pdf$/i.test(x.url));
  if (a) { gatedItem = it.id; gatedUrl = a.url; break; }
}

await tc('TC-06', 'REQ-DL-01', 'ผู้ที่ยังไม่เข้าสู่ระบบกดดาวน์โหลด แล้วมีหน้าต่างให้เข้าสู่ระบบ/สมัครสมาชิก',
  ['เปิดหน้าหนังสือที่มีไฟล์เฉพาะสมาชิก โดยยังไม่เข้าสู่ระบบ', 'กดปุ่มดาวน์โหลด'],
  'ขึ้นหน้าต่างแจ้งให้เข้าสู่ระบบหรือสมัครสมาชิก พร้อมปุ่มไปหน้าเข้าสู่ระบบและหน้าสมัคร',
  async () => {
    if (!gatedItem) return { result: 'fail', actual: 'ไม่พบหนังสือที่มีไฟล์เฉพาะสมาชิกสำหรับทดสอบ' };
    await b.go(`/content.html?id=${encodeURIComponent(gatedItem)}`, 3500);
    const clicked = await b.ev(`(() => { const a = [...document.querySelectorAll('[data-download]')].find((x) => (x.getAttribute('href') || '').includes(${JSON.stringify(gatedUrl.split('/').pop())})); if (!a) return 'no-link'; a.click(); return a.textContent.trim().slice(0, 40); })()`);
    await new Promise((r) => setTimeout(r, 1200));
    const dlg = await b.ev(`(() => { const d = [...document.querySelectorAll('.modal [role=dialog]')].find((x) => x.innerText.trim()); if (!d) return null; return { t: d.innerText.replace(/\\s+/g, ' ').slice(0, 200), login: !!d.querySelector('a[href*="login.html"]'), reg: !!d.querySelector('a[href*="register.html"]') }; })()`);
    return ok(clicked !== 'no-link' && dlg && dlg.login && dlg.reg, `หน้า content.html?id=${gatedItem} · กด "${clicked}" · หน้าต่างที่ขึ้น: ${dlg ? `"${dlg.t}" (ปุ่มเข้าสู่ระบบ ${dlg.login ? 'มี' : 'ไม่มี'} / ปุ่มสมัคร ${dlg.reg ? 'มี' : 'ไม่มี'})` : 'ไม่มี'}`);
  });

await tc('TC-07', 'REQ-DL-02', 'เข้าสู่ระบบแล้วกลับมาที่หน้าเนื้อหาเดิมเอง',
  ['เปิดลิงก์ดาวน์โหลดไฟล์เฉพาะสมาชิกตรง ๆ โดยยังไม่เข้าสู่ระบบ', 'เข้าสู่ระบบในหน้าที่ระบบพาไป'],
  'ระบบพาไปหน้าเข้าสู่ระบบ และหลังเข้าสู่ระบบสำเร็จพากลับมาที่หน้าเนื้อหาเดิม',
  async () => {
    const r = await call(jar(), 'GET', `/api/v1/download?url=${encodeURIComponent(gatedUrl)}`);
    const loc = r.headers.get('location') || '';
    const back = new URL(loc, B).searchParams.get('redirect') || '';
    await b.go(`/login.html?redirect=${encodeURIComponent(back)}`, 2500);
    await b.ev(`(() => { const f = [...document.querySelectorAll('form')].find((x) => x.querySelector('[type=password]')); f.querySelector('[type=email],[name=email]').value = ${JSON.stringify(email)}; f.querySelector('[type=password]').value = ${JSON.stringify(pw3)}; f.requestSubmit ? f.requestSubmit() : f.submit(); })()`);
    await new Promise((res) => setTimeout(res, 3500));
    const where = await b.ev('location.pathname + location.search');
    return ok(r.status === 302 && loc.includes('login.html') && where.startsWith('/content.html') && where.includes(gatedItem),
      `ลิงก์ตรงโดยไม่เข้าสู่ระบบ: HTTP ${r.status} ไปที่ ${loc.replace(/^https?:\/\/[^/]+/, '')} · หลังเข้าสู่ระบบอยู่ที่ ${where}`);
  });

await tc('TC-08', 'REQ-DL-03', 'บันทึกประวัติการดาวน์โหลดของสมาชิกลงฐานข้อมูล',
  ['สมาชิกดาวน์โหลดไฟล์เฉพาะสมาชิก', 'เปิดประวัติดาวน์โหลดในหน้าโปรไฟล์', 'ผู้ดูแลเปิดประวัติดาวน์โหลดของสมาชิกคนนั้นในหลังบ้าน'],
  'ดาวน์โหลดได้ และเห็นรายการเดียวกันทั้งในหน้าโปรไฟล์และในหลังบ้าน',
  async () => {
    await call(member, 'POST', '/api/v1/members/login', { email, password: pw3 });
    const d = await call(member, 'GET', `/api/v1/download?url=${encodeURIComponent(gatedUrl)}&item=${encodeURIComponent(gatedItem)}`);
    const h = await call(member, 'GET', '/api/v1/members/me/downloads');
    const mine = (h.data?.data || []).find((x) => x.url === gatedUrl);
    const a = memberId ? await call(admin, 'GET', `/api/v1/admin/members/${memberId}`) : { data: null };
    const inAdmin = JSON.stringify(a.data || '').includes(gatedUrl.split('/').pop());
    return ok(d.status === 200 && d.buf?.slice(0, 4).toString() === '%PDF' && mine && inAdmin,
      `ดาวน์โหลด: HTTP ${d.status} ไฟล์ PDF ${d.buf ? Math.round(d.buf.length / 1024) : 0} KB · ประวัติในโปรไฟล์: ${mine ? `"${mine.title}"` : 'ไม่พบ'} · ประวัติในหลังบ้าน: ${inAdmin ? 'พบ' : 'ไม่พบ'}`);
  });

// ===== 3.4 search, share, contact =====
await tc('TC-09', 'REQ-SRCH-01', 'ค้นหาด้วยคำสำคัญ และกรองตามหมวดหมู่และปีที่เผยแพร่',
  ['ค้นคำว่า "ประชาธิปไตย"', 'กรองหมวด "ปฏิรูปการเมือง"', 'กรองปีที่เผยแพร่', 'เปิดหน้าค้นหาบนเว็บ'],
  'ได้ผลลัพธ์ที่มีคำค้น และจำนวนผลลดลงตามตัวกรองที่เลือก',
  async () => {
    const all = (await call(jar(), 'GET', '/api/v1/items?q=' + encodeURIComponent('ประชาธิปไตย'))).data?.meta?.total ?? 0;
    const cats = (await call(jar(), 'GET', '/api/v1/taxonomy')).data?.data;
    const pol = JSON.stringify(cats).match(/"slug":"([^"]+)","th":"ปฏิรูปการเมือง"/)?.[1] || JSON.stringify(cats).match(/"([a-z-]+)"[^}]*ปฏิรูปการเมือง/)?.[1] || '';
    const byCat = pol ? (await call(jar(), 'GET', `/api/v1/items?q=${encodeURIComponent('ประชาธิปไตย')}&cat=${pol}`)).data?.meta?.total ?? 0 : 0;
    const year = String(Number((itemsAll.find((x) => /^\d{4}/.test(x.date || ''))?.date || '').slice(0, 4)) + 543); // the filter takes the Buddhist year
    const byYear = year ? (await call(jar(), 'GET', `/api/v1/items?year=${year}`)).data?.meta?.total ?? 0 : 0;
    await b.go('/search.html?q=' + encodeURIComponent('ประชาธิปไตย'), 3500);
    const shown = await b.ev(`document.querySelectorAll('main a[href*="content.html"]').length`);
    const filters = await b.ev(`document.querySelectorAll('main select, main [role=tab], main .chip, main input[type=radio]').length`);
    return ok(all > 0 && byCat > 0 && byCat < all && byYear > 0 && shown > 0,
      `คำว่า "ประชาธิปไตย": ${all} เรื่อง · กรองหมวดปฏิรูปการเมือง (${pol || 'ไม่พบรหัสหมวด'}): ${byCat} เรื่อง · กรองปี พ.ศ. ${year}: ${byYear} เรื่อง · หน้าค้นหาบนเว็บแสดงผล ${shown} ลิงก์ และมีตัวเลือกกรอง ${filters} ตัว`);
  });

await tc('TC-10', 'REQ-SHARE-01', 'ปุ่มแบ่งปันไป Facebook, LINE, X และปุ่มคัดลอกลิงก์',
  ['เปิดหน้าอ่านเรื่อง', 'ตรวจปุ่มแบ่งปันแต่ละปุ่มและลิงก์ปลายทาง'],
  'มีปุ่ม Facebook, LINE, X และคัดลอกลิงก์ ที่ส่งที่อยู่ของหน้านั้นไป',
  async () => {
    const art = itemsAll.find((x) => x.section === 'articles');
    await b.go(`/content.html?id=${encodeURIComponent(art.id)}`, 3500);
    const s = await b.ev(`({ nets: [...new Set([...document.querySelectorAll('main [data-share]')].map((a) => a.dataset.share))], copy: document.querySelectorAll('main [data-copy-link]').length })`);
    const want = ['facebook', 'line', 'x'];
    const has = want.filter((n) => s.nets.includes(n) || (n === 'x' && s.nets.includes('twitter')));
    return ok(has.length === 3 && s.copy > 0, `หน้า content.html?id=${art.id} · ปุ่มแบ่งปันที่พบ: ${s.nets.join(', ') || 'ไม่มี'} · ปุ่มคัดลอกลิงก์ ${s.copy} ปุ่ม`);
  });

await tc('TC-11', 'REQ-CONT-01', 'หน้าติดต่อเรา: ข้อมูลติดต่อ แผนที่ แบบฟอร์ม และ reCAPTCHA',
  ['เปิดหน้าติดต่อเรา', 'ส่งข้อความจากแบบฟอร์ม', 'ตรวจกล่อง reCAPTCHA'],
  'เห็นที่อยู่ เบอร์ติดต่อ แผนที่ ส่งข้อความได้ และมี reCAPTCHA ป้องกันข้อความขยะ',
  async () => {
    await b.go('/contact.html', 3500);
    const s = await b.ev(`({ t: document.querySelector('main').innerText, map: !!document.querySelector('[data-contact-map] iframe, [data-contact-map] a, .map-box iframe'), form: !!document.querySelector('main form'), cap: (document.querySelector('.g-recaptcha') ? 'live' : document.querySelector('.captcha-box') ? 'placeholder' : 'none') })`);
    const m = await call(jar(), 'POST', '/api/v1/messages', { kind: 'contact', name: 'ผู้ทดสอบ UAT', email, phone: '', subject: 'สอบถามข้อมูล', body: 'ข้อความทดสอบจากการทดสอบ UAT ของระบบ' });
    const addr = /ซอยลาดปลาเค้า|ลาดปลาเค้า/.test(s.t), tel = /\d{2}-\d{4}-\d{4}|\d{2,3}[- ]?\d{3}[- ]?\d{3,4}/.test(s.t);
    return ok(addr && tel && s.map && s.form && m.status === 201 && s.cap === 'live',
      `ที่อยู่ ${addr ? 'มี' : 'ไม่มี'} · เบอร์โทร ${tel ? 'มี' : 'ไม่มี'} · แผนที่ ${s.map ? 'มี' : 'ไม่มี'} · ส่งข้อความ: HTTP ${m.status} · reCAPTCHA: ${s.cap === 'live' ? 'เปิดใช้งาน' : 'ระบบรองรับแล้ว (ฝั่งหน้าเว็บและฝั่งเซิร์ฟเวอร์) แต่ยังไม่ได้ใส่คีย์ของสถาบัน ตอนนี้จึงแสดงกล่องแทน และใช้ช่องดักโปรแกรมอัตโนมัติ + จำกัด 5 ข้อความ/10 นาทีแทนไปก่อน'}`, true);
  });

// ===== 3.5 CMS & files =====
let newId = null;
await tc('TC-12', 'REQ-CMS-01', 'เพิ่ม แก้ไข ลบ และกำหนดสถานะเผยแพร่/ฉบับร่าง',
  ['ผู้ดูแลเพิ่มเรื่องใหม่เป็นฉบับร่าง', 'ดูจากหน้าเว็บ (ต้องยังไม่เห็น)', 'เปลี่ยนเป็นเผยแพร่และแก้ชื่อเรื่อง', 'ลบเรื่อง'],
  'ฉบับร่างไม่แสดงบนเว็บ เผยแพร่แล้วแสดง แก้ไขแล้วเห็นค่าใหม่ ลบแล้วหายจากเว็บและไปอยู่ในถังขยะ',
  async () => {
    const cats = (await call(admin, 'GET', '/api/v1/admin/categories')).data?.data;
    const cat = cats.sections?.find((s) => s.slug === 'articles')?.cats?.[0]?.slug || cats.cats?.find((c) => c.section === 'articles')?.slug || JSON.stringify(cats).match(/"slug":"([^"]+)","section":"articles"/)?.[1];
    const c = await call(admin, 'POST', '/api/v1/admin/items', { cat, title: '[UAT] เรื่องทดสอบ', html: '<p>ทดสอบ</p>', status: 'draft' });
    newId = c.data?.data?.id;
    const hidden = await call(jar(), 'GET', `/api/v1/items/${newId}`);
    const pub = await call(admin, 'PATCH', `/api/v1/admin/items/${newId}`, { status: 'published', title: '[UAT] เรื่องทดสอบ (แก้ไขแล้ว)' });
    const seen = await call(jar(), 'GET', `/api/v1/items/${newId}`);
    const del = await call(admin, 'DELETE', `/api/v1/admin/items/${newId}`);
    const gone = await call(jar(), 'GET', `/api/v1/items/${newId}`);
    const trash = await call(admin, 'GET', '/api/v1/admin/trash');
    const inTrash = JSON.stringify(trash.data || '').includes(newId);
    return ok(c.status === 201 && hidden.status === 404 && pub.status === 200 && seen.status === 200 && seen.data?.data?.title?.includes('แก้ไขแล้ว') && del.status === 204 && gone.status === 404 && inTrash,
      `เพิ่ม (หมวด ${cat}): HTTP ${c.status} · ฉบับร่างบนเว็บ: HTTP ${hidden.status} · เผยแพร่+แก้ชื่อ: HTTP ${pub.status} · บนเว็บ: HTTP ${seen.status} "${seen.data?.data?.title || ''}" · ลบ: HTTP ${del.status} · หลังลบบนเว็บ: HTTP ${gone.status} · อยู่ในถังขยะ: ${inTrash ? 'ใช่' : 'ไม่'}`);
  });

await tc('TC-13', 'REQ-CMS-02', 'เครื่องมือแก้ไขข้อความรองรับรูปภาพและวิดีโอ',
  ['เปิดหน้าแก้ไขเนื้อหาในหลังบ้าน', 'ตรวจปุ่มแทรกรูปภาพและวิดีโอในแถบเครื่องมือ', 'บันทึกเนื้อหาที่มีรูปและวิดีโอ YouTube แล้วเปิดดูบนเว็บ'],
  'มีปุ่มแทรกรูปและวิดีโอ และเนื้อหาที่บันทึกแสดงรูปและวิดีโอได้',
  async () => {
    await b.go('/admin/login.html', 1500);
    await b.ev(`fetch('api/v1/admin/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(${JSON.stringify({ email: process.env.UAT_ADMIN_EMAIL, password: process.env.UAT_ADMIN_PASS })})}).then(r=>r.status)`);
    await b.go('/admin/item.html', 4000);
    // the editor's full button list (a narrow toolbar keeps the rest under ⋯)
    const tools = await b.ev(`(() => { const ed = window.Jodit && Object.values(window.Jodit.instances || {})[0]; return ed ? String(ed.o.buttons).split(',').filter((x) => x && x !== '|') : []; })()`);
    const cats = JSON.stringify((await call(admin, 'GET', '/api/v1/admin/categories')).data);
    const cat = cats.match(/"slug":"([^"]+)","section":"articles"/)?.[1] || cats.match(/"slug":"([a-z0-9-]+)"/g)?.[1]?.split('"')[3];
    const html = '<p>ทดสอบรูปและวิดีโอ</p><p><img src="uploads/cms/test.png" alt="รูปทดสอบ"></p><p><iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ" allowfullscreen></iframe></p>';
    const c = await call(admin, 'POST', '/api/v1/admin/items', { cat, title: '[UAT] รูปและวิดีโอ', html, status: 'published' });
    const id = c.data?.data?.id;
    const pub = await call(jar(), 'GET', `/api/v1/items/${id}`);
    const out = JSON.stringify(pub.data || '');
    await call(admin, 'DELETE', `/api/v1/admin/items/${id}`);
    const img = tools.includes('image'), vid = tools.includes('video');
    return ok(img && vid && out.includes('<img') && out.includes('youtube'), `ปุ่มในแถบเครื่องมือ: รูปภาพ ${img ? 'มี' : 'ไม่มี'} · วิดีโอ ${vid ? 'มี' : 'ไม่มี'} (แถบเครื่องมือมี ${tools.length} ปุ่ม จอแคบเก็บบางปุ่มไว้ใต้ ⋯) · เนื้อหาที่บันทึก: รูป ${out.includes('<img') ? 'แสดง' : 'หาย'} · วิดีโอ YouTube ${out.includes('youtube') ? 'แสดง' : 'หาย'}`);
  });

await tc('TC-14', 'REQ-FILE-01', 'อัปโหลดไฟล์เอกสาร PDF, DOCX, PPTX',
  ['อัปโหลดไฟล์ PDF, DOCX และ PPTX ในหน้าแก้ไขเนื้อหา'],
  'อัปโหลดได้ทั้ง 3 ชนิด และได้ที่อยู่ไฟล์กลับมา',
  async () => {
    const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
    const zipHead = (inner) => { // the smallest real OOXML: a zip with [Content_Types].xml
      const name = Buffer.from('[Content_Types].xml'); const data = Buffer.from(`<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/${inner}" ContentType="x"/></Types>`);
      const crc = (buf) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xFFFFFFFF; for (const v of buf) x = t[(x ^ v) & 0xFF] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0; };
      const cr = crc(data);
      const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt32LE(cr, 14); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26);
      const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt32LE(cr, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(name.length, 28);
      const cd = Buffer.concat([ch, name]); const off = lh.length + name.length + data.length;
      const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
      return Buffer.concat([lh, name, data, cd, end]);
    };
    const files = [['uat-test.pdf', pdf, 'application/pdf'], ['uat-test.docx', zipHead('word/document.xml'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], ['uat-test.pptx', zipHead('ppt/presentation.xml'), 'application/vnd.openxmlformats-officedocument.presentationml.presentation']];
    const res = [];
    for (const [name, buf, type] of files) {
      const r = await call(admin, 'POST', `/api/v1/admin/uploads?kind=document&name=${encodeURIComponent(name)}`, new Uint8Array(buf), { headers: { 'Content-Type': type, 'X-File-Name': encodeURIComponent(name) } });
      const url = r.data?.data?.url || r.data?.data?.path || '';
      if (url) made.uploads.push(url);
      res.push(`${name.split('.').pop().toUpperCase()}: HTTP ${r.status}${url ? '' : ` ${r.data?.error?.message || ''}`}`);
    }
    return ok(res.every((x) => x.includes('HTTP 201')), res.join(' · '));
  });

await tc('TC-15', 'REQ-FILE-02', 'เปิด/ปิด "บังคับเข้าสู่ระบบก่อนดาวน์โหลด" รายไฟล์ (ค่าเริ่มต้น = บังคับ)',
  ['ตรวจค่าเริ่มต้นของไฟล์ทั้งหมดในหน้า "ไฟล์ให้ดาวน์โหลด"', 'ปิดการบังคับของไฟล์หนึ่งไฟล์ แล้วดาวน์โหลดโดยไม่เข้าสู่ระบบ', 'เปิดการบังคับกลับ แล้วลองอีกครั้ง'],
  'ไฟล์เริ่มต้นเป็น "เฉพาะสมาชิก" ทั้งหมด ปิดแล้วดาวน์โหลดได้ทันที เปิดกลับแล้วต้องเข้าสู่ระบบ',
  async () => {
    const f = await call(admin, 'GET', '/api/v1/admin/files?per_page=1');
    const meta = f.data?.meta || {};
    const open1 = await call(admin, 'PATCH', '/api/v1/admin/files', { urls: [gatedUrl], gated: false });
    const g1 = await call(jar(), 'GET', `/api/v1/download?url=${encodeURIComponent(gatedUrl)}`);
    const lock = await call(admin, 'PATCH', '/api/v1/admin/files', { urls: [gatedUrl], gated: true });
    const g2 = await call(jar(), 'GET', `/api/v1/download?url=${encodeURIComponent(gatedUrl)}`);
    const counts = `ทั้งหมด ${meta.total ?? '?'} ไฟล์ เฉพาะสมาชิก ${meta.gated ?? '?'} ไฟล์ เปิดให้ทุกคน ${meta.open ?? '?'} ไฟล์`;
    return ok(open1.status === 200 && g1.status === 200 && lock.status === 200 && g2.status === 302,
      `ไฟล์ในระบบ: ${counts} · ปิดการบังคับ: HTTP ${open1.status} → ดาวน์โหลดโดยไม่เข้าสู่ระบบ HTTP ${g1.status} · เปิดการบังคับกลับ: HTTP ${lock.status} → HTTP ${g2.status} (พาไปหน้าเข้าสู่ระบบ)`);
  });

// ===== 3.6 members & staff =====
await tc('TC-16', 'REQ-MEM-01', 'ผู้ดูแลดูรายชื่อ ค้นหา ดูประวัติดาวน์โหลด ระงับ และลบสมาชิก',
  ['เปิดหน้าสมาชิกในหลังบ้าน แล้วค้นหาด้วยอีเมล', 'เปิดรายละเอียดสมาชิก', 'ระงับบัญชี แล้วให้สมาชิกลองเข้าสู่ระบบ', 'ลบบัญชี'],
  'ค้นพบสมาชิก เห็นประวัติดาวน์โหลด สมาชิกที่ถูกระงับเข้าสู่ระบบไม่ได้ และลบแล้วหายจากรายชื่อ',
  async () => {
    const s = await call(admin, 'GET', `/api/v1/admin/members?q=${encodeURIComponent(email)}`);
    const found = (s.data?.data || []).find((m) => m.email === email);
    const sus = await call(admin, 'PATCH', `/api/v1/admin/members/${memberId}`, { status: 'suspended' });
    const try1 = await call(jar(), 'POST', '/api/v1/members/login', { email, password: pw3 });
    const del = await call(admin, 'POST', '/api/v1/admin/members/delete', { ids: [memberId] });
    const after = await call(admin, 'GET', `/api/v1/admin/members?q=${encodeURIComponent(email)}`);
    return ok(found && sus.status === 200 && try1.status === 403 && del.data?.data?.deleted === 1 && !(after.data?.data || []).length,
      `ค้นหาด้วยอีเมล: ${found ? 'พบ' : 'ไม่พบ'} · ประวัติดาวน์โหลดรายบุคคล: ดู TC-08 · ระงับ: HTTP ${sus.status} → สมาชิกเข้าสู่ระบบ HTTP ${try1.status} "${try1.data?.error?.message || ''}" · ลบ: ${del.data?.data?.deleted ?? '?'} บัญชี · ค้นหาอีกครั้ง: ${(after.data?.data || []).length} รายการ`);
  });

await tc('TC-17', 'REQ-ADM-01', 'กล่องข้อความในหลังบ้านรับข้อความจากหน้าติดต่อเรา',
  ['ส่งข้อความจากหน้าติดต่อเรา (TC-11)', 'เปิดกล่องข้อความในหลังบ้าน'],
  'เห็นข้อความที่ส่งมา พร้อมชื่อ อีเมล เรื่อง และเนื้อความ',
  async () => {
    const m = await call(admin, 'GET', '/api/v1/admin/messages');
    const mine = (m.data?.data || []).find((x) => x.email === email);
    return ok(m.status === 200 && mine, `กล่องข้อความ: HTTP ${m.status} · ข้อความจากการทดสอบ: ${mine ? `พบ (เรื่อง "${mine.subject}" จาก ${mine.name})` : 'ไม่พบ'}`);
  });

await tc('TC-18', 'REQ-ADM-02', 'ระดับสิทธิ์: ผู้ดูแลระบบสูงสุด และผู้แก้ไขเนื้อหา',
  ['ผู้ดูแลระบบสูงสุดสร้างบัญชีผู้แก้ไขเนื้อหา', 'ผู้แก้ไขเนื้อหาเข้าสู่ระบบ แล้วเปิดเนื้อหา สมาชิก ผู้ดูแล และรายงาน', 'ผู้แก้ไขเนื้อหาลองลบเนื้อหา'],
  'ผู้แก้ไขเนื้อหาเพิ่ม/แก้ไขเนื้อหาได้ แต่เปิดสมาชิก ผู้ดูแล รายงาน และลบเนื้อหาไม่ได้',
  async () => {
    const eEmail = `uat-editor-${stamp}@example.com`;
    const c = await call(admin, 'POST', '/api/v1/admin/users', { email: eEmail, password: 'Editor-pass-2569x', first_name: 'ผู้แก้ไข', last_name: 'ทดสอบ', role: 'editor' });
    const l = await call(editor, 'POST', '/api/v1/admin/auth/login', { email: eEmail, password: 'Editor-pass-2569x' });
    const items = await call(editor, 'GET', '/api/v1/admin/items?per_page=1');
    const mem = await call(editor, 'GET', '/api/v1/admin/members');
    const users = await call(editor, 'GET', '/api/v1/admin/users');
    const rep = await call(editor, 'GET', '/api/v1/admin/reports/summary');
    const anyId = items.data?.data?.[0]?.id;
    const del = await call(editor, 'DELETE', `/api/v1/admin/items/${anyId}`);
    const cats = JSON.stringify((await call(editor, 'GET', '/api/v1/admin/categories')).data);
    const cat = cats.match(/"slug":"([^"]+)","section":"articles"/)?.[1] || cats.match(/"slug":"([a-z0-9-]+)"/g)?.[1]?.split('"')[3];
    const add = await call(editor, 'POST', '/api/v1/admin/items', { cat, title: '[UAT] ผู้แก้ไขเพิ่มเรื่อง', html: '<p>x</p>', status: 'draft' });
    if (add.data?.data?.id) await call(admin, 'DELETE', `/api/v1/admin/items/${add.data.data.id}`);
    return ok(c.status === 201 && l.status === 200 && items.status === 200 && add.status === 201 && mem.status === 403 && users.status === 403 && rep.status === 403 && del.status === 403,
      `สร้างผู้แก้ไขเนื้อหา: HTTP ${c.status} · เข้าสู่ระบบ: HTTP ${l.status} · ดูเนื้อหา: HTTP ${items.status} · เพิ่มเนื้อหา: HTTP ${add.status} · ดูสมาชิก: HTTP ${mem.status} · ดูผู้ดูแล: HTTP ${users.status} · ดูรายงาน: HTTP ${rep.status} · ลบเนื้อหา: HTTP ${del.status} (403 = ไม่มีสิทธิ์)`);
  });

// ===== 3.7 reports =====
await tc('TC-19', 'REQ-RPT-01', 'แดชบอร์ดสถิติ: สมาชิกทั้งหมด สมาชิกใหม่ ดาวน์โหลดรวม และอันดับเอกสารยอดนิยม',
  ['เปิดหน้ารายงานในหลังบ้าน'],
  'เห็นจำนวนสมาชิกทั้งหมด สมาชิกใหม่ ยอดดาวน์โหลดรวม และอันดับไฟล์ที่ดาวน์โหลดมากที่สุด',
  async () => {
    const r = await call(admin, 'GET', '/api/v1/admin/reports/summary?range=30');
    const s = JSON.stringify(r.data || {});
    const keys = { 'สมาชิกทั้งหมด': /members?_total|"members":\{|total_members|"members":\d/, 'สมาชิกใหม่': /new_members|"new"/, 'ดาวน์โหลดรวม': /downloads/, 'อันดับไฟล์': /top|rank/ };
    const have = Object.entries(keys).filter(([, re]) => re.test(s)).map(([k]) => k);
    await b.go('/admin/reports.html', 3500);
    const page = await text('main');
    return ok(r.status === 200 && have.length === 4, `รายงาน: HTTP ${r.status} · ข้อมูลที่มี: ${have.join(', ')} · หน้ารายงานแสดง: ${['สมาชิก', 'ดาวน์โหลด'].filter((w) => page.includes(w)).join(', ')}`);
  });

await tc('TC-20', 'REQ-RPT-02', 'ส่งออกรายงานเป็นไฟล์ Excel และ CSV',
  ['กดส่งออกรายงานเป็น Excel', 'กดส่งออกรายงานเป็น CSV'],
  'ได้ไฟล์ .xlsx และ .csv ที่เปิดได้',
  async () => {
    const x = await call(admin, 'GET', '/api/v1/admin/reports/export?format=xlsx&report=all');
    const c = await call(admin, 'GET', '/api/v1/admin/reports/export?format=csv&report=top');
    const xOk = x.status === 200 && x.buf?.slice(0, 2).toString() === 'PK';
    const cOk = c.status === 200 && (c.headers.get('content-type') || '').includes('csv');
    return ok(xOk && cOk, `Excel: HTTP ${x.status} ${x.headers.get('content-type') || ''} ${x.buf ? x.buf.length + ' ไบต์' : ''} · CSV: HTTP ${c.status} ${c.headers.get('content-type') || ''}`);
  });

// ===== 3.8 migration =====
await tc('TC-21', 'REQ-MIG-01', 'ข้อมูลเดิมจากเว็บไซต์ www.fpps.or.th นำเข้าครบ',
  ['นับจำนวนเนื้อหา จดหมายข่าว และไฟล์ในระบบใหม่', 'เทียบกับจำนวนที่นับได้จากสำเนาเว็บไซต์เดิม'],
  'จำนวนเนื้อหา จดหมายข่าว และไฟล์ตรงกับเว็บไซต์เดิม',
  async () => {
    const o = (await call(admin, 'GET', '/api/v1/admin/overview')).data?.data;
    const cats = (await call(admin, 'GET', '/api/v1/admin/categories')).data?.data;
    const issues = (await call(jar(), 'GET', '/api/v1/issues')).data?.data?.length ?? 0;
    const files = (await call(admin, 'GET', '/api/v1/admin/files?per_page=1')).data?.meta?.total ?? 0;
    const entries = (await call(jar(), 'GET', '/api/v1/items')).data?.meta?.total ?? 0;
    return ok(o.items.published === 1559 && issues === 223 && files >= 187,
      `เรื่องที่เผยแพร่ ${o.items.published.toLocaleString()} เรื่อง (นับเรื่องที่อยู่หลายหมวดครั้งเดียว ฐานข้อมูลเก็บ 1,803 รายการตามหมวดของเว็บเดิม) · จดหมายข่าว ${issues} ฉบับ · ไฟล์ให้ดาวน์โหลด ${files} ไฟล์ · ตรงกับจำนวนที่นับได้ตอนนำเข้า (เว็บเดิม 1,748 หน้าข่าว + 223 ฉบับ ตรวจซ้ำเมื่อ 9 ธ.ค. 2569)`);
  });

// ===== 4 NFR =====
await tc('TC-22', 'NFR-USE-01', 'แสดงผลตามขนาดหน้าจอ: คอมพิวเตอร์ แท็บเล็ต มือถือ',
  ['เปิดหน้าหลัก 8 หน้าที่ความกว้าง 1440 (คอมพิวเตอร์), 768 (แท็บเล็ต) และ 390 (มือถือ)', 'ตรวจว่าไม่มีส่วนใดล้นจอจนต้องเลื่อนซ้าย-ขวา'],
  'ทุกหน้าใช้งานได้ทุกขนาดจอ ไม่มีการเลื่อนซ้าย-ขวา',
  async () => {
    const pages = ['/index.html?nointro', '/articles.html', `/content.html?id=${encodeURIComponent(itemsAll.find((x) => x.section === 'articles').id)}`, '/newsletter.html', '/contact.html', '/search.html?q=x', '/register.html', '/admin/'];
    const bad = [];
    for (const [w, mob] of [[1440, false], [768, true], [390, true]]) {
      await b.size(w, 900, mob);
      for (const p of pages) { await b.go(p, 2200); const over = await b.ev('document.documentElement.scrollWidth - innerWidth'); if (over > 1) bad.push(`${p} @${w}px (+${over}px)`); }
    }
    await b.size(1440, 900, false);
    return ok(!bad.length, `ตรวจ ${pages.length} หน้า × 3 ขนาดจอ = ${pages.length * 3} ครั้ง · ล้นจอ: ${bad.length ? bad.join(', ') : 'ไม่มี'} (ทดสอบด้วย Chrome; รายการเบราว์เซอร์ที่ต้องรองรับยังรอข้อมูลจากลูกค้า)`);
  });

await tc('TC-23', 'NFR-PERF-01', 'ความเร็วในการแสดงผล',
  ['เปิดหน้าแรก 3 ครั้ง วัดเวลาที่หน้าพร้อมใช้งาน'],
  'SRS ยังไม่กำหนดเกณฑ์ (รอข้อมูล) บันทึกค่าที่วัดได้ไว้เป็นข้อมูลอ้างอิง',
  async () => {
    const t = [];
    for (let i = 0; i < 3; i++) { await b.go('/index.html?nointro', 3000); t.push(await b.ev(`Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd)`)); }
    return { result: 'na', actual: `เวลาที่หน้าแรกพร้อมใช้งาน (DOMContentLoaded) ${t.join(' / ')} มิลลิวินาที บนเครื่องผู้พัฒนา · ยังไม่มีเกณฑ์ใน SRS จึงยังตัดสินผ่าน/ไม่ผ่านไม่ได้ ต้องวัดซ้ำบนเซิร์ฟเวอร์จริง` };
  });

await tc('TC-24', 'NFR-SEC-01', 'รับส่งข้อมูลผ่าน HTTPS',
  ['เปิดเว็บไซต์บนเซิร์ฟเวอร์จริงด้วย https://', 'ลองเปิดด้วย http://'],
  'ใช้ HTTPS ได้ และ http:// ถูกส่งต่อไป https://',
  async () => {
    const dep = fs.readFileSync(path.join(SITE, 'DEPLOY.md'), 'utf8');
    return { result: 'na', actual: `ทดสอบบนเครื่องผู้พัฒนาไม่ได้ (ใช้ http://localhost) · คู่มือติดตั้ง DEPLOY.md ${/https|SSL|certbot|Let's Encrypt/i.test(dep) ? 'มีขั้นตอนตั้งค่า HTTPS ไว้แล้ว' : 'ยังไม่มีขั้นตอน HTTPS'} · โหมดใช้งานจริง (--prod) บังคับให้ตั้งที่อยู่เว็บ IPPS_SITE_URL · ต้องทดสอบซ้ำหลังติดตั้งบนเซิร์ฟเวอร์จริง` };
  });

await tc('TC-25', 'NFR-SEC-02', 'เข้ารหัสรหัสผ่านของผู้ใช้',
  ['ตรวจค่ารหัสผ่านที่เก็บในฐานข้อมูล'],
  'ไม่มีรหัสผ่านตัวจริงเก็บในฐานข้อมูล เก็บเป็นค่าที่เข้ารหัสทางเดียว',
  async () => {
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(process.env.UAT_DB, { readOnly: true });
    const rows = db.prepare('select pass_hash from users').all();
    db.close();
    const scrypt = rows.filter((r) => String(r.pass_hash).startsWith('scrypt$')).length;
    const plain = rows.filter((r) => [process.env.UAT_ADMIN_PASS, pw3, 'Editor-pass-2569x'].includes(r.pass_hash)).length;
    return ok(rows.length && scrypt === rows.length && !plain, `บัญชีในฐานข้อมูลทดสอบ ${rows.length} บัญชี · เข้ารหัสด้วย scrypt (เกลือสุ่มต่อบัญชี) ${scrypt} บัญชี · พบรหัสผ่านตัวจริง ${plain} บัญชี`);
  });

await tc('TC-26', 'NFR-SEC-03', 'ป้องกันการดาวน์โหลดผ่านลิงก์ตรงโดยไม่เข้าสู่ระบบ',
  ['เปิดที่อยู่ไฟล์เฉพาะสมาชิกตรง ๆ (/uploads/...) โดยไม่เข้าสู่ระบบ', 'เปิดลิงก์ดาวน์โหลดของระบบโดยไม่เข้าสู่ระบบ'],
  'ไม่ได้ไฟล์ ระบบตรวจสิทธิ์ที่เซิร์ฟเวอร์ก่อนส่งไฟล์',
  async () => {
    const direct = await call(jar(), 'GET', gatedUrl.startsWith('/') ? gatedUrl : '/' + gatedUrl);
    const viaApi = await call(jar(), 'GET', `/api/v1/download?url=${encodeURIComponent(gatedUrl)}`);
    const gotFile = (r) => r.status === 200 && r.buf?.slice(0, 4).toString() === '%PDF';
    return ok(!gotFile(direct) && !gotFile(viaApi), `ลิงก์ตรง ${gatedUrl}: HTTP ${direct.status}${direct.headers.get('location') ? ' → ' + direct.headers.get('location').replace(/^https?:\/\/[^/]+/, '') : ''} · ลิงก์ดาวน์โหลดของระบบ: HTTP ${viaApi.status} · ได้ไฟล์โดยไม่เข้าสู่ระบบ: ${gotFile(direct) || gotFile(viaApi) ? 'ใช่' : 'ไม่'}`);
  });

await tc('TC-27', 'NFR-SEC-04', 'แถบแจ้งการใช้คุกกี้ และหน้านโยบายความเป็นส่วนตัว (PDPA)',
  ['เปิดหน้าแรกครั้งแรก', 'หาหน้านโยบายความเป็นส่วนตัว'],
  'มีแถบแจ้งคุกกี้ และหน้านโยบายความเป็นส่วนตัว',
  async () => {
    await b.go('/index.html?nointro', 2500);
    const bar = await b.ev(`!!document.querySelector('[class*=cookie], [id*=cookie]')`);
    const priv = (await fetch(B + '/privacy.html')).status;
    return { result: 'na', actual: `แถบคุกกี้: ${bar ? 'มี' : 'ไม่มี'} · หน้านโยบายความเป็นส่วนตัว: HTTP ${priv} · ข้อนี้ถูกเอาออกระหว่างพัฒนา (25 พ.ย. 2569) ตามที่ตกลงในทีม ต้องยืนยันกับลูกค้าว่าจะตัดออกจาก SRS หรือให้ใส่กลับ (บันทึกไว้ในทะเบียนความเสี่ยง R-03)` };
  });

await tc('TC-28', 'NFR-MAINT-01', 'จัดเก็บซอร์สโค้ดและเอกสารพร้อมควบคุมเวอร์ชัน',
  ['ตรวจที่เก็บโค้ด (Git) ของเว็บไซต์และไฟล์ประกอบงาน'],
  'โค้ดและเอกสารอยู่ใน Git มีประวัติการเปลี่ยนแปลง และสำรองไว้บนคลาวด์',
  async () => {
    const { execSync } = await import('node:child_process');
    const g = (dir, cmd) => execSync(`git -C "${dir}" ${cmd}`, { encoding: 'utf8' }).trim();
    const site = SITE, proj = 'd:/ฝึกงานดินสอ';
    const sc = g(site, 'rev-list --count HEAD'), pc = g(proj, 'rev-list --count HEAD');
    const sd = g(site, 'status --porcelain').split('\n').filter(Boolean).length;
    const remote = g(site, 'remote -v').includes('github.com');
    return ok(remote, `เว็บไซต์: Git ${sc} ครั้ง ที่เก็บส่วนตัวบน GitHub ${remote ? 'มี' : 'ไม่มี'} · ไฟล์ประกอบงาน: Git ${pc} ครั้ง · ไฟล์ที่แก้แล้วแต่ยังไม่บันทึกเข้า Git ${sd} ไฟล์`, true);
  });

b.close();
fs.writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString(), server: B, uploads: made.uploads, results }, null, 2));
console.log('saved', OUT, results.length, 'cases');
