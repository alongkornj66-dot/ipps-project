// Builds the Word file from data.json + img/ (captured from the artifact page).
const fs = require('fs');
const path = require('path');
const d = require('docx');
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  AlignmentType, HeadingLevel, Header, Footer, PageNumber, PageBreak, TableOfContents, ExternalHyperlink, VerticalAlign } = d;

const DIR = __dirname;
const OUT = process.argv[2];
const LOGO = process.argv[3];
const URL_ART = 'https://claude.ai/artifact/K3PEEazYtztycJ8hmaAVym';
const D = JSON.parse(fs.readFileSync(path.join(DIR, 'data.json'), 'utf8'));
const FONT = process.env.DOCFONT || 'TH Sarabun New';
const SZ = 32; // 16 pt
const TW = 9026; // A4 text width with 1" margins (DXA)
const PX = 602; // same width in px
const INDIGO = '141C48', PRI = '3A46A3', SUN = 'F7941D', SOFT = 'EEF0FA', LINE = 'C9CFE3', GREY = '5A6380';

const r = (text, o = {}) => new TextRun({ text, font: FONT, size: SZ, ...o });
const p = (kids, o = {}) => new Paragraph({ children: (Array.isArray(kids) ? kids : [kids]).map((k) => (typeof k === 'string' ? r(k) : k)), spacing: { after: 120 }, ...o });
const h = (level, text, o = {}) => new Paragraph({ heading: level, children: [new TextRun({ text, font: FONT })], ...o });
const brk = () => new Paragraph({ children: [new PageBreak()] });
const border = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const borders = { top: border, bottom: border, left: border, right: border };
const cell = (content, w, o = {}) => new TableCell({
  width: { size: w, type: WidthType.DXA }, borders,
  margins: { top: 60, bottom: 60, left: 100, right: 100 },
  verticalAlign: o.va || VerticalAlign.TOP,
  shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined,
  children: (Array.isArray(content) ? content : [content]).map((c) => (c instanceof Paragraph || c instanceof Table ? c : new Paragraph({ children: [typeof c === 'string' ? r(c, o.run || {}) : c], alignment: o.align, spacing: { after: 0 } }))),
});
const table = (cols, rows, o = {}) => new Table({
  width: { size: TW, type: WidthType.DXA }, columnWidths: cols,
  rows: rows.map((row, i) => new TableRow({ tableHeader: i === 0 && o.head, cantSplit: true,
    children: row.map((c, j) => cell(c, cols[j], i === 0 && o.head ? { fill: INDIGO, run: { bold: true, color: 'FFFFFF' } } : (o.cellOpt ? o.cellOpt(i, j) : {}))) })),
});
const img = (file, wPx, hPx) => new ImageRun({ type: 'png', data: fs.readFileSync(path.join(DIR, 'img', file)), transformation: { width: Math.round(wPx), height: Math.round(hPx) } });
const fitImg = (file, size, maxW, maxH) => { let w = maxW, hh = maxW * size.h / size.w; if (hh > maxH) { hh = maxH; w = maxH * size.w / size.h; } return img(file, w, hh); };
const caption = (t) => p(r(t, { size: 28, color: GREY, italics: true }), { alignment: AlignmentType.CENTER, spacing: { after: 200 } });
const label = (t) => p(r(t, { bold: true, color: PRI }), { spacing: { before: 160, after: 80 }, keepNext: true });

const LN = D.LN; // u w s d
const PG = Object.fromEntries(D.P.map((x) => [x[0], x]));
const site = D.P.filter((x) => x[1] === 'site');
const admin = D.P.filter((x) => x[1] === 'admin');
const secNo = {}; site.forEach((x, i) => (secNo[x[0]] = `4.${i + 2}`)); admin.forEach((x, i) => (secNo[x[0]] = `5.${i + 2}`));

const kids = [];
// ---------- cover ----------
kids.push(new Paragraph({ children: [img('logo.png', 355 * 0.9, 52 * 0.9)], spacing: { before: 1200, after: 1600 } }));
kids.push(p(r('เอกสารระบบ', { size: 36, color: PRI, bold: true }), { spacing: { after: 120 } }));
kids.push(p(r('Wireframe และคำอธิบายระบบ', { size: 64, bold: true, color: INDIGO }), { spacing: { after: 0 } }));
kids.push(p(r('เว็บไซต์สถาบันนโยบายศึกษา (IPPS)', { size: 52, bold: true, color: INDIGO }), { spacing: { after: 600 } }));
kids.push(p('หน้าเว็บสำหรับผู้เข้าชม ระบบสมาชิก และระบบหลังบ้าน พร้อมโครงหน้าทุกหน้าจอ ขั้นตอนการทำงาน ผังระบบ สิทธิ์ผู้ใช้ และโครงสร้างข้อมูล'));
kids.push(p([r('จัดทำโดย ', { color: GREY }), r('บริษัท ดินสอ แอดเวอร์ไทซิ่ง จำกัด')], { spacing: { before: 1400, after: 60 } }));
kids.push(p([r('ฉบับวันที่ ', { color: GREY }), r('8 ธันวาคม 2569')]));
kids.push(brk());
// ---------- contents ----------
kids.push(p(r('สารบัญ', { size: 40, bold: true, color: INDIGO }), { spacing: { after: 200 } }));
kids.push(new TableOfContents('สารบัญ', { hyperlink: true, headingStyleRange: '1-2' }));
kids.push(brk());

// ---------- 1 overview ----------
kids.push(h(HeadingLevel.HEADING_1, '1. ภาพรวมระบบ'));
kids.push(p('ระบบมี 3 ส่วนที่ทำงานบนโปรแกรมเดียว (Node.js): หน้าเว็บสำหรับผู้เข้าชม ที่อ่านเนื้อหาทั้งหมดจากเว็บเดิม www.fpps.or.th, ระบบสมาชิก สำหรับดาวน์โหลดเอกสารและอ่าน e-Book และระบบหลังบ้าน ให้เจ้าหน้าที่เพิ่มเนื้อหา ดูแลสมาชิก ตอบข้อความ และออกรายงาน ข้อมูลทั้งหมดอยู่ในฐานข้อมูล SQLite ไฟล์เดียว ทุกคำขอผ่าน API /api/v1 ที่ตรวจสิทธิ์ทุกครั้ง'));
kids.push(table([1805, 1805, 1805, 1805, 1806], [
  ['26', '16', '1,803', '4', '18'].map((t) => p(r(t, { size: 44, bold: true, color: PRI }), { alignment: AlignmentType.CENTER, spacing: { after: 0 } })),
  ['หน้าเว็บฝั่งผู้เข้าชม', 'หน้าจอระบบหลังบ้าน', 'รายการเนื้อหา (1,559 เรื่องไม่ซ้ำ)', 'กลุ่มผู้ใช้', 'ตารางในฐานข้อมูล'].map((t) => p(r(t, { size: 28 }), { alignment: AlignmentType.CENTER, spacing: { after: 0 } })),
], { cellOpt: () => ({ fill: SOFT }) }));
kids.push(label('ผังระบบ'));
kids.push(new Paragraph({ children: [fitImg('diagram.png', D.sizes.diagram, PX, 400)], alignment: AlignmentType.CENTER }));
kids.push(caption('ทุกคำขอ รวมถึงไฟล์ใน uploads/ ต้องผ่านโปรแกรม server.mjs เพื่อให้ไฟล์ "เฉพาะสมาชิก" ถูกตรวจสิทธิ์ก่อนส่ง (NFR-SEC-03) ถ้าตัวรับหน้าส่งไฟล์เอง คนที่ไม่ได้เข้าสู่ระบบจะโหลดไฟล์ได้'));
kids.push(p([r('ฉบับออนไลน์ (กดเลือกหน้าและสลับดูแบบคอม/มือถือได้): ', { color: GREY }), new ExternalHyperlink({ link: URL_ART, children: [r(URL_ART, { style: 'Hyperlink', color: PRI, underline: {} })] })]));

// ---------- 2 roles ----------
kids.push(brk());
kids.push(h(HeadingLevel.HEADING_1, '2. ผู้ใช้และสิทธิ์'));
kids.push(p('สิทธิ์ตรวจที่เซิร์ฟเวอร์ทุกครั้ง ไม่ใช่แค่ซ่อนปุ่มบนหน้าจอ ถ้าบัญชีไม่มีสิทธิ์ API จะตอบ "บัญชีนี้ไม่มีสิทธิ์ทำรายการนี้" และเมนูหลังบ้านที่ไม่มีสิทธิ์จะไม่แสดง'));
kids.push(table([2600, 6426], [
  ['กลุ่มผู้ใช้', 'ทำอะไรได้'],
  ['ผู้เข้าชม', 'ไม่ต้องเข้าสู่ระบบ อ่านทุกเรื่อง ค้นหา ดูวิดีโอ ดาวน์โหลดไฟล์ที่ตั้งเป็น "ทุกคน" ส่งข้อความ ทำแบบประเมิน'],
  ['สมาชิก', 'สมัครฟรีและยืนยันอีเมล ได้เพิ่ม: ดาวน์โหลดและอ่าน e-Book ไฟล์ "เฉพาะสมาชิก" ดูประวัติดาวน์โหลด แก้โปรไฟล์'],
  ['ผู้แก้ไขเนื้อหา (editor)', 'เจ้าหน้าที่ฝ่ายเนื้อหา: เพิ่ม แก้ และเผยแพร่เรื่อง อัปโหลดรูปและไฟล์ ตั้งสิทธิ์ไฟล์'],
  ['ผู้ดูแลระบบสูงสุด (admin)', 'ทุกอย่างของ editor และลบ/กู้คืน หน้าเกี่ยวกับเรา วิดีโอ สมาชิก กล่องข้อความ รายงาน บัญชีผู้ดูแล อีเมลระบบ บันทึกการใช้งาน'],
], { head: true }));
const yes = (t) => p(r(t, { bold: t === 'ได้' || t === 'ได้ *', color: t.startsWith('ได้') ? '138A3F' : GREY }), { alignment: AlignmentType.CENTER, spacing: { after: 0 } });
kids.push(label('หน้าเว็บ (ฝั่งผู้เข้าชม)'));
kids.push(table([5426, 1800, 1800], [
  ['สิ่งที่ทำ', 'ผู้เข้าชม', 'สมาชิก'],
  ...[['อ่านเนื้อหา ค้นหา ดูวิดีโอ ฟังรายการวิทยุ', 'ได้', 'ได้'], ['ดาวน์โหลด / อ่าน e-Book ไฟล์ที่ตั้งเป็น "ทุกคน"', 'ได้', 'ได้'], ['ดาวน์โหลด / อ่าน e-Book ไฟล์ "เฉพาะสมาชิก"', 'ต้องเข้าสู่ระบบ', 'ได้'], ['ส่งข้อความติดต่อ / แบบประเมิน', 'ได้', 'ได้'], ['โปรไฟล์ เปลี่ยนรหัสผ่าน ประวัติดาวน์โหลด', '–', 'ได้']]
    .map(([a, b, c]) => [a, yes(b), yes(c)]),
], { head: true }));
kids.push(label('ระบบหลังบ้าน'));
kids.push(table([5426, 1800, 1800], [
  ['สิ่งที่ทำ', 'editor', 'admin'],
  ...[['ดูภาพรวม เนื้อหาทั้งหมด', 'ได้', 'ได้'], ['เพิ่ม/แก้เนื้อหา อัปโหลดรูปและไฟล์', 'ได้', 'ได้'], ['เผยแพร่เรื่อง', 'ได้ *', 'ได้'], ['ตั้งไฟล์ "เฉพาะสมาชิก / ทุกคน"', 'ได้', 'ได้'], ['ลบเรื่อง ถังขยะ กู้คืน', '–', 'ได้'], ['หน้าเกี่ยวกับเรา วิดีโอ', '–', 'ได้'], ['สมาชิก กล่องข้อความ รายงาน', '–', 'ได้'], ['ผู้ดูแลระบบ อีเมลระบบ บันทึกการใช้งาน', '–', 'ได้'], ['บัญชีของฉัน (เปลี่ยนรหัสผ่าน)', 'ได้', 'ได้']]
    .map(([a, b, c]) => [a, yes(b), yes(c)]),
], { head: true }));
kids.push(p(r('* ปิดได้ด้วยค่า IPPS_EDITOR_CAN_PUBLISH=0 แล้ว editor จะบันทึกได้แค่ฉบับร่าง รอ admin เผยแพร่ (รอลูกค้ายืนยัน)', { size: 28, color: GREY }), { spacing: { before: 80 } }));

// ---------- 3 sitemap ----------
kids.push(brk());
kids.push(h(HeadingLevel.HEADING_1, '3. ผังเว็บไซต์'));
kids.push(p('เมนูตามผังเว็บไซต์ใน SRS (REQ-MENU-01…05) ที่อยู่หน้าเว็บสั้นเหมือนเดิม เช่น /about.html แม้ไฟล์จะอยู่ในโฟลเดอร์ที่มีเลขนำหน้า ตัวเลขในวงเล็บคือจำนวนเรื่องในหมวด คอลัมน์ขวาบอกหัวข้อของ wireframe ในเอกสารนี้'));
const treeRows = [['กลุ่มเมนู', 'หน้า / หมวด', 'Wireframe']];
D.TREE.forEach(([g, ls]) => ls.forEach(([t, id], i) => treeRows.push([i ? '' : g, t, `${secNo[id]} ${PG[id][2]}`])));
[['หลังบ้าน: เข้าสู่ระบบ', ['a-setup', 'a-login']], ['หลังบ้าน: สรุปข้อมูล', ['a-home', 'a-reports']], ['หลังบ้าน: เนื้อหาเว็บไซต์', ['a-items', 'a-item', 'a-pages', 'a-videos', 'a-files', 'a-trash']], ['หลังบ้าน: สมาชิกและข้อความ', ['a-members', 'a-messages']], ['หลังบ้าน: ตั้งค่าระบบ', ['a-users', 'a-emails', 'a-audit', 'a-account']]]
  .forEach(([g, ids]) => ids.forEach((id, i) => treeRows.push([i ? '' : g, PG[id][2] + '  ' + PG[id][3], `${secNo[id]}`])));
kids.push(table([2300, 4526, 2200], treeRows, { head: true, cellOpt: (i, j) => (j === 0 && treeRows[i][0] ? { fill: SOFT, run: { bold: true } } : {}) }));

// ---------- 4 + 5 wireframes ----------
const notesTable = (notes, shared) => table([700, 8326], Object.entries(notes).map(([n, t]) => [
  p(r(n, { bold: true, color: shared ? 'FFFFFF' : '1A1200' }), { alignment: AlignmentType.CENTER, spacing: { after: 0 } }), t,
]), { cellOpt: (i, j) => (j === 0 ? { fill: shared ? '8A94AD' : SUN, va: VerticalAlign.CENTER } : {}) });
const pageBlock = (x) => {
  const [id, , name, url, who, req, purpose, , notes] = x;
  const out = [brk(), h(HeadingLevel.HEADING_2, `${secNo[id]} ${name}`)];
  out.push(table([2000, 7026], [['ที่อยู่', url], ['ใครเข้าได้', who], ['ข้อกำหนด', req], ['หน้าที่ของหน้า', purpose]], { cellOpt: (i, j) => (j === 0 ? { fill: SOFT, run: { bold: true } } : {}) }));
  out.push(label('แบบคอม (1440px)'));
  out.push(new Paragraph({ children: [fitImg(`wf-${id}.png`, D.sizes[id], PX, 640)], alignment: AlignmentType.CENTER, spacing: { after: 120 } }));
  out.push(label('คำอธิบายตามเลขบนภาพ'));
  out.push(notesTable(notes));
  out.push(label('แบบมือถือ (390px)'));
  out.push(new Paragraph({ children: [fitImg(`wf-${id}-m.png`, D.sizes[id + '-m'], 260, 760)], alignment: AlignmentType.CENTER }));
  return out;
};
kids.push(brk());
kids.push(h(HeadingLevel.HEADING_1, '4. Wireframe หน้าเว็บ (ผู้เข้าชมและสมาชิก)'));
kids.push(p('แต่ละหน้ามีภาพโครงหน้าแบบคอมและมือถือ ตัวเลขสีส้มบนภาพตรงกับตารางคำอธิบาย กล่องสีเข้มคือแถบสีน้ำเงินครามของเว็บ กล่องที่มีกากบาทคือรูป ขนาดในภาพเป็นสัดส่วนโดยประมาณ ไม่ใช่ขนาดจริง'));
kids.push(p('หน้ารายการของบทความ จดหมายข่าว สิ่งพิมพ์ กิจกรรม รายการวิทยุ IPPS in last year และหมวดภาษาอังกฤษ ใช้แม่แบบเดียวกัน (หัวข้อ ' + secNo.list + ')'));
kids.push(h(HeadingLevel.HEADING_2, '4.1 ส่วนที่ทุกหน้าเว็บมีเหมือนกัน (A–D)'));
kids.push(notesTable(D.SH_SHARED, true));
site.forEach((x) => kids.push(...pageBlock(x)));
kids.push(brk());
kids.push(h(HeadingLevel.HEADING_1, '5. Wireframe ระบบหลังบ้าน (/admin/)'));
kids.push(p('หน้าจอหลังบ้านใช้ได้เฉพาะบัญชีเจ้าหน้าที่ (editor หรือ admin) เมนูและปุ่มแสดงตามสิทธิ์ของบัญชี'));
kids.push(h(HeadingLevel.HEADING_2, '5.1 ส่วนที่ทุกหน้าหลังบ้านมีเหมือนกัน (A–B)'));
kids.push(notesTable(D.SH_ADMIN, true));
admin.forEach((x) => kids.push(...pageBlock(x)));

// ---------- 6 flows ----------
kids.push(brk());
kids.push(h(HeadingLevel.HEADING_1, '6. ขั้นตอนการทำงาน'));
kids.push(p('แต่ละขั้นบอกผู้ทำขั้นนั้น: ผู้ใช้ (คนที่กด), หน้าเว็บ (สิ่งที่เบราว์เซอร์ทำ), เซิร์ฟเวอร์ (API ที่ตรวจและประมวลผล) และข้อมูล / อีเมล (สิ่งที่ถูกบันทึกหรือส่งออก) คอลัมน์ขวาสุดบอกหัวข้อ wireframe ของหน้าจอในขั้นนั้น'));
const laneFill = { u: 'E3E6F6', w: 'DDEEF3', s: 'FDEBD3', d: 'DDF3E5' };
D.F.forEach(([, title, actor, req, steps, res], k) => {
  kids.push(h(HeadingLevel.HEADING_2, `6.${k + 1} ${title.replace(/^\d+\.\s*/, '')}`, { pageBreakBefore: k > 0 }));
  kids.push(p([r('ผู้เกี่ยวข้อง: ', { bold: true }), r(actor), r('   ข้อกำหนด: ', { bold: true }), r(req)]));
  const rows = [['ขั้น', 'ผู้ทำ', 'สิ่งที่เกิดขึ้น', 'หน้าจอ']];
  steps.forEach(([l, t, s, pg], i) => rows.push([
    p(r(String(i + 1), { bold: true }), { alignment: AlignmentType.CENTER, spacing: { after: 0 } }),
    LN[l],
    s ? [p(r(t), { spacing: { after: 0 } }), p(r(s, { size: 28, color: GREY }), { spacing: { after: 0 } })] : t,
    pg ? `${secNo[pg]}` : '',
  ]));
  kids.push(table([700, 1700, 5626, 1000], rows, { head: true, cellOpt: (i, j) => (j === 1 ? { fill: laneFill[steps[i - 1][0]], run: { bold: true } } : {}) }));
  kids.push(p([r('ผลลัพธ์: ', { bold: true, color: '138A3F' }), r(res.ok)], { spacing: { before: 120, after: 60 } }));
  kids.push(p([r('กรณีพิเศษ: ', { bold: true, color: 'C63A4B' }), r(res.ex)]));
});

// ---------- 7 data ----------
kids.push(brk());
kids.push(h(HeadingLevel.HEADING_1, '7. ข้อมูลและ API'));
kids.push(p('ฐานข้อมูลสร้างเองตอนเปิดโปรแกรมครั้งแรก แล้วนำเข้า 1,803 รายการจาก data/*.json การเปลี่ยนโครงสร้างทำด้วยไฟล์ migration ใหม่ที่รันเองครั้งเดียว (ห้ามแก้ไฟล์ที่รันไปแล้ว)'));
kids.push(h(HeadingLevel.HEADING_2, '7.1 ตารางในฐานข้อมูล (18 ตาราง)'));
kids.push(table([2000, 2900, 4126], [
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
], { head: true, cellOpt: (i, j) => (j === 0 ? { run: { bold: true } } : {}) }));
kids.push(h(HeadingLevel.HEADING_2, '7.2 API (/api/v1)'));
kids.push(table([1900, 2400, 4726], [
  ['กลุ่ม API', 'ใครเรียก', 'ตัวอย่างเส้นทาง'],
  ['เนื้อหาสาธารณะ', 'ทุกหน้าเว็บ ไม่ต้องเข้าสู่ระบบ', 'GET /api/v1/items?q=&cat=&section=&year=&page=, /items/:id, /taxonomy, /issues, /videos, /links, /pages/:slug'],
  ['สมาชิกและดาวน์โหลด', 'หน้าสมาชิก ปุ่มดาวน์โหลด ฟอร์มติดต่อ', 'POST /api/v1/members, /members/login, /members/verify, /members/password/forgot, /password/reset, GET /members/me/downloads, GET /download, POST /messages'],
  ['หลังบ้าน', 'หน้า /admin/ ต้องมี session ผู้ดูแล และสิทธิ์ตรงงาน', '/api/v1/admin/items, /items/:id/revisions, /uploads, /files, /trash, /members, /messages, /reports/summary, /reports/export, /users, /emails/test, /audit'],
], { head: true }));
kids.push(p(r('ถ้านำเว็บขึ้นแบบไฟล์ล้วน (npm run build) จะไม่มี API หน้าเว็บอ่าน data/*.json แทนเอง แต่จะไม่มีระบบสมาชิกและหลังบ้าน และไฟล์ทุกไฟล์ดาวน์โหลดได้ตรง ๆ', { color: GREY }), { spacing: { before: 120 } }));

// ---------- 8 deploy ----------
kids.push(brk());
kids.push(h(HeadingLevel.HEADING_1, '8. การติดตั้งและดูแลรักษา'));
const bullets = (arr) => arr.map((t) => new Paragraph({ children: [r(t)], numbering: { reference: 'dot', level: 0 }, spacing: { after: 60 } }));
kids.push(h(HeadingLevel.HEADING_2, '8.1 สิ่งที่ต้องมี'));
kids.push(...bullets([
  'เซิร์ฟเวอร์ Linux หรือ Windows ที่รัน Node.js 22.13 ขึ้นไป แรม 1 GB พื้นที่อย่างน้อย 5 GB ไม่ต้อง npm install',
  'โดเมนและ HTTPS (NFR-SEC-01) ผ่าน nginx หรือ IIS ที่ส่งทุกคำขอต่อให้โปรแกรม รับไฟล์ได้ 150 MB (1 GB ถ้าอัปโหลดวิดีโอ)',
  'ค่าบังคับ IPPS_SITE_URL และ IPPS_TRUST_PROXY=1 เมื่อมีตัวรับหน้า',
  'บัญชี SMTP สำหรับอีเมลยืนยันและลืมรหัสผ่าน (ใส่ในค่าตั้งของเซิร์ฟเวอร์เท่านั้น)',
]));
kids.push(h(HeadingLevel.HEADING_2, '8.2 ความปลอดภัยที่ทำไว้'));
kids.push(...bullets([
  'รหัสผ่านเก็บแบบ scrypt (NFR-SEC-02) คุกกี้ HttpOnly และ Secure เมื่อใช้ HTTPS',
  'ล็อกอินผิดได้ 10 ครั้งต่อ 15 นาที จำกัดการสมัคร ลืมรหัสผ่าน และส่งข้อความ',
  'หน้าลืมรหัสผ่านตอบเหมือนกันไม่ว่ามีบัญชีหรือไม่',
  'ตรวจชนิดไฟล์จากเนื้อไฟล์ ล้างสคริปต์ออกจากเนื้อหา รับคำขอแก้ไขจากหน้าของระบบเองเท่านั้น',
  'ไม่ส่งไฟล์ในโฟลเดอร์ server/ ไฟล์ .md และไฟล์ที่ขึ้นต้นด้วยจุดให้ใคร',
]));
kids.push(h(HeadingLevel.HEADING_2, '8.3 สำรอง กู้คืน และอัปเดต'));
kids.push(p('ดูขั้นตอนเต็มในหัวข้อ 6.12 และคู่มือ DEPLOY.md ที่ส่งให้ทีมติดตั้ง'));

// ---------- 9 open ----------
kids.push(h(HeadingLevel.HEADING_1, '9. เรื่องที่ยังรอลูกค้ายืนยัน', { pageBreakBefore: true }));
[
  ['ผู้แก้ไขเนื้อหาเผยแพร่เองได้ไหม', 'ตอนนี้ได้ ถ้าไม่ให้ ปิดด้วย IPPS_EDITOR_CAN_PUBLISH=0'],
  ['ช่องข้อมูลตอนสมัครสมาชิก', 'ตอนนี้มี ชื่อ นามสกุล อีเมล รหัสผ่าน หน่วยงาน อาชีพ โทรศัพท์ จังหวัด และรับข่าวสารทางอีเมล'],
  ['นโยบายความเป็นส่วนตัว (PDPA, NFR-SEC-04)', 'หน้านโยบาย แถบคุกกี้ และช่องยินยอมถูกนำออกตามที่ตกลงไว้ ใส่คืนได้ถ้าลูกค้าต้องการ'],
  ['ไฟล์เฉพาะสมาชิก', 'ไฟล์ที่นำเข้า 187 ไฟล์ตั้งเป็นเฉพาะสมาชิกตามค่าเริ่มต้นของ SRS (REQ-FILE-02) และต้องเข้าสู่ระบบก่อนอ่าน e-Book ด้วย เพราะตัวอ่านต้องโหลดไฟล์ทั้งไฟล์ เปลี่ยนเป็น "ทุกคน" ได้ที่เมนูไฟล์ให้ดาวน์โหลด'],
  ['บัญชีอีเมล SMTP', 'และ reCAPTCHA (ถ้าจะใช้)'],
  ['ไฟล์จากสถาบันฯ', 'หนังสือของสถาบัน 7 เล่มที่ยังไม่มีฉบับเต็ม และไฟล์วิดีโอ MP4 ของสถาบัน'],
  ['ขอบเขตที่ SRS ยังเปิดไว้', 'หน้าภาษาอังกฤษ เว็บบอร์ด กิจกรรม และ e-Library'],
].forEach(([a, b], i) => kids.push(new Paragraph({ children: [r(a + ': ', { bold: true }), r(b)], numbering: { reference: 'num', level: 0 }, spacing: { after: 100 } })));
kids.push(p(r('ข้อมูลในเอกสารนี้มาจากโค้ดของเว็บ (README.md, DEPLOY.md, server/) และไฟล์ออกแบบในโฟลเดอร์ ดีไซน์-Figma ณ วันที่ 8 ธันวาคม 2569', { size: 28, color: GREY }), { spacing: { before: 400 } }));

// ---------- document ----------
const hd = { run: { font: FONT, bold: true, color: INDIGO }, paragraph: { keepNext: true, keepLines: true } };
const doc = new Document({
  creator: 'บริษัท ดินสอ แอดเวอร์ไทซิ่ง จำกัด', title: 'Wireframe และคำอธิบายระบบ เว็บไซต์สถาบันนโยบายศึกษา (IPPS)',

  styles: {
    default: { document: { run: { font: { ascii: FONT, hAnsi: FONT, cs: FONT, eastAsia: FONT }, size: SZ, sizeComplexScript: SZ }, paragraph: { spacing: { line: 240 } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { ...hd.run, size: 48, sizeComplexScript: 48 }, paragraph: { ...hd.paragraph, spacing: { before: 0, after: 200 }, outlineLevel: 0, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: SUN, space: 4 } } } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { ...hd.run, size: 40, sizeComplexScript: 40, color: PRI }, paragraph: { ...hd.paragraph, spacing: { before: 120, after: 120 }, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { ...hd.run, size: 36, sizeComplexScript: 36 }, paragraph: { ...hd.paragraph, spacing: { before: 120, after: 80 }, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: 'dot', levels: [{ level: 0, format: d.LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] },
    { reference: 'num', levels: [{ level: 0, format: d.LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 360 } } } }] },
  ] },
  sections: [{
    properties: { titlePage: true, page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1200, left: 1440, right: 1440, header: 500, footer: 500 } } },
    headers: { default: new Header({ children: [new Paragraph({ children: [img('logo.png', 355 * 0.42, 52 * 0.42)], border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: LINE, space: 4 } } })] }), first: new Header({ children: [new Paragraph({ children: [] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [r('Wireframe และคำอธิบายระบบ IPPS  ·  หน้า ', { size: 24, color: GREY }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 24, color: GREY }), r(' / ', { size: 24, color: GREY }), new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 24, color: GREY })] })] }), first: new Footer({ children: [new Paragraph({ children: [] })] }) },
    children: kids,
  }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log('wrote', OUT, b.length); });
