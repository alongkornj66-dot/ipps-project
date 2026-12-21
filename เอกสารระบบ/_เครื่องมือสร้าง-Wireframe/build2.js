// Builds the Word file: every screen (desktop + phone wireframe), the component chapter (real screenshots), flows and data.
// usage: node build2.js <out.docx>   (DOCFONT env picks the font; default TH Sarabun New)
const fs = require('fs');
const path = require('path');
const d = require('docx');
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  AlignmentType, HeadingLevel, Header, Footer, PageNumber, TableOfContents, ExternalHyperlink, VerticalAlign,
  Bookmark, PageReference, PositionalTab, PositionalTabAlignment, PositionalTabRelativeTo, PositionalTabLeader, TableLayoutType } = d;

const DIR = __dirname;
const OUT = process.argv[2];
const URL_ART = 'https://claude.ai/artifact/K3PEEazYtztycJ8hmaAVym';
const URL_SITE = 'https://ipps-website-ivory.vercel.app';
const D = JSON.parse(fs.readFileSync(path.join(DIR, 'data.json'), 'utf8'));
const COMPS = require('./comps-text.js');
const CSZ = JSON.parse(fs.readFileSync(path.join(DIR, 'comps.json'), 'utf8'));
const FOUND = JSON.parse(fs.readFileSync(path.join(DIR, 'foundin.json'), 'utf8'));
const FONT = process.env.DOCFONT || 'TH Sarabun New';
const SZ = 32; // 16 pt
const TW = 9746; // A4 text width, 0.75" side margins (DXA)
const PX = 650; // same width in px (15 DXA = 1 px)
const PAGE_H = 975; // usable height of one page in px (estimate used to place images)
const INDIGO = '141C48', PRI = '2D378C', SUN = 'F7941D', SOFT = 'EEF0FA', SOFT2 = 'F6F7FB', LINE = 'C9CFE3', GREY = '5A6380', GREEN = '138A3F', RED = 'C63A4B';

// ---------- helpers ----------
const r = (text, o = {}) => new TextRun({ text, font: FONT, size: SZ, ...o });
const P = (kids, o = {}) => new Paragraph({ children: (Array.isArray(kids) ? kids : [kids]).map((k) => (typeof k === 'string' ? r(k) : k)), spacing: { after: 120 }, ...o });
const H = (level, kids, o = {}) => new Paragraph({ heading: level, children: (Array.isArray(kids) ? kids : [kids]).map((k) => (typeof k === 'string' ? new TextRun({ text: k, font: FONT }) : k)), ...o });
const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NOB = { top: NONE, bottom: NONE, left: NONE, right: NONE };
const line = (c = LINE, s = 4) => ({ style: BorderStyle.SINGLE, size: s, color: c });
const BOX = { top: line(), bottom: line(), left: line(), right: line() };
const fill = (c) => (c ? { type: ShadingType.CLEAR, color: 'auto', fill: c } : undefined);
const para = (c, o = {}) => (c instanceof Paragraph || c instanceof Table ? c : new Paragraph({ children: [typeof c === 'string' ? r(c, o.run || {}) : c], alignment: o.align, spacing: { after: 0 }, keepNext: o.keepNext }));
const cell = (content, w, o = {}) => new TableCell({
  width: { size: w, type: WidthType.DXA }, borders: o.borders || BOX, columnSpan: o.span,
  margins: { top: o.pad ?? 50, bottom: o.pad ?? 50, left: 110, right: 110 },
  verticalAlign: o.va || VerticalAlign.TOP, shading: fill(o.fill),
  children: (Array.isArray(content) ? content : [content]).map((c) => para(c, o)),
});
const table = (cols, rows, o = {}) => new Table({
  width: { size: cols.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: cols, layout: TableLayoutType.FIXED,
  rows: rows.map((row, i) => new TableRow({ tableHeader: i === 0 && o.head, cantSplit: o.split ? false : true,
    children: row.map((c, j) => cell(c, cols[j], i === 0 && o.head ? { fill: INDIGO, run: { bold: true, color: 'FFFFFF' } } : (o.cellOpt ? o.cellOpt(i, j) : {}))) })),
});
const pngSize = (file) => { const b = fs.readFileSync(path.join(DIR, 'img', file)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
const img = (file, wPx, hPx) => new ImageRun({ type: file.endsWith('.jpg') ? 'jpg' : 'png', data: fs.readFileSync(path.join(DIR, 'img', file)), transformation: { width: Math.round(wPx), height: Math.round(hPx) } });
const fit = (size, maxW, maxH) => { let w = maxW, h = maxW * size.h / size.w; if (h > maxH) { h = maxH; w = maxH * size.w / size.h; } return { w: Math.round(w), h: Math.round(h) }; };
const imgP = (file, wh, o = {}) => new Paragraph({ children: [img(file, wh.w, wh.h)], alignment: o.align ?? AlignmentType.CENTER, spacing: { before: o.before ?? 0, after: o.after ?? 0 }, keepNext: o.keepNext, pageBreakBefore: o.pageBreakBefore });
const caption = (t, o = {}) => P(r(t, { size: 28, color: GREY }), { alignment: AlignmentType.CENTER, spacing: { before: 60, after: o.after ?? 160 } });
const label = (t, o = {}) => P([r('■ ', { color: SUN, size: 24 }), r(t, { bold: true, color: PRI })], { spacing: { before: o.before ?? 140, after: 60 }, keepNext: true, pageBreakBefore: o.pageBreakBefore });
const bullets = (arr) => arr.map((t) => new Paragraph({ children: Array.isArray(t) ? t : [r(t)], numbering: { reference: 'dot', level: 0 }, spacing: { after: 40 } }));
// rough height of text in px: TH Sarabun 16 pt ≈ 6.6 px per character, 27 px per line
const textH = (t, wPx) => Math.max(1, Math.ceil((t.length * 6.6) / Math.max(80, wPx - 20))) * 27;

const LN = D.LN;
const PG = Object.fromEntries(D.P.map((x) => [x[0], x]));
const code = {}; const order = [];
let ws = 0, wa = 0;
D.SITE_GROUPS.forEach(([, ids]) => ids.forEach((id) => { code[id] = 'W' + String(++ws).padStart(2, '0'); order.push(id); }));
D.ADMIN_GROUPS.forEach(([, ids]) => ids.forEach((id) => { code[id] = 'A' + String(++wa).padStart(2, '0'); order.push(id); }));
const bm = (id) => 'scr_' + id.replace(/[^a-z0-9]/gi, '_');
const cleanFound = (s) => (s || '').replace(/^พบใน\s*/, '').replace(/^\d+ หน้า:\s*/, '').replace(/\s*\(ตัวอย่าง:[^)]*\)/g, '').replace(/\s*\(ค้นคำว่า[^)]*\)/g, '').replace(/\s*\(ก่อนเข้าเว็บไซต์\)/g, '').replace(/\s*\(ผลงานปีที่ผ่านมา\)/g, '').replace(/^ทุกหน้า/, 'ทุกหน้า');

const kids = [];
// ================= cover =================
kids.push(new Paragraph({ children: [img('logo.png', 355 * 0.8, 52 * 0.8)], spacing: { before: 400, after: 900 } }));
kids.push(new Table({
  width: { size: TW, type: WidthType.DXA }, columnWidths: [TW], layout: TableLayoutType.FIXED,
  rows: [new TableRow({ children: [new TableCell({
    width: { size: TW, type: WidthType.DXA }, borders: { top: NONE, bottom: line(SUN, 36), left: NONE, right: NONE }, shading: fill(INDIGO),
    margins: { top: 500, bottom: 500, left: 500, right: 500 },
    children: [
      P(r('เอกสารระบบ  ·  SYSTEM DOCUMENT', { size: 30, bold: true, color: SUN }), { spacing: { after: 160 } }),
      P(r('Wireframe และคำอธิบายระบบ', { size: 72, bold: true, color: 'FFFFFF' }), { spacing: { after: 0 } }),
      P(r('เว็บไซต์สถาบันนโยบายศึกษา (IPPS)', { size: 48, bold: true, color: 'DCE0F5' }), { spacing: { after: 200 } }),
      P(r('โครงหน้าจอทุกหน้า แบบคอมและมือถือ · องค์ประกอบของหน้าเว็บ · ขั้นตอนการทำงาน · สิทธิ์ผู้ใช้ · ข้อมูลและการติดตั้ง', { color: 'DCE0F5' }), { spacing: { after: 0 } }),
    ],
  })] })],
}));
kids.push(P('', { spacing: { after: 500 } }));
const coverInfo = [
  ['โครงการ', 'พัฒนาเว็บไซต์ใหม่ของสถาบันนโยบายศึกษา พร้อมระบบสมาชิกและระบบหลังบ้าน'],
  ['ลูกค้า', 'สถาบันนโยบายศึกษา (Institute of Public Policy Studies)'],
  ['จัดทำโดย', 'บริษัท ดินสอ แอดเวอร์ไทซิ่ง จำกัด'],
  ['ประเภทเอกสาร', 'Wireframe และคำอธิบายระบบ'],
  ['ฉบับวันที่', '8 ธันวาคม 2569'],
];
kids.push(table([2300, TW - 2300], coverInfo.map(([a, b]) => [a, b]), {
  cellOpt: (i, j) => ({ borders: { top: NONE, left: NONE, right: NONE, bottom: line('DDE1EE') }, pad: 70, run: j === 0 ? { bold: true, color: GREY } : {} }),
}));
kids.push(P('', { spacing: { after: 400 } }));
const nComp = COMPS.reduce((n, g) => n + g[2].length, 0);
kids.push(table([TW / 4, TW / 4, TW / 4, TW / 4].map(Math.round), [
  [`${ws}`, `${wa}`, `${nComp}`, `${D.F.length}`].map((t) => P(r(t, { size: 52, bold: true, color: PRI }), { alignment: AlignmentType.CENTER, spacing: { after: 0 } })),
  ['หน้าจอเว็บไซต์', 'หน้าจอหลังบ้าน', 'องค์ประกอบ', 'ขั้นตอนการทำงาน'].map((t) => P(r(t, { size: 28, color: GREY }), { alignment: AlignmentType.CENTER, spacing: { after: 0 } })),
], { cellOpt: (i, j) => ({ fill: SOFT, borders: { top: NONE, bottom: NONE, left: j ? line('FFFFFF', 24) : NONE, right: NONE }, pad: 40 }) }));

// ================= contents =================
kids.push(P(r('สารบัญ', { size: 48, bold: true, color: INDIGO }), { pageBreakBefore: true, spacing: { after: 160 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: SUN, space: 4 } } }));
kids.push(new TableOfContents('สารบัญ', { hyperlink: true, headingStyleRange: '1-2' }));

// ================= 1 overview =================
kids.push(H(HeadingLevel.HEADING_1, '1. ภาพรวมระบบ', { pageBreakBefore: true }));
kids.push(H(HeadingLevel.HEADING_2, '1.1 ระบบทำอะไร'));
kids.push(P('เว็บไซต์ใหม่ของสถาบันนโยบายศึกษา แทนเว็บเดิม www.fpps.or.th ระบบมี 3 ส่วนที่ทำงานบนโปรแกรมเดียว (Node.js) และเก็บข้อมูลในฐานข้อมูล SQLite ไฟล์เดียว'));
kids.push(...bullets([
  [r('หน้าเว็บสำหรับผู้เข้าชม: ', { bold: true }), r('อ่านเนื้อหาทั้งหมดที่ย้ายมาจากเว็บเดิม 1,803 รายการ (1,559 เรื่องไม่ซ้ำ) ค้นหา ดูวิดีโอ ส่งข้อความ และทำแบบประเมิน')],
  [r('ระบบสมาชิก: ', { bold: true }), r('สมัครฟรีและยืนยันอีเมล เพื่อดาวน์โหลดเอกสารและอ่าน e-Book ที่ตั้งเป็น "เฉพาะสมาชิก"')],
  [r('ระบบหลังบ้าน (/admin/): ', { bold: true }), r('เจ้าหน้าที่เพิ่มและแก้เนื้อหา ตั้งสิทธิ์ไฟล์ ดูแลสมาชิก ตอบข้อความ และออกรายงานเป็น Excel')],
]));
kids.push(P('ทุกคำขอข้อมูลผ่าน API ที่ /api/v1 ซึ่งตรวจสิทธิ์ของผู้ใช้ทุกครั้ง', { spacing: { before: 80, after: 120 } }));
kids.push(label('ผังระบบ', { before: 60 }));
kids.push(imgP('diagram.png', fit(D.sizes.diagram, PX, 400)));
kids.push(caption('ทุกคำขอ รวมถึงไฟล์ใน uploads/ ต้องผ่านโปรแกรม server.mjs เพื่อให้ไฟล์ "เฉพาะสมาชิก" ถูกตรวจสิทธิ์ก่อนส่ง (NFR-SEC-03)'));
const linkRow = (name, url, note) => [P(r(name, { bold: true, color: PRI }), { spacing: { after: 0 } }),
  [P([new ExternalHyperlink({ link: url, children: [r(url, { style: 'Hyperlink', color: PRI, underline: {} })] })], { spacing: { after: 0 } }),
    P(r(note, { size: 28, color: GREY }), { spacing: { after: 0 } })]];
kids.push(table([2400, TW - 2400], [
  linkRow('Wireframe ออนไลน์', URL_ART, 'เปิดดู wireframe แบบกดเลือกหน้า สลับแบบคอม / มือถือ และดูขั้นตอนการทำงานแบบโต้ตอบได้'),
  linkRow('เว็บไซต์ตัวอย่าง', URL_SITE, 'หน้าเว็บจริงสำหรับดูและทดลองใช้ (เฉพาะหน้าเว็บ ยังไม่มีระบบสมาชิกและหลังบ้าน) ภาพหน้าจอในเอกสารนี้ถ่ายจากเว็บชุดเดียวกัน'),
], { cellOpt: () => ({ fill: SOFT2, va: VerticalAlign.CENTER, pad: 70 }) }));

kids.push(H(HeadingLevel.HEADING_2, '1.2 วิธีอ่านเอกสารนี้', { pageBreakBefore: true }));
kids.push(P('เอกสารนี้แบ่งเป็นสองส่วนใหญ่: บทที่ 1–3 อธิบายภาพรวม ผู้ใช้ และผังเว็บไซต์ บทที่ 4–6 แสดงหน้าจอทุกหน้าและองค์ประกอบที่ใช้สร้างหน้า บทที่ 7–10 อธิบายขั้นตอนการทำงาน ข้อมูล การติดตั้ง และเรื่องที่รอยืนยัน'));
const badge = (t, bg, fg = '1A1200') => P(r(` ${t} `, { bold: true, color: fg, shading: { type: ShadingType.CLEAR, color: 'auto', fill: bg } }), { alignment: AlignmentType.CENTER, spacing: { after: 0 } });
kids.push(table([1900, TW - 1900], [
  ['สัญลักษณ์', 'ความหมาย'],
  [badge('W01', SOFT, PRI), 'รหัสหน้าจอ: W = หน้าเว็บฝั่งผู้เข้าชม (W01–W' + ws + ') A = หน้าจอหลังบ้าน (A01–A' + String(wa).padStart(2, '0') + ') C = องค์ประกอบ (C01–C' + nComp + ') ใช้อ้างถึงในตารางขั้นตอนการทำงาน'],
  [badge('1', SUN), 'ตัวเลขสีส้มบน wireframe ตรงกับข้อในตาราง "คำอธิบายตามเลขบนภาพ" ของหน้านั้น'],
  [badge('A', '8A94AD', 'FFFFFF'), 'ตัวอักษรสีเทาคือส่วนที่ทุกหน้ามีเหมือนกัน อธิบายครั้งเดียวในหัวข้อ 4.1 (หน้าเว็บ) และ 5.1 (หลังบ้าน)'],
  [badge('แถบสีเข้ม', INDIGO, 'FFFFFF'), 'แถบสีน้ำเงินครามของเว็บ เช่น แถบเมนู ส่วนท้าย และเมนูซ้ายหลังบ้าน'],
  [badge('กล่องกากบาท', 'E7E9F0', GREY), 'ตำแหน่งรูป ขนาดใน wireframe เป็นสัดส่วนโดยประมาณ ไม่ใช่ขนาดจริง ขนาดจริงดูได้จากภาพในบทที่ 6'],
  [badge('แบบคอม / มือถือ', SOFT2, PRI), 'แต่ละหน้าจอมีภาพจอกว้าง 1440px และจอมือถือ 390px บนมือถือส่วนต่าง ๆ เรียงเป็นแถวเดียวจากบนลงล่าง'],
], { head: true, cellOpt: (i, j) => ({ va: VerticalAlign.CENTER, fill: j === 0 ? SOFT2 : undefined }) }));
kids.push(label('ที่มาของข้อมูล'));
kids.push(P('ข้อมูลทั้งหมดมาจากโค้ดของเว็บ (README.md, DEPLOY.md, โฟลเดอร์ server/) และไฟล์ออกแบบในโฟลเดอร์ ดีไซน์-Figma ภาพองค์ประกอบในบทที่ 6 ถ่ายจากเว็บที่รันจริงด้วยข้อมูลที่ย้ายมาจากเว็บเดิม รายละเอียดขนาด สี และระยะของทุกองค์ประกอบอยู่ในไฟล์ ดีไซน์-Figma/02-ส่วนประกอบ.md'));

// ================= 2 roles =================
kids.push(H(HeadingLevel.HEADING_1, '2. ผู้ใช้และสิทธิ์', { pageBreakBefore: true }));
kids.push(P('สิทธิ์ตรวจที่เซิร์ฟเวอร์ทุกครั้ง ไม่ใช่แค่ซ่อนปุ่มบนหน้าจอ ถ้าบัญชีไม่มีสิทธิ์ API จะตอบ "บัญชีนี้ไม่มีสิทธิ์ทำรายการนี้" และเมนูหลังบ้านที่ไม่มีสิทธิ์จะไม่แสดง'));
kids.push(H(HeadingLevel.HEADING_2, '2.1 กลุ่มผู้ใช้'));
kids.push(table([2700, TW - 2700], [
  ['กลุ่มผู้ใช้', 'ทำอะไรได้'],
  ['ผู้เข้าชม', 'ไม่ต้องเข้าสู่ระบบ อ่านทุกเรื่อง ค้นหา ดูวิดีโอ ดาวน์โหลดไฟล์ที่ตั้งเป็น "ทุกคน" ส่งข้อความ ทำแบบประเมิน'],
  ['สมาชิก', 'สมัครฟรีและยืนยันอีเมล ได้เพิ่ม: ดาวน์โหลดและอ่าน e-Book ไฟล์ "เฉพาะสมาชิก" ดูประวัติดาวน์โหลด แก้โปรไฟล์'],
  ['ผู้แก้ไขเนื้อหา (editor)', 'เจ้าหน้าที่ฝ่ายเนื้อหา: เพิ่ม แก้ และเผยแพร่เรื่อง อัปโหลดรูปและไฟล์ ตั้งสิทธิ์ไฟล์'],
  ['ผู้ดูแลระบบสูงสุด (admin)', 'ทุกอย่างของ editor และลบ / กู้คืน หน้าเกี่ยวกับเรา วิดีโอ สมาชิก กล่องข้อความ รายงาน บัญชีผู้ดูแล อีเมลระบบ บันทึกการใช้งาน'],
], { head: true, cellOpt: (i, j) => (j === 0 ? { fill: SOFT2, run: { bold: true } } : {}) }));
const yes = (t) => P(r(t, { bold: t.startsWith('ได้'), color: t.startsWith('ได้') ? GREEN : GREY }), { alignment: AlignmentType.CENTER, spacing: { after: 0 } });
kids.push(H(HeadingLevel.HEADING_2, '2.2 สิทธิ์บนหน้าเว็บ'));
kids.push(table([TW - 3600, 1800, 1800], [
  ['สิ่งที่ทำ', 'ผู้เข้าชม', 'สมาชิก'],
  ...[['อ่านเนื้อหา ค้นหา ดูวิดีโอ ฟังรายการวิทยุ', 'ได้', 'ได้'], ['ดาวน์โหลด / อ่าน e-Book ไฟล์ที่ตั้งเป็น "ทุกคน"', 'ได้', 'ได้'], ['ดาวน์โหลด / อ่าน e-Book ไฟล์ "เฉพาะสมาชิก"', 'ต้องเข้าสู่ระบบ', 'ได้'], ['ส่งข้อความติดต่อ / แบบประเมิน', 'ได้', 'ได้'], ['โปรไฟล์ เปลี่ยนรหัสผ่าน ประวัติดาวน์โหลด', '–', 'ได้']]
    .map(([a, b, c]) => [a, yes(b), yes(c)]),
], { head: true }));
kids.push(H(HeadingLevel.HEADING_2, '2.3 สิทธิ์ในระบบหลังบ้าน'));
kids.push(table([TW - 3600, 1800, 1800], [
  ['สิ่งที่ทำ', 'editor', 'admin'],
  ...[['ดูภาพรวม เนื้อหาทั้งหมด', 'ได้', 'ได้'], ['เพิ่ม / แก้เนื้อหา อัปโหลดรูปและไฟล์', 'ได้', 'ได้'], ['เผยแพร่เรื่อง', 'ได้ *', 'ได้'], ['ตั้งไฟล์ "เฉพาะสมาชิก / ทุกคน"', 'ได้', 'ได้'], ['ลบเรื่อง ถังขยะ กู้คืน', '–', 'ได้'], ['หน้าเกี่ยวกับเรา วิดีโอ', '–', 'ได้'], ['สมาชิก กล่องข้อความ รายงาน', '–', 'ได้'], ['ผู้ดูแลระบบ อีเมลระบบ บันทึกการใช้งาน', '–', 'ได้'], ['บัญชีของฉัน (เปลี่ยนรหัสผ่าน)', 'ได้', 'ได้']]
    .map(([a, b, c]) => [a, yes(b), yes(c)]),
], { head: true }));
kids.push(P(r('* ปิดได้ด้วยค่า IPPS_EDITOR_CAN_PUBLISH=0 แล้ว editor จะบันทึกได้แค่ฉบับร่าง รอ admin เผยแพร่ (รอลูกค้ายืนยัน)', { size: 28, color: GREY }), { spacing: { before: 80 } }));

// ================= 3 sitemap + screen list =================
kids.push(H(HeadingLevel.HEADING_1, '3. ผังเว็บไซต์และรายการหน้าจอ', { pageBreakBefore: true }));
kids.push(P('เมนูตามผังเว็บไซต์ใน SRS (REQ-MENU-01…05) ที่อยู่หน้าเว็บสั้นเหมือนเดิม เช่น /about.html ตัวเลขในวงเล็บคือจำนวนเรื่องในหมวด'));
kids.push(H(HeadingLevel.HEADING_2, '3.1 เมนูหน้าเว็บ'));
kids.push(table([2100, TW - 2100 - 1500, 1500], [
  ['กลุ่มเมนู', 'เมนูย่อย / หน้า', 'หน้าจอ'],
  ...D.TREE.map(([g, ls]) => [g, ls.map(([t]) => t).join('  ·  '), [...new Set(ls.map(([, id]) => code[id]))].join(' ')]),
], { head: true, cellOpt: (i, j) => (j === 0 ? { fill: SOFT2, run: { bold: true } } : j === 2 ? { run: { color: PRI, bold: true } } : {}) }));
kids.push(H(HeadingLevel.HEADING_2, '3.2 เมนูหลังบ้าน'));
kids.push(table([2100, TW - 2100], [
  ['กลุ่มเมนู', 'หน้าจอ'],
  ...D.ADMIN_GROUPS.map(([g, ids]) => [g, ids.map((id) => `${code[id]} ${PG[id][2]}`).join('  ·  ')]),
], { head: true, cellOpt: (i, j) => (j === 0 ? { fill: SOFT2, run: { bold: true } } : {}) }));
kids.push(H(HeadingLevel.HEADING_2, '3.3 รายการหน้าจอทั้งหมด', { pageBreakBefore: true }));
kids.push(P('หน้าจอทั้ง ' + (ws + wa) + ' หน้าจอเรียงตามเมนู ตัวเลขด้านขวาคือเลขหน้าในเอกสารนี้ที่มี wireframe ของหน้าจอนั้น'));
{
  const half = Math.ceil(order.length / 2);
  const cw = [760, 3133, 780];
  const cols = [...cw, 300, ...cw];
  const one = (id) => id ? [P(r(code[id], { bold: true, color: PRI }), { spacing: { after: 0 } }), P([r(PG[id][2] + ' '), r((PG[id][2] + PG[id][3]).length <= 30 ? PG[id][3] : '', { size: 26, color: GREY })], { spacing: { after: 0 } }), P([new PageReference(bm(id))], { alignment: AlignmentType.RIGHT, spacing: { after: 0 } })] : ['', '', ''];
  const rows = [['รหัส', 'หน้าจอ', 'หน้า', '', 'รหัส', 'หน้าจอ', 'หน้า']];
  for (let i = 0; i < half; i++) rows.push([...one(order[i]), '', ...one(order[i + half])]);
  kids.push(table(cols, rows, { head: false, cellOpt: (i, j) => ({ borders: j === 3 ? NOB : { top: NONE, left: NONE, right: NONE, bottom: line('DDE1EE') }, fill: i === 0 && j !== 3 ? INDIGO : undefined, run: i === 0 ? { bold: true, color: 'FFFFFF' } : {}, pad: 30 }) }));
}

// ================= 4 + 5 wireframes =================
const notesTable = (notes, w, shared) => table([620, w - 620], Object.entries(notes).map(([n, t]) => [
  P(r(n, { bold: true, color: shared ? 'FFFFFF' : '1A1200' }), { alignment: AlignmentType.CENTER, spacing: { after: 0 } }), t,
]), { split: true, cellOpt: (i, j) => (j === 0 ? { fill: shared ? '8A94AD' : SUN, va: VerticalAlign.CENTER } : {}) });
const notesH = (notes, wPx) => Object.values(notes).reduce((a, t) => a + textH(t, wPx - 41) + 8, 0);

const screen = (id, first) => {
  const [, , name, url, who, req, purpose, , notes] = PG[id];
  const out = [];
  out.push(H(HeadingLevel.HEADING_3, [new Bookmark({ id: bm(id), children: [new TextRun({ text: code[id] + '  ', font: FONT, color: SUN })] }), new TextRun({ text: name, font: FONT })], { pageBreakBefore: !first }));
  const info1 = [r('ที่อยู่  ', { bold: true, color: PRI }), r(url), r('     ใครเข้าได้  ', { bold: true, color: PRI }), r(who), r('     ข้อกำหนด  ', { bold: true, color: PRI }), r(req)];
  out.push(table([TW], [[[P(info1, { spacing: { after: 20 } }), P([r('หน้าที่  ', { bold: true, color: PRI }), r(purpose)], { spacing: { after: 0 } })]]], { cellOpt: () => ({ fill: SOFT2, borders: { top: NONE, bottom: NONE, right: NONE, left: line(SUN, 24) }, pad: 70 }) }));
  let used = (first ? 48 : 0) + 45 + 18 + 25 * (Math.ceil(((url + who + req).length + 30) * 6.6 / 620) + Math.ceil((purpose.length + 8) * 6.6 / 620)) + 34;
  out.push(label('แบบคอม (จอกว้าง 1440px)'));
  const whole = fit(D.sizes[id], PX, PAGE_H - used - 8);
  if (whole.w < 420 && D.sizes[id + '-d1']) {
    const a = fit(D.sizes[id + '-d1'], PX, PAGE_H - used - 8);
    out.push(imgP(`wf-${id}-d1.png`, a));
    const b = fit(D.sizes[id + '-d2'], PX, PAGE_H - 40);
    out.push(caption('แบบคอม (ต่อ) ครึ่งล่างของหน้า', { after: 40 }));
    out.push(imgP(`wf-${id}-d2.png`, b));
    used = 40 + b.h + 10;
  } else {
    let dsk = whole;
    const ms = D.sizes[id + '-m'];
    if (ms && !D.sizes[id + '-m1']) {
      const rem0 = PAGE_H - used - whole.h - 10 - 40;
      const fitsNow = fit(ms, 300, rem0).w >= 170 && notesH(notes, PX - fit(ms, 300, rem0).w - 30) <= rem0 + 40;
      if (!fitsNow) { // try a smaller desktop image with a phone 190px wide next to the notes
        const phH = 190 * ms.h / ms.w;
        const dh = PAGE_H - used - 10 - 40 - phH;
        const cand = fit(D.sizes[id], PX, dh);
        if (cand.w >= 470 && notesH(notes, PX - 190 - 30) <= phH + 40) dsk = cand;
      }
    }
    out.push(imgP(`wf-${id}.png`, dsk));
    used += dsk.h + 10;
  }
  // phone view + notes
  const rem = PAGE_H - used - 40;
  if (D.sizes[id + '-m1']) {
    const s1 = D.sizes[id + '-m1'], s2 = D.sizes[id + '-m2'];
    const nh = notesH(notes, PX) + 40;
    let maxH = rem - nh, newPage = false;
    if (maxH < 450) { newPage = true; maxH = PAGE_H - 45 - nh; if (maxH < 450) maxH = PAGE_H - 45; }
    const a = fit(s1, 300, maxH), b = fit(s2, 300, maxH);
    out.push(label('แบบมือถือ (จอกว้าง 390px) แบ่งเป็นสองช่วง อ่านจากซ้ายไปขวา', { pageBreakBefore: newPage }));
    out.push(table([TW / 2, TW / 2].map(Math.round), [[imgP(`wf-${id}-m1.png`, a), imgP(`wf-${id}-m2.png`, b)]], { cellOpt: () => ({ borders: NOB, pad: 0 }) }));
    out.push(label('คำอธิบายตามเลขบนภาพ'));
    out.push(notesTable(notes, TW));
  } else {
    const ms = D.sizes[id + '-m'];
    let ph = fit(ms, 300, rem);
    let newPage = false;
    if (ph.w < 170 || notesH(notes, PX - ph.w - 30) > rem + 40) { newPage = true; ph = fit(ms, 300, PAGE_H - 45); }
    const left = ph.w * 15 + 300;
    out.push(label('แบบมือถือ (จอกว้าง 390px) และคำอธิบายตามเลขบนภาพ', { pageBreakBefore: newPage }));
    out.push(table([left, TW - left], [[imgP(`wf-${id}-m.png`, ph), notesTable(notes, TW - left - 220)]], { split: true, cellOpt: () => ({ borders: NOB, pad: 0 }) }));
  }
  return out;
};
const chapter = (no, title, intro, sharedTitle, shared, groups) => {
  kids.push(H(HeadingLevel.HEADING_1, `${no}. ${title}`, { pageBreakBefore: true }));
  intro.forEach((t) => kids.push(P(t)));
  kids.push(H(HeadingLevel.HEADING_2, `${no}.1 ${sharedTitle}`));
  kids.push(notesTable(shared, TW, true));
  groups.forEach(([g, ids], k) => {
    kids.push(H(HeadingLevel.HEADING_2, `${no}.${k + 2} ${g}`, { pageBreakBefore: true }));
    ids.forEach((id, i) => kids.push(...screen(id, i === 0)));
  });
};
chapter(4, 'Wireframe หน้าเว็บ (ผู้เข้าชมและสมาชิก)', [
  'หน้าจอฝั่งผู้เข้าชมทั้ง ' + ws + ' หน้าจอ เรียงตามเมนู แต่ละหน้าจอมีข้อมูลหน้า ภาพแบบคอม ภาพแบบมือถือ และคำอธิบายตามเลขบนภาพ',
  'ส่วนหัวและส่วนท้าย (A–D) เหมือนกันทุกหน้า จึงอธิบายครั้งเดียวในหัวข้อ 4.1 หน้ารายการทุกหมวดใช้แม่แบบเดียวกัน ต่างกันที่แท็บหมวดและรูปแบบการแสดงรายการ',
], 'ส่วนที่ทุกหน้าเว็บมีเหมือนกัน (A–D)', D.SH_SHARED, D.SITE_GROUPS);
chapter(5, 'Wireframe ระบบหลังบ้าน (/admin/)', [
  'หน้าจอหลังบ้านทั้ง ' + wa + ' หน้าจอ ใช้ได้เฉพาะบัญชีเจ้าหน้าที่ (editor หรือ admin) เมนูและปุ่มแสดงตามสิทธิ์ของบัญชี',
], 'ส่วนที่ทุกหน้าหลังบ้านมีเหมือนกัน (A–B)', D.SH_ADMIN, D.ADMIN_GROUPS);

// ================= 6 components =================
kids.push(H(HeadingLevel.HEADING_1, '6. องค์ประกอบของหน้าเว็บ', { pageBreakBefore: true }));
kids.push(P('องค์ประกอบคือชิ้นส่วนที่ใช้ซ้ำในหลายหน้า ภาพในบทนี้ถ่ายจากเว็บที่รันจริง (ภาพย่อลงให้พอดีหน้ากระดาษ) แต่ละองค์ประกอบบอกชื่อ ชื่อ class ในโค้ด (สำหรับทีมพัฒนา) หน้าที่ และหน้าจอที่ใช้'));
kids.push(P(r('ขนาด สี ระยะ และสถานะ (ชี้เมาส์ โฟกัส กดอยู่) ของทุกองค์ประกอบอยู่ในไฟล์ ดีไซน์-Figma/02-ส่วนประกอบ.md', { color: GREY })));
let cn = 0;
const gap = () => new Paragraph({ children: [r(' ', { size: 4 })], spacing: { before: 0, after: 0, line: 220, lineRule: 'exact' } });
const comp = ([key, name, cls, desc, used]) => {
  const c = 'C' + String(++cn).padStart(2, '0');
  const size = pngSize(`c-${key}.png`); const css = CSZ[key] || { w: size.w / 2, h: size.h / 2 };
  const usedTxt = used || cleanFound(FOUND[cls.split(' ').pop()] || FOUND[cls]);
  const head = P([r(c + '  ', { bold: true, color: SUN }), r(name, { bold: true, color: INDIGO }), r('    class: ' + cls, { size: 26, color: GREY })], { spacing: { after: 0 }, keepNext: true });
  const text = [P(r(desc), { spacing: { after: 40 }, keepNext: false }), P([r('ใช้ในหน้า: ', { bold: true, size: 28, color: PRI }), r(usedTxt, { size: 28, color: GREY })], { spacing: { after: 0 } })];
  const side = css.w <= 800 && css.h / css.w > 0.3;
  const bx = { top: NONE, left: NONE, right: NONE, bottom: NONE };
  if (side) {
    const wh = fit(css, Math.min(css.w * 0.55, 300), 430);
    const lw = Math.max(wh.w * 15 + 260, 3000);
    return [new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: [lw, TW - lw], layout: TableLayoutType.FIXED, rows: [
      new TableRow({ cantSplit: true, children: [new TableCell({ columnSpan: 2, width: { size: TW, type: WidthType.DXA }, shading: fill(SOFT), borders: { ...bx, top: line(PRI, 8) }, margins: { top: 60, bottom: 60, left: 120, right: 120 }, children: [head] })] }),
      new TableRow({ cantSplit: true, children: [
        new TableCell({ width: { size: lw, type: WidthType.DXA }, borders: bx, margins: { top: 120, bottom: 120, left: 120, right: 120 }, verticalAlign: VerticalAlign.CENTER, shading: fill('FBFBFD'), children: [imgP(`c-${key}.jpg`, wh)] }),
        new TableCell({ width: { size: TW - lw, type: WidthType.DXA }, borders: bx, margins: { top: 120, bottom: 120, left: 200, right: 120 }, children: text }),
      ] }),
    ] }), gap()];
  }
  const wh = fit(css, Math.min(css.w * 0.55, PX - 20), 430);
  return [new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: [TW], layout: TableLayoutType.FIXED, rows: [
    new TableRow({ cantSplit: true, children: [new TableCell({ width: { size: TW, type: WidthType.DXA }, shading: fill(SOFT), borders: { ...bx, top: line(PRI, 8) }, margins: { top: 60, bottom: 60, left: 120, right: 120 }, children: [head] })] }),
    new TableRow({ cantSplit: true, children: [new TableCell({ width: { size: TW, type: WidthType.DXA }, borders: bx, margins: { top: 120, bottom: 120, left: 120, right: 120 }, shading: fill('FBFBFD'), children: [imgP(`c-${key}.jpg`, wh, { keepNext: true })] })] }),
    new TableRow({ cantSplit: true, children: [new TableCell({ width: { size: TW, type: WidthType.DXA }, borders: bx, margins: { top: 60, bottom: 100, left: 120, right: 120 }, children: text })] }),
  ] }), gap()];
};
COMPS.forEach(([g, intro, list], k) => {
  kids.push(H(HeadingLevel.HEADING_2, `6.${k + 1} ${g}`, { spacing: { before: 240, after: 60 } }));
  kids.push(P(r(intro, { color: GREY })));
  list.forEach((x) => kids.push(...comp(x)));
});
// states
const S = [
  ['s01', 'เมนูย่อยเปิด (ชี้ที่เมนู)'], ['s02', 'เมนูย่อยของจดหมายข่าว'], ['s03', 'เมนูเลือกภาษา'], ['s04', 'กดแว่นขยาย แล้วค้นหาทันทีขณะพิมพ์'],
  ['s05', 'หน้าต่างให้เข้าสู่ระบบก่อนดาวน์โหลด'], ['s06', 'ข้อความแจ้งเตือนมุมจอ'], ['s07', 'ฟอร์มแจ้งช่องที่กรอกผิด'], ['s08', 'ปุ่มลอยและแถบบอกว่าอ่านถึงไหน'],
  ['s11', 'ตัวอักษรขนาดใหญ่สุด'], ['s12', 'โหมดตัวอักษรขาวพื้นดำ'], ['s13', 'โหมดตัวอักษรเหลืองพื้นดำ'], ['s19', 'หลังบ้าน: หน้าต่างยืนยันก่อนลบ'],
  ['s20', 'หลังบ้าน: ข้อความแจ้งผลการบันทึก'], ['s09', 'ชี้เมาส์บนการ์ด (การ์ดยกขึ้น เงาเข้มขึ้น)'], ['s10', 'ชี้เมาส์บนปุ่ม'],
];
const SM = [['s14', 'เมนูมือถือเปิด'], ['s15', 'แถบเครื่องมือบนสุดเปิด'], ['s16', 'ค้นหาทันทีขณะพิมพ์'], ['s17', 'ให้เข้าสู่ระบบก่อนดาวน์โหลด'], ['s18', 'โหมดขาวพื้นดำ'], ['s21', 'หลังบ้าน: เมนูมือถือ']];
kids.push(H(HeadingLevel.HEADING_2, `6.${COMPS.length + 1} สถานะต่าง ๆ ของหน้าจอ`, { pageBreakBefore: true }));
kids.push(P('ภาพหน้าจอจริงเมื่อผู้ใช้ทำบางอย่าง เช่น เปิดเมนู ค้นหา กรอกฟอร์มผิด หรือเปลี่ยนโหมดสีเพื่อการเข้าถึง (ภาพเหล่านี้ไม่มีใน wireframe)'));
const stCell = (k, t, w, maxH) => { const s = pngSize(k + '.png'); const wh = fit(s, Math.min(w, s.w / 2 * 1.0), maxH); return [imgP(k + '.jpg', wh), P([r(k.toUpperCase() + '  ', { bold: true, color: SUN, size: 28 }), r(t, { size: 28 })], { alignment: AlignmentType.CENTER, spacing: { before: 40, after: 0 } })]; };
const pairRows = [];
const SD = S.slice(0, 13);
for (let i = 0; i < SD.length; i += 2) pairRows.push([stCell(SD[i][0], SD[i][1], 300, 190), SD[i + 1] ? stCell(SD[i + 1][0], SD[i + 1][1], 300, 190) : stCell(S[14][0], S[14][1], 300, 190)]);
kids.push(table([TW / 2, TW / 2].map(Math.round), pairRows, { cellOpt: () => ({ borders: NOB, pad: 80, va: VerticalAlign.BOTTOM }) }));
kids.push(label('ชี้เมาส์บนการ์ด และสถานะบนมือถือ', { pageBreakBefore: true }));
const q = (TW / 4) | 0;
const mItems = [S[13], ...SM];
const mRows = [mItems.slice(0, 4), mItems.slice(4)].map((row) => { const c = row.map(([k, t]) => stCell(k, t, 150, 340)); while (c.length < 4) c.push(''); return c; });
kids.push(table([q, q, q, q], mRows, { cellOpt: () => ({ borders: NOB, pad: 60, va: VerticalAlign.BOTTOM }) }));

// ================= 7 flows =================
kids.push(H(HeadingLevel.HEADING_1, '7. ขั้นตอนการทำงาน', { pageBreakBefore: true }));
kids.push(P('แต่ละขั้นบอกผู้ทำขั้นนั้น และรหัสหน้าจอที่เกี่ยวข้อง (ดู wireframe ในบทที่ 4–5)'));
const laneFill = { u: 'E3E6F6', w: 'DDEEF3', s: 'FDEBD3', d: 'DDF3E5' };
kids.push(table([2000, TW - 2000], [
  ['ผู้ทำ', 'หมายถึง'],
  [LN.u, 'คนที่ใช้งาน: ผู้เข้าชม สมาชิก หรือเจ้าหน้าที่ กดหรือกรอกอะไร'],
  [LN.w, 'สิ่งที่เบราว์เซอร์ทำ เช่น ตรวจฟอร์ม แสดงผล เปลี่ยนหน้า'],
  [LN.s, 'API /api/v1 ที่ตรวจสิทธิ์และประมวลผล'],
  [LN.d, 'สิ่งที่ถูกบันทึกลงฐานข้อมูลหรือส่งออก เช่น อีเมล ไฟล์ Excel'],
], { head: true, cellOpt: (i, j) => (j === 0 ? { fill: laneFill['uwsd'[i - 1]], run: { bold: true } } : {}) }));
D.F.forEach(([, title, actor, req, steps, res], k) => {
  kids.push(H(HeadingLevel.HEADING_2, `7.${k + 1} ${title.replace(/^\d+\.\s*/, '')}`, { spacing: { before: k ? 360 : 200, after: 80 } }));
  kids.push(P([r('ผู้เกี่ยวข้อง: ', { bold: true, color: PRI }), r(actor), r('     ข้อกำหนด: ', { bold: true, color: PRI }), r(req)], { keepNext: true }));
  const rows = [['ขั้น', 'ผู้ทำ', 'สิ่งที่เกิดขึ้น', 'หน้าจอ']];
  steps.forEach(([l, t, s, pg]) => rows.push([
    P(r(String(rows.length), { bold: true }), { alignment: AlignmentType.CENTER, spacing: { after: 0 } }),
    LN[l],
    s ? [P(r(t), { spacing: { after: 0 } }), P(r(s, { size: 28, color: GREY }), { spacing: { after: 0 } })] : t,
    P(r(pg ? code[pg] : '', { bold: true, color: PRI }), { alignment: AlignmentType.CENTER, spacing: { after: 0 } }),
  ]));
  kids.push(table([620, 1650, TW - 620 - 1650 - 1000, 1000], rows, { head: true, cellOpt: (i, j) => (j === 1 ? { fill: laneFill[steps[i - 1][0]], run: { bold: true } } : {}) }));
  kids.push(P([r('ผลลัพธ์: ', { bold: true, color: GREEN }), r(res.ok)], { spacing: { before: 100, after: 40 } }));
  kids.push(P([r('กรณีพิเศษ: ', { bold: true, color: RED }), r(res.ex)], { spacing: { after: 240 } }));
});

// ================= 8 data =================
kids.push(H(HeadingLevel.HEADING_1, '8. ข้อมูลและ API', { pageBreakBefore: true }));
kids.push(P('ฐานข้อมูลสร้างเองตอนเปิดโปรแกรมครั้งแรก แล้วนำเข้า 1,803 รายการจาก data/*.json การเปลี่ยนโครงสร้างทำด้วยไฟล์ migration ใหม่ที่รันเองครั้งเดียว (ห้ามแก้ไฟล์ที่รันไปแล้ว)'));
kids.push(H(HeadingLevel.HEADING_2, '8.1 ตารางในฐานข้อมูล (18 ตาราง)'));
kids.push(table([2100, 2900, TW - 5000], [
  ['กลุ่ม', 'ตาราง', 'เก็บอะไร'],
  ['เนื้อหา', 'sections, categories', 'ส่วนของเว็บและหมวด'],
  ['', 'items', 'เรื่องทั้งหมด สถานะ เผยแพร่ / ฉบับร่าง'],
  ['', 'item_revisions', 'ทุกฉบับก่อนบันทึก ย้อนกลับได้'],
  ['', 'attachments', 'ไฟล์แนบของแต่ละเรื่อง'],
  ['', 'issues', 'จดหมายข่าวรายฉบับ (223)'],
  ['', 'pages, links, videos', 'หน้าเกี่ยวกับเรา เว็บไซต์แนะนำ วิดีโอ'],
  ['ผู้ใช้', 'users', 'สมาชิกและเจ้าหน้าที่ในตารางเดียว แยกด้วย role: member / editor / admin และ status: pending / active / suspended'],
  ['', 'sessions', 'การเข้าสู่ระบบ เก็บเฉพาะค่าแฮชของคุกกี้'],
  ['', 'user_tokens', 'ลิงก์ยืนยันอีเมลและตั้งรหัสใหม่ (แฮช ใช้ครั้งเดียว)'],
  ['ไฟล์และการใช้งาน', 'files', 'สิทธิ์ของไฟล์ (gated = เฉพาะสมาชิก)'],
  ['', 'uploads', 'ไฟล์ที่อัปโหลดจากหลังบ้าน'],
  ['', 'downloads', 'ทุกการดาวน์โหลด (เวลา ผู้ใช้ ไฟล์ เรื่อง)'],
  ['ข้อความและระบบ', 'messages', 'ข้อความติดต่อและแบบประเมิน'],
  ['', 'emails', 'อีเมลที่ระบบส่ง ส่งแล้ว / ไม่สำเร็จ / เก็บไว้'],
  ['', 'audit_log', 'ใครทำอะไรเมื่อไร'],
], { head: true, cellOpt: (i, j) => (j === 0 ? { run: { bold: true }, fill: SOFT2 } : {}) }));
kids.push(H(HeadingLevel.HEADING_2, '8.2 API (/api/v1)'));
kids.push(table([1900, 2400, TW - 4300], [
  ['กลุ่ม API', 'ใครเรียก', 'ตัวอย่างเส้นทาง'],
  ['เนื้อหาสาธารณะ', 'ทุกหน้าเว็บ ไม่ต้องเข้าสู่ระบบ', 'GET /api/v1/items?q=&cat=&section=&year=&page=, /items/:id, /taxonomy, /issues, /videos, /links, /pages/:slug'],
  ['สมาชิกและดาวน์โหลด', 'หน้าสมาชิก ปุ่มดาวน์โหลด ฟอร์มติดต่อ', 'POST /api/v1/members, /members/login, /members/verify, /members/password/forgot, /password/reset, GET /members/me/downloads, GET /download, POST /messages'],
  ['หลังบ้าน', 'หน้า /admin/ ต้องมี session ผู้ดูแล และสิทธิ์ตรงงาน', '/api/v1/admin/items, /items/:id/revisions, /uploads, /files, /trash, /members, /messages, /reports/summary, /reports/export, /users, /emails/test, /audit'],
], { head: true, cellOpt: (i, j) => (j === 0 ? { run: { bold: true }, fill: SOFT2 } : {}) }));
kids.push(P(r('ถ้านำเว็บขึ้นแบบไฟล์ล้วน (npm run build) จะไม่มี API หน้าเว็บอ่าน data/*.json แทนเอง แต่จะไม่มีระบบสมาชิกและหลังบ้าน และไฟล์ทุกไฟล์ดาวน์โหลดได้ตรง ๆ', { color: GREY }), { spacing: { before: 120 } }));

// ================= 9 deploy =================
kids.push(H(HeadingLevel.HEADING_1, '9. การติดตั้งและดูแลรักษา', { pageBreakBefore: true }));
kids.push(H(HeadingLevel.HEADING_2, '9.1 สิ่งที่ต้องมี'));
kids.push(...bullets([
  'เซิร์ฟเวอร์ Linux หรือ Windows ที่รัน Node.js 22.13 ขึ้นไป แรม 1 GB พื้นที่อย่างน้อย 5 GB ไม่ต้อง npm install',
  'โดเมนและ HTTPS (NFR-SEC-01) ผ่าน nginx หรือ IIS ที่ส่งทุกคำขอต่อให้โปรแกรม รับไฟล์ได้ 150 MB (1 GB ถ้าอัปโหลดวิดีโอ)',
  'ค่าบังคับ IPPS_SITE_URL และ IPPS_TRUST_PROXY=1 เมื่อมีตัวรับหน้า',
  'บัญชี SMTP สำหรับอีเมลยืนยันและลืมรหัสผ่าน (ใส่ในค่าตั้งของเซิร์ฟเวอร์เท่านั้น)',
]));
kids.push(H(HeadingLevel.HEADING_2, '9.2 ความปลอดภัยที่ทำไว้'));
kids.push(...bullets([
  'รหัสผ่านเก็บแบบ scrypt (NFR-SEC-02) คุกกี้ HttpOnly และ Secure เมื่อใช้ HTTPS',
  'ล็อกอินผิดได้ 10 ครั้งต่อ 15 นาที จำกัดการสมัคร ลืมรหัสผ่าน และส่งข้อความ',
  'หน้าลืมรหัสผ่านตอบเหมือนกันไม่ว่ามีบัญชีหรือไม่',
  'ตรวจชนิดไฟล์จากเนื้อไฟล์ ล้างสคริปต์ออกจากเนื้อหา รับคำขอแก้ไขจากหน้าของระบบเองเท่านั้น',
  'ไม่ส่งไฟล์ในโฟลเดอร์ server/ ไฟล์ .md และไฟล์ที่ขึ้นต้นด้วยจุดให้ใคร',
]));
kids.push(H(HeadingLevel.HEADING_2, '9.3 สำรอง กู้คืน และอัปเดต'));
kids.push(P('ดูขั้นตอนในหัวข้อ 7.12 และคู่มือ DEPLOY.md ที่ส่งให้ทีมติดตั้ง'));

// ================= 10 open =================
kids.push(H(HeadingLevel.HEADING_1, '10. เรื่องที่ยังรอลูกค้ายืนยัน', { spacing: { before: 400, after: 200 } }));
kids.push(table([3200, TW - 3200], [
  ['เรื่อง', 'สถานะตอนนี้'],
  ['ผู้แก้ไขเนื้อหาเผยแพร่เองได้ไหม', 'ตอนนี้ได้ ถ้าไม่ให้ ปิดด้วย IPPS_EDITOR_CAN_PUBLISH=0'],
  ['ช่องข้อมูลตอนสมัครสมาชิก', 'ตอนนี้มี ชื่อ นามสกุล อีเมล รหัสผ่าน หน่วยงาน อาชีพ โทรศัพท์ จังหวัด และรับข่าวสารทางอีเมล'],
  ['นโยบายความเป็นส่วนตัว (PDPA, NFR-SEC-04)', 'หน้านโยบาย แถบคุกกี้ และช่องยินยอมถูกนำออกตามที่ตกลงไว้ ใส่คืนได้ถ้าลูกค้าต้องการ'],
  ['ไฟล์เฉพาะสมาชิก', 'ไฟล์ที่นำเข้า 187 ไฟล์ตั้งเป็นเฉพาะสมาชิกตามค่าเริ่มต้นของ SRS (REQ-FILE-02) และต้องเข้าสู่ระบบก่อนอ่าน e-Book ด้วย เปลี่ยนเป็น "ทุกคน" ได้ที่เมนูไฟล์ให้ดาวน์โหลด'],
  ['บัญชีอีเมล SMTP', 'และ reCAPTCHA (ถ้าจะใช้)'],
  ['ไฟล์จากสถาบันฯ', 'หนังสือของสถาบัน 7 เล่มที่ยังไม่มีฉบับเต็ม และไฟล์วิดีโอ MP4 ของสถาบัน'],
  ['ขอบเขตที่ SRS ยังเปิดไว้', 'หน้าภาษาอังกฤษ เว็บบอร์ด กิจกรรม และ e-Library'],
], { head: true, cellOpt: (i, j) => (j === 0 ? { run: { bold: true }, fill: SOFT2 } : {}) }));
kids.push(P(r('ข้อมูลในเอกสารนี้ ณ วันที่ 8 ธันวาคม 2569', { size: 28, color: GREY }), { spacing: { before: 300 } }));

// ================= document =================
const hd = { run: { font: FONT, bold: true, color: INDIGO }, paragraph: { keepNext: true, keepLines: true } };
const small = { size: 24, color: GREY };
const doc = new Document({
  creator: 'บริษัท ดินสอ แอดเวอร์ไทซิ่ง จำกัด', title: 'Wireframe และคำอธิบายระบบ เว็บไซต์สถาบันนโยบายศึกษา (IPPS)',
  styles: {
    default: { document: { run: { font: { ascii: FONT, hAnsi: FONT, cs: FONT, eastAsia: FONT }, size: SZ, sizeComplexScript: SZ }, paragraph: { spacing: { line: 240 } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { ...hd.run, size: 48, sizeComplexScript: 48 }, paragraph: { ...hd.paragraph, spacing: { before: 0, after: 200 }, outlineLevel: 0, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: SUN, space: 4 } } } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { ...hd.run, size: 40, sizeComplexScript: 40, color: PRI }, paragraph: { ...hd.paragraph, spacing: { before: 200, after: 100 }, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { ...hd.run, size: 40, sizeComplexScript: 40 }, paragraph: { ...hd.paragraph, spacing: { before: 0, after: 80 }, outlineLevel: 2 } },
      { id: 'TOC1', name: 'toc 1', basedOn: 'Normal', next: 'Normal', run: { bold: true, color: INDIGO }, paragraph: { spacing: { before: 100, after: 0 }, tabStops: [{ type: d.TabStopType.RIGHT, position: TW, leader: 'dot' }] } },
      { id: 'TOC2', name: 'toc 2', basedOn: 'Normal', next: 'Normal', paragraph: { spacing: { before: 0, after: 0 }, indent: { left: 400 }, tabStops: [{ type: d.TabStopType.RIGHT, position: TW, leader: 'dot' }] } },
    ],
  },
  numbering: { config: [
    { reference: 'dot', levels: [{ level: 0, format: d.LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] },
  ] },
  sections: [{
    properties: { titlePage: true, page: { size: { width: 11906, height: 16838 }, margin: { top: 1100, bottom: 1000, left: 1080, right: 1080, header: 450, footer: 450 } } },
    headers: {
      default: new Header({ children: [new Paragraph({ children: [img('logo.png', 355 * 0.36, 52 * 0.36), new TextRun({ children: [new PositionalTab({ alignment: PositionalTabAlignment.RIGHT, relativeTo: PositionalTabRelativeTo.MARGIN, leader: PositionalTabLeader.NONE }), 'Wireframe และคำอธิบายระบบ · เว็บไซต์สถาบันนโยบายศึกษา'], font: FONT, ...small })], border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: LINE, space: 4 } } })] }),
      first: new Header({ children: [new Paragraph({ children: [] })] }),
    },
    footers: {
      default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [r('หน้า ', small), new TextRun({ children: [PageNumber.CURRENT], font: FONT, ...small }), r(' / ', small), new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, ...small })] })] }),
      first: new Footer({ children: [new Paragraph({ children: [] })] }),
    },
    children: kids,
  }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log('wrote', OUT, b.length, 'screens', ws + wa, 'components', cn); });
