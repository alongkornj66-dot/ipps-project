// Builds the ISO/IEC 29110 project documents (DOC-00 … DOC-05) as Word files.
// usage: node build-iso.js <out-dir>   (normally run through update-docs.ps1, which also makes the PDFs)
// Data: ../ข้อมูลสำหรับอัปเดต/ (project info + change log), Git history of both repos, ../05_หลักฐานการทดสอบ/uat-results.json.
// DOCFONT picks the font (TH SarabunPSK for the PDF pass on this PC)
const fs = require('fs');
const path = require('path');
const d = require('docx');
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  AlignmentType, HeadingLevel, Header, Footer, PageNumber, VerticalAlign, TableLayoutType, PageOrientation, LevelFormat,
  TabStopType } = d;

const DIR = __dirname;
const OUT = process.argv[2] || path.join(DIR, 'out');
fs.mkdirSync(OUT, { recursive: true });
const FONT = process.env.DOCFONT || 'TH Sarabun New';
const SZ = 32; // 16 pt body
const SM = 28; // 14 pt in tables
const XS = 26; // 13 pt in dense tables
const TW = 9746; // A4 portrait text width (0.75" margins)
const TWL = 14400; // A4 landscape text width
const INDIGO = '141C48', PRI = '2D378C', SUN = 'F7941D', SOFT = 'EEF0FA', SOFT2 = 'F6F7FB', LINE = 'C9CFE3', GREY = '5A6380', GREEN = '1F7A3D', RED = 'B3261E', AMBER = '8A5A00', TODO = 'C2410C';
const thDate = (d, o) => d.toLocaleDateString('th-TH', o);
const NOW = process.env.DOCDATE ? new Date(process.env.DOCDATE) : new Date();
const TODAY = thDate(NOW, { day: 'numeric', month: 'long', year: 'numeric' });
const FIRST_DATE = '15 ธันวาคม 2569'; // first issue of every document
const VERSION = '1.0';
const PROJECT = 'โครงการพัฒนาเว็บไซต์ใหม่ สถาบันนโยบายศึกษา (IPPS)';
const SITE = 'd:/ฝึกงานดินสอ/fpps-template-vscode/ipps-website';
const DOCS_REPO = path.resolve(DIR, '..', '..'); // D:/ฝึกงานดินสอ (ipps-project)
const DATA = path.resolve(DIR, '..', 'ข้อมูลสำหรับอัปเดต'); // the files people edit; the documents are rebuilt from them
// Latest UAT results: the evidence folder's copy wins (uat.mjs writes there), else the copy kept beside this script.
const uatFile = [path.resolve(DIR, '..', '05_หลักฐานการทดสอบ', 'uat-results.json'), path.join(DIR, 'uat-results.json')].find((f) => fs.existsSync(f));
const UAT = JSON.parse(fs.readFileSync(uatFile, 'utf8'));
const SCREENS = require('./data.json');
// page count of the Wireframe attachment, read from its PDF (it is made by its own tools in เอกสารระบบ/_เครื่องมือสร้าง-Wireframe)
let WF_PAGES = 123; try { WF_PAGES = (fs.readFileSync(path.join(DIR, '..', '04_SoftwareDesign_Wireframe_v1.0.pdf')).toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length || WF_PAGES; } catch { /* keep the last known count */ }
const UAT_DATE = thDate(new Date(UAT.at), { day: 'numeric', month: 'long', year: 'numeric' });
let SITE_DIRTY = 0;
try { SITE_DIRTY = require('child_process').execFileSync('git', ['-C', SITE, 'status', '--porcelain'], { encoding: 'utf8' }).split('\n').filter(Boolean).length; } catch { /* no git */ }
let SHOT_STORIES = 0; // stories with no real picture, shown with a screenshot of the old website
try { const all = require(path.join(SITE, 'data', 'items.json')); SHOT_STORIES = new Set(all.filter((x) => x.page && !x.thumb).map((x) => x.g || x.id)).size; } catch { /* no site data */ }

// ข้อมูลโครงการ.txt: "label: value" lines; an empty value keeps the orange [รอข้อมูล] mark in the documents.
const INFO_KEYS = {
  'ชื่อ-นามสกุล นักศึกษาฝึกงาน คนที่ 1': 'intern', 'ชื่อ-นามสกุล นักศึกษาฝึกงาน คนที่ 2': 'intern2', 'ชื่อ-นามสกุล พี่เลี้ยง คนที่ 1': 'mentor', 'ตำแหน่ง พี่เลี้ยง คนที่ 1': 'mentorTitle',
  'ชื่อ-นามสกุล พี่เลี้ยง คนที่ 2': 'mentor2', 'ตำแหน่ง พี่เลี้ยง คนที่ 2': 'mentor2Title',
  'ชื่อ-นามสกุล ผู้ดูแลเอกสารกลาง': 'got', 'ชื่อ-นามสกุล ผู้แทนผู้ว่าจ้าง': 'client', 'ตำแหน่ง ผู้แทนผู้ว่าจ้าง': 'clientTitle',
  'ชื่อ-นามสกุล อาจารย์ที่ปรึกษา': 'advisor', 'สถานศึกษา': 'school', 'รหัสโครงการ': 'code',
  'วันเริ่มฝึกงาน': 'start', 'วันสิ้นสุดฝึกงาน': 'end', 'วันตรวจรับงาน': 'accept',
};
const INFO_OLD = { 'ชื่อ-นามสกุล นักศึกษาฝึกงาน': 'intern', 'ชื่อ-นามสกุล พี่ก็อต': 'got', 'ชื่อ-นามสกุล พี่เลี้ยง': 'mentor', 'ตำแหน่ง พี่เลี้ยง': 'mentorTitle' }; // labels used before 16 Dec 2569
const INFO = {};
try {
  for (const line of fs.readFileSync(path.join(DATA, 'ข้อมูลโครงการ.txt'), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = line.match(/^\s*([^#:][^:]*?)\s*:\s*(.*?)\s*$/);
    const k = m && (INFO_KEYS[m[1]] || INFO_OLD[m[1]]);
    if (k && m[2]) INFO[k] = m[2];
  }
} catch { /* no file yet: everything stays [รอข้อมูล] */ }
const join = (...a) => a.filter(Boolean).join(' ');
INFO.mentorFull = INFO.mentor && join(INFO.mentor, INFO.mentorTitle);
INFO.mentor2Full = INFO.mentor2 && join(INFO.mentor2, INFO.mentor2Title);
INFO.clientFull = INFO.client && join(INFO.client, INFO.clientTitle);
INFO.advisorFull = INFO.advisor && join(INFO.advisor, INFO.school);
INFO.period = INFO.start && INFO.end && `${INFO.start} – ${INFO.end}`;
const MISSING = Object.entries(INFO_KEYS).filter(([, k]) => !INFO[k]).map(([label]) => label);

// บันทึกการเปลี่ยนแปลง.csv (UTF-8, opens in Excel): วันที่, เรื่อง, ข้อตกลง / การเปลี่ยนแปลง, REQ ที่กระทบ
function readCsv(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
}

// Git history of both repositories, newest first: [date (Thai short), repository, message]
function gitLog(repo, label) {
  try {
    const out = require('child_process').execFileSync('git', ['-C', repo, 'log', '--date=short', '--format=%ad%x09%s'], { encoding: 'utf8' });
    return out.trim().split('\n').filter(Boolean).map((l) => { const [d, ...m] = l.split('\t'); return [d, label, m.join('\t')]; });
  } catch { return []; }
}
const GIT_MAX = 12; // DOC-02 lists the latest commits only, so the plan keeps its length as work goes on
const GIT = [...gitLog(SITE, 'เว็บไซต์'), ...gitLog(DOCS_REPO, 'เอกสาร')]
  .sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))
  .map(([d, repo, msg]) => [thDate(new Date(d), { day: 'numeric', month: 'short', year: '2-digit' }), repo, msg]);

// ---------- helpers ----------
const r = (text, o = {}) => new TextRun({ text: String(text), font: FONT, size: o.size || SZ, ...o });
// A fact still unknown: shows INFO[key] once it is filled in ข้อมูลโครงการ.txt, else the orange [รอข้อมูล: …] mark.
const todo = (text, key, o = {}) => (key && INFO[key] ? r(INFO[key], o) : r(`[รอข้อมูล: ${text}]`, { color: TODO, bold: true, ...o }));
const runs = (kids, o = {}) => (Array.isArray(kids) ? kids : [kids]).map((k) => (typeof k === 'string' ? r(k, o) : k));
const P = (kids, o = {}) => new Paragraph({ children: runs(kids, o.run), spacing: { after: o.after ?? 120, before: o.before ?? 0, line: o.line }, alignment: o.align, keepNext: o.keepNext ?? (typeof kids === 'string' && /[:：]\s*$/.test(kids)), pageBreakBefore: o.pageBreakBefore, indent: o.indent });
const H1 = (t, o = {}) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t, font: FONT })], pageBreakBefore: o.pageBreakBefore });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t, font: FONT })] });
const bullets = (arr, o = {}) => arr.map((t) => new Paragraph({ children: runs(t, o.run), numbering: { reference: 'dot', level: 0 }, spacing: { after: 40 } }));
let numInst = 0;
const nums = (arr, ref = 'num') => { const inst = ++numInst; return arr.map((t) => new Paragraph({ children: runs(t), numbering: { reference: ref, level: 0, instance: inst }, spacing: { after: 40 } })); };
const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const line = (c = LINE, s = 4) => ({ style: BorderStyle.SINGLE, size: s, color: c });
const BOX = { top: line(), bottom: line(), left: line(), right: line() };
const fill = (c) => (c ? { type: ShadingType.CLEAR, color: 'auto', fill: c } : undefined);
const cellPara = (c, o) => (c instanceof Paragraph || c instanceof Table ? c
  : new Paragraph({ children: runs(c, { size: o.size || SM, bold: o.bold, color: o.color }), alignment: o.align, spacing: { after: 0 }, keepNext: o.keep }));
const cell = (content, w, o = {}) => new TableCell({
  width: { size: w, type: WidthType.DXA }, borders: o.borders || BOX, columnSpan: o.span,
  margins: { top: 40, bottom: 40, left: 100, right: 100 }, verticalAlign: o.va || VerticalAlign.TOP, shading: fill(o.fill),
  children: cellKids(content, o),
});
// a cell holds: a string · an array of runs (one paragraph) · an array of paragraphs/tables · one paragraph
function cellKids(content, o) {
  if (Array.isArray(content) && content.some((x) => x instanceof TextRun)) return [new Paragraph({ children: runs(content, { size: o.size || SM }), alignment: o.align, spacing: { after: 0 }, keepNext: o.keep })];
  if (Array.isArray(content)) return content.length ? content.map((c) => cellPara(c, o)) : [cellPara('', o)];
  return [cellPara(content ?? '', o)];
}
/** rows: arrays of cells; a cell is a string, an array of runs ([r(..), r(..)]) or a list of paragraphs. */
const table = (cols, rows, o = {}) => new Table({
  width: { size: cols.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: cols, layout: TableLayoutType.FIXED,
  rows: rows.map((row, i) => new TableRow({ tableHeader: i === 0 && o.head !== false, cantSplit: !o.split, // split: long rows may break across pages (registers)
    children: row.map((c, j) => {
      const head = i === 0 && o.head !== false;
      const extra = { ...(o.keep && i < rows.length - 1 ? { keep: true } : {}), ...(o.cellOpt ? o.cellOpt(i, j, c) || {} : {}) };
      return cell(c, cols[j], head ? { fill: INDIGO, color: 'FFFFFF', bold: true, size: o.size, ...extra } : { size: o.size, fill: o.zebra && i % 2 === 0 ? SOFT2 : undefined, ...extra });
    }) })),
});
// a "label | value" table
const kv = (rows, w = [2800, TW - 2800]) => table(w, rows.map(([k, v]) => [[r(k, { bold: true, size: SM, color: PRI })], typeof v === 'string' ? v : v]), { head: false, cellOpt: (i, j) => (j === 0 ? { fill: SOFT } : {}) });
const pngSize = (file) => { const b = fs.readFileSync(path.join(DIR, 'img', file)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
const imgP = (file, wPx) => { const s = pngSize(file); return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, children: [new ImageRun({ type: 'png', data: fs.readFileSync(path.join(DIR, 'img', file)), transformation: { width: wPx, height: Math.round(wPx * s.h / s.w) } })] }); };
const caption = (t) => P(r(t, { size: 26, color: GREY, italics: true }), { align: AlignmentType.CENTER, after: 200 });
const note = (kids) => new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: [TW], layout: TableLayoutType.FIXED,
  rows: [new TableRow({ children: [new TableCell({ width: { size: TW, type: WidthType.DXA }, shading: fill('FFF4E5'), borders: { top: NONE, bottom: NONE, right: NONE, left: line(SUN, 24) }, margins: { top: 80, bottom: 80, left: 160, right: 120 },
    children: (Array.isArray(kids[0]) || typeof kids[0] === 'string' ? kids : [kids]).map((k) => new Paragraph({ children: runs(k, { size: SM }), spacing: { after: 40 } })) })] })] });
const gap = (after = 120) => new Paragraph({ children: [], spacing: { after } });
const sign = (people) => table(people.map(() => Math.floor(TW / people.length)), [people.map((p) => [
  P(r(' ', { size: SM }), { after: 600 }),
  P(r('ลงชื่อ ......................................................', { size: SM }), { align: AlignmentType.CENTER, after: 40 }),
  P(r(`( ${p.name || '......................................................'} )`, { size: SM }), { align: AlignmentType.CENTER, after: 40 }),
  P(r(p.role, { size: SM, bold: true, color: PRI }), { align: AlignmentType.CENTER, after: 40 }),
  P(r('วันที่ ........ / ........ / ............', { size: SM }), { align: AlignmentType.CENTER, after: 0 }),
])], { head: false });
const uatLine = () => { const n = (k) => UAT.results.filter((x) => x.result === k).length; return `ผ่าน ${n('pass')} · ผ่านบางส่วน ${n('partial')} · ทดสอบบนเครื่องผู้พัฒนาไม่ได้ ${n('na')} · ไม่ผ่าน ${n('fail')} (จาก ${UAT.results.length} กรณี ดู DOC-05)`; };
const resultTH = { pass: 'ผ่าน', partial: 'ผ่านบางส่วน', fail: 'ไม่ผ่าน', na: 'ทดสอบที่นี่ไม่ได้' };
const resultColor = { pass: GREEN, partial: AMBER, fail: RED, na: GREY };

// ---------- document frame ----------
function titleBlock(code, title, en, lead) {
  return [
    new Paragraph({ children: [new ImageRun({ type: 'png', data: fs.readFileSync(path.join(DIR, 'img/logo.png')), transformation: { width: 248, height: 36 } })], spacing: { after: 240 } }),
    new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: [TW], layout: TableLayoutType.FIXED,
      rows: [new TableRow({ children: [new TableCell({ width: { size: TW, type: WidthType.DXA }, shading: fill(INDIGO), borders: { top: NONE, left: NONE, right: NONE, bottom: line(SUN, 30) }, margins: { top: 260, bottom: 260, left: 340, right: 340 },
        children: [
          P(r(`ISO/IEC 29110 · ${code}`, { size: 28, bold: true, color: SUN }), { after: 60 }),
          P(r(title, { size: 56, bold: true, color: 'FFFFFF' }), { after: 0 }),
          P(r(en, { size: 34, color: 'DCE0F5' }), { after: 100 }),
          P(r(PROJECT, { size: 30, color: 'DCE0F5' }), { after: 0 }),
        ] })] })] }),
    gap(160),
    ...(lead ? [P(r(lead, { color: GREY }), { after: 200 })] : []),
  ];
}
function control(code, title, file, extra = []) {
  return [
    H2('ข้อมูลควบคุมเอกสาร'),
    kv([
      ['รหัสเอกสาร', `IPPS-${code}`], ['ชื่อเอกสาร', title], ['ชื่อไฟล์', file], ['เวอร์ชัน', VERSION], ['วันที่', TODAY],
      ['ผู้จัดทำ', [todo('ชื่อ-นามสกุล นักศึกษาฝึกงาน คนที่ 1', 'intern'), r(' และ ', { size: SM }), todo('ชื่อ-นามสกุล นักศึกษาฝึกงาน คนที่ 2', 'intern2'), r(' นักศึกษาฝึกงาน บริษัท ดินสอ แอดเวอร์ไทซิ่ง จำกัด', { size: SM })]],
      ['ผู้ตรวจทาน', [todo('ชื่อพี่เลี้ยง คนที่ 1', 'mentor'), r(' และ ', { size: SM }), todo('ชื่อพี่เลี้ยง คนที่ 2', 'mentor2'), r(' พี่เลี้ยง', { size: SM })]],
      ['สถานะ', 'ฉบับร่างเพื่อตรวจทาน (รอพี่เลี้ยงตรวจและลงนาม)'],
      ...extra,
    ]),
    gap(80),
    table([1300, 1900, 4246, 2300], [['เวอร์ชัน', 'วันที่', 'รายละเอียดการแก้ไข', 'ผู้แก้ไข'], [VERSION, FIRST_DATE, 'จัดทำครั้งแรก', 'นักศึกษาฝึกงาน'], ...(TODAY !== FIRST_DATE ? [[VERSION, TODAY, 'ฉบับร่าง ปรับข้อมูลอัตโนมัติตามงานล่าสุด (บันทึกการเปลี่ยนแปลง ผลทดสอบ ประวัติ Git) ยังไม่ขึ้นเวอร์ชันเพราะยังไม่ลงนาม', 'ระบบสร้างเอกสาร']] : [])]),
  ];
}
const styles = {
  default: { document: { run: { font: FONT, size: SZ } } },
  paragraphStyles: [
    { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 44, bold: true, color: INDIGO }, paragraph: { spacing: { before: 300, after: 140 }, keepNext: true, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: SUN, space: 4 } } } },
    { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 36, bold: true, color: PRI }, paragraph: { spacing: { before: 220, after: 100 }, keepNext: true } },
  ],
};
const numbering = { config: [
  { reference: 'dot', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] },
  { reference: 'num', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 340 } } } }] },
] };
function header(code) {
  return new Header({ children: [new Paragraph({ tabStops: [{ type: TabStopType.RIGHT, position: 9746 }], border: { bottom: line(LINE, 6) }, spacing: { after: 0 },
    children: [r('บริษัท ดินสอ แอดเวอร์ไทซิ่ง จำกัด', { size: 24, color: GREY }), r(`\tIPPS-${code} · เวอร์ชัน ${VERSION}`, { size: 24, color: GREY })] })] });
}
function footer(title) {
  return new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0 },
    children: [r(`${title} · ${PROJECT} · หน้า `, { size: 24, color: GREY }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 24, color: GREY }), r(' / ', { size: 24, color: GREY }), new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 24, color: GREY })] })] });
}
const portrait = { page: { size: { width: 11906, height: 16838 }, margin: { top: 1000, bottom: 900, left: 1080, right: 1080, header: 500, footer: 450 } } };
const landscape = { page: { size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE }, margin: { top: 1000, bottom: 900, left: 1080, right: 1080, header: 500, footer: 450 } } };
async function save(file, code, short, sections) {
  const doc = new Document({ creator: 'บริษัท ดินสอ แอดเวอร์ไทซิ่ง จำกัด', title: `${short} – ${PROJECT}`, styles, numbering,
    sections: sections.map((s) => ({ properties: s.landscape ? landscape : portrait, headers: { default: header(code) }, footers: { default: footer(short) }, children: s.children })) });
  fs.writeFileSync(path.join(OUT, file), await Packer.toBuffer(doc));
  console.log('wrote', file);
}

// ---------- facts used in several documents ----------
const people = [
  ['ผู้พัฒนา (นักศึกษาฝึกงาน 2 คน)', [todo('ชื่อ-นามสกุล คนที่ 1', 'intern'), r(' และ ', { size: SM }), todo('ชื่อ-นามสกุล คนที่ 2', 'intern2'), r(' · บริษัท ดินสอ แอดเวอร์ไทซิ่ง จำกัด', { size: SM })], 'วิเคราะห์ความต้องการ ออกแบบ เขียนโค้ด ทดสอบ จัดทำเอกสาร'],
  ['พี่เลี้ยง (2 คน)', [todo('ชื่อ-นามสกุล ตำแหน่ง คนที่ 1', 'mentorFull'), r(' และ ', { size: SM }), todo('ชื่อ-นามสกุล ตำแหน่ง คนที่ 2', 'mentor2Full')], 'กำหนดแนวทาง ตรวจทานเอกสารและโค้ด ช่วยปรับความสวยงามของ UI อนุมัติการเปลี่ยนแปลง'],
  ['ผู้ดูแลเอกสารกลาง', [todo('ชื่อ-นามสกุล', 'got')], 'รวบรวมและอัปโหลดเอกสารทั้งหมดขึ้น Google Drive ของทีม'],
  ['ผู้ว่าจ้าง / ผู้ตรวจรับงาน', [r('สถาบันนโยบายศึกษา มูลนิธิส่งเสริมนโยบายศึกษา · ', { size: SM }), todo('ชื่อผู้แทน ตำแหน่ง', 'clientFull')], 'ยืนยันขอบเขต ให้ข้อมูลที่รอยืนยัน ทดสอบ UAT และลงนามตรวจรับ'],
  ['อาจารย์ที่ปรึกษา', [todo('ชื่อ-นามสกุล สถานศึกษา', 'advisorFull')], 'รับการนำเสนอและประเมินผลการฝึกงาน'],
];
const pendingClient = [
  'เมนูเว็บบอร์ดเดิม (ลิงก์เสีย 404) จะตัดออกถาวรหรือทำใหม่',
  'หน้าภาษาอังกฤษ หน้ากิจกรรม และ IPPS e-Library อยู่ในขอบเขตหรือไม่ (ระบบมีให้แล้วจากข้อมูลเว็บเดิม)',
  'ช่องข้อมูลที่ต้องเก็บตอนสมัครสมาชิกเพิ่มเติม (ตอนนี้: ชื่อ นามสกุล หน่วยงาน อาชีพ อีเมล รหัสผ่าน)',
  'ผู้แก้ไขเนื้อหา (Editor) เผยแพร่ได้เองหรือไม่ และลบได้หรือไม่ (ตอนนี้: เผยแพร่ได้ ลบไม่ได้ ตั้งค่าได้)',
  'NFR-SEC-04 แถบคุกกี้และหน้านโยบายความเป็นส่วนตัว (เอาออกระหว่างพัฒนา) จะตัดออกจาก SRS หรือให้ใส่กลับ',
  'เกณฑ์ความเร็ว (NFR-PERF-01) และเบราว์เซอร์ที่ต้องรองรับ (NFR-USE-01)',
  'บัญชีเซิร์ฟเวอร์อีเมล (SMTP) คีย์ reCAPTCHA เซิร์ฟเวอร์และโดเมนที่จะใช้จริง',
  'โมดูลที่ต้องจัดทำคู่มือผู้ใช้ (User Manual) ตาม RTM ของ SRS (ตอนนี้: ส่งมอบคู่มือติดตั้ง DEPLOY.md และสาธิตการใช้งานตอนส่งมอบ)',
  'ยืนยันว่าข้อมูลเดิมที่นำเข้าครบตามที่ต้องการ (REQ-MIG-01 ให้ยืนยันจำนวนข้อมูลและผู้รับผิดชอบการย้ายข้อมูล ตอนนี้: ทีมพัฒนานำเข้าให้แล้ว)',
];

// =====================================================================================================
// DOC-01 Agreement
// =====================================================================================================
async function doc01() {
  const file = '01_Agreement_v1.0.docx';
  const H3 = (t) => P(r(t, { bold: true, color: INDIGO }), { before: 160, after: 80, keepNext: true });
  const scope = (rows) => table([2400, 5046, 2300], [['งาน', 'รายละเอียดที่จะส่งมอบ', 'อ้างอิง SRS'], ...rows], { zebra: true });
  const front = [
    ['สมัครสมาชิก', 'กรอก ชื่อ นามสกุล หน่วยงาน อาชีพ อีเมล รหัสผ่าน ระบบส่งลิงก์ยืนยันทางอีเมล (ใช้ได้ 24 ชั่วโมง) เข้าสู่ระบบไม่ได้จนกว่าจะยืนยัน', 'REQ-AUTH-01'],
    ['เข้าสู่ระบบ / ลืมรหัสผ่าน', 'เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน ขอลิงก์ตั้งรหัสผ่านใหม่ทางอีเมล (ใช้ได้ 1 ชั่วโมง ใช้ได้ครั้งเดียว)', 'REQ-AUTH-02'],
    ['หน้าโปรไฟล์สมาชิก', 'แก้ไขข้อมูลส่วนตัว เปลี่ยนรหัสผ่าน ดูประวัติการดาวน์โหลดของตนเอง', 'REQ-AUTH-03'],
    ['หน้าแรก', 'ป้ายประชาสัมพันธ์ (Banner) เนื้อหาแนะนำ บทความ จดหมายข่าว และสื่อการศึกษาที่ปรับปรุงล่าสุด', 'REQ-HOME-01'],
    ['เมนูหลัก 6 เมนู', 'หน้าแรก · เกี่ยวกับ IPPS · จดหมายข่าว · บทความ · สิ่งพิมพ์ · ติดต่อเรา', 'REQ-MENU-01'],
    ['เมนูย่อย', 'เกี่ยวกับ IPPS: IPPS in last year, เว็บไซต์แนะนำ · จดหมายข่าว: จากสถาบันนโยบายศึกษา, ติดตามประชาธิปไตย, ฉบับย้อนหลัง · บทความ: ปฏิรูปสังคม, ปฏิรูปการเมือง, ปุจฉา-วิสัชนา · สิ่งพิมพ์: สื่อการศึกษา, แนะนำสื่อความรู้', 'REQ-MENU-02 – 05'],
    ['ดาวน์โหลดเฉพาะสมาชิก', 'ผู้ที่ยังไม่เข้าสู่ระบบกด "ดาวน์โหลด" แล้วมีหน้าต่างให้เข้าสู่ระบบหรือสมัครสมาชิก เข้าสู่ระบบแล้วกลับหน้าเดิมเอง ระบบบันทึกประวัติดาวน์โหลดลงฐานข้อมูล', 'REQ-DL-01 – 03'],
    ['ค้นหาและกรอง', 'ค้นหาจากชื่อเรื่องหรือคำสำคัญ กรองตามหมวดหมู่และปีที่เผยแพร่', 'REQ-SRCH-01'],
    ['แบ่งปันเนื้อหา', 'ปุ่มแชร์ไป Facebook, LINE, X และปุ่มคัดลอกลิงก์ ในหน้าเนื้อหา', 'REQ-SHARE-01'],
    ['ติดต่อเรา', 'ข้อมูลติดต่อของสถาบัน แผนที่ แบบฟอร์มส่งข้อความพร้อม reCAPTCHA ข้อความเข้ากล่องข้อความในระบบหลังบ้าน', 'REQ-CONT-01'],
  ];
  const back = [
    ['จัดการเนื้อหา', 'เพิ่ม แก้ไข ลบ (ย้ายไปถังขยะ กู้คืนได้) และกำหนดสถานะเผยแพร่ / ฉบับร่าง ครบทุกเมนูหลักและหมวดย่อย (7 ส่วน 16 หมวด)', 'REQ-CMS-01'],
    ['เครื่องมือแก้ไขข้อความ', 'เครื่องมือแก้ไขข้อความ (Rich Text Editor) เมนูภาษาไทย แทรกรูปภาพ วิดีโอ ตาราง และลิงก์', 'REQ-CMS-02'],
    ['อัปโหลดไฟล์', 'อัปโหลดไฟล์เอกสาร PDF, DOCX, PPTX แนบกับเนื้อหา', 'REQ-FILE-01'],
    ['ไฟล์เฉพาะสมาชิก', 'เปิด / ปิด "บังคับเข้าสู่ระบบก่อนดาวน์โหลด" แยกรายไฟล์ ค่าเริ่มต้น = บังคับ', 'REQ-FILE-02'],
    ['จัดการสมาชิก', 'ดูรายชื่อ ค้นหา ดูประวัติดาวน์โหลดรายคน ระงับ และลบบัญชีสมาชิก', 'REQ-MEM-01'],
    ['กล่องข้อความ', 'อ่านข้อความที่ส่งมาจากหน้าติดต่อเรา', 'REQ-ADM-01'],
    ['สิทธิ์ผู้ดูแลระบบ', 'ผู้ดูแลระบบสูงสุด (Super Admin) จัดการได้ทุกส่วน ผู้แก้ไขเนื้อหา (Editor) จัดการได้เฉพาะเนื้อหาและไฟล์ (ตารางในข้อ 3.1.5)', 'REQ-ADM-02'],
    ['แดชบอร์ด', 'จำนวนสมาชิกทั้งหมด สมาชิกใหม่ การดาวน์โหลดรวม และอันดับเอกสารที่ดาวน์โหลดมากที่สุด', 'REQ-RPT-01'],
    ['รายงาน', 'ส่งออกรายงานเป็นไฟล์ Excel (.xlsx) และ CSV', 'REQ-RPT-02'],
    ['งานสนับสนุนการดูแลระบบ', 'ตั้งค่าอีเมลของระบบ บันทึกการทำงานของผู้ดูแล (ใครทำอะไร เมื่อไร) สำรองข้อมูลทั้งฐานข้อมูลด้วยคำสั่งเดียว', 'REQ-AUTH-01 – 02, NFR-MAINT-01'],
  ];
  const quality = [
    ['นำเข้าข้อมูลเดิม', 'บทความ จดหมายข่าว สิ่งพิมพ์ และไฟล์เดิมจากเว็บไซต์ www.fpps.or.th เข้าสู่ระบบใหม่ พร้อมหมวดหมู่ วันที่ และรูปภาพ', 'REQ-MIG-01'],
    ['แสดงผลตามขนาดจอ', 'ทุกหน้าใช้งานได้บนคอมพิวเตอร์ แท็บเล็ต และโทรศัพท์มือถือ (เบราว์เซอร์ที่ต้องรองรับ: รอยืนยันในข้อ 3.3)', 'NFR-USE-01'],
    ['ความเร็ว', 'หน้าเว็บโหลดเฉพาะข้อมูลที่ใช้ รูปภาพขนาดพอดี (เกณฑ์ที่วัดผลได้: รอยืนยันในข้อ 3.3)', 'NFR-PERF-01'],
    ['HTTPS', 'ระบบรองรับการทำงานหลัง HTTPS และตั้งค่าตามคู่มือ DEPLOY.md เมื่อติดตั้งบนเซิร์ฟเวอร์จริง', 'NFR-SEC-01'],
    ['รหัสผ่าน', 'เข้ารหัสรหัสผ่านด้วย scrypt ไม่เก็บรหัสผ่านจริง', 'NFR-SEC-02'],
    ['ป้องกันลิงก์ตรง', 'ตรวจสิทธิ์ (Session) ที่ฝั่งเซิร์ฟเวอร์ทุกครั้งก่อนส่งไฟล์เฉพาะสมาชิก', 'NFR-SEC-03'],
    ['คุกกี้และนโยบายความเป็นส่วนตัว', 'เอาออกระหว่างพัฒนาตามที่ตกลง จะตัดออกจาก SRS หรือใส่กลับ: รอยืนยันในข้อ 3.3', 'NFR-SEC-04'],
    ['ควบคุมเวอร์ชัน', 'เก็บโค้ดและเอกสารใน Git ทุกการเปลี่ยนแปลงผ่านขั้นตอนในข้อ 7', 'NFR-MAINT-01'],
  ];
  const deliver = [
    ['เอกสารตาม ISO/IEC 29110', 'DOC-01 ถึง DOC-05 ไฟล์ Word และ PDF รายละเอียดในข้อ 6', '–'],
    ['เอกสารการออกแบบ', 'เอกสาร Wireframe และคำอธิบายระบบ ผังเว็บไซต์ (อยู่ใน DOC-04)', 'RTM: Software Design'],
    ['ซอร์สโค้ด', 'โค้ดเว็บไซต์ ระบบหลังบ้าน และ API พร้อมประวัติการแก้ไขใน Git', 'NFR-MAINT-01'],
    ['คู่มือติดตั้ง', 'DEPLOY.md สำหรับผู้ให้บริการเซิร์ฟเวอร์: ติดตั้ง ตั้งค่า HTTPS อีเมล reCAPTCHA สำรองข้อมูล', '–'],
    ['ติดตั้งและสาธิต', 'ช่วยติดตั้งบนเซิร์ฟเวอร์ของผู้ว่าจ้าง สาธิตการใช้ระบบหลังบ้านให้เจ้าหน้าที่ตอนส่งมอบ', 'RTM: Acceptance Record'],
  ];
  const rolesFront = [
    ['สิ่งที่ทำได้', 'บุคคลทั่วไป (Guest)', 'สมาชิก (Member)'],
    ['อ่านเนื้อหาทุกหน้า ค้นหา แชร์', '✓', '✓'],
    ['สมัครสมาชิก', '✓', '–'],
    ['ดาวน์โหลดไฟล์ที่ไม่บังคับเข้าสู่ระบบ', '✓', '✓'],
    ['ดาวน์โหลดไฟล์เฉพาะสมาชิก', '–', '✓'],
    ['แก้ไขข้อมูลส่วนตัว เปลี่ยนรหัสผ่าน ดูประวัติดาวน์โหลด', '–', '✓'],
  ];
  const rolesBack = [
    ['สิ่งที่ทำได้ในระบบหลังบ้าน', 'ผู้แก้ไขเนื้อหา (Editor)', 'ผู้ดูแลระบบสูงสุด (Super Admin)'],
    ['ดู เพิ่ม และแก้ไขเนื้อหา', '✓', '✓'],
    ['เผยแพร่เนื้อหา', '✓ *', '✓'],
    ['ลบเนื้อหา', '–', '✓'],
    ['อัปโหลดไฟล์ ตั้งไฟล์เฉพาะสมาชิก', '✓', '✓'],
    ['แก้ไขหน้าคงที่ (เช่น เกี่ยวกับ IPPS) และวิดีโอ', '–', '✓'],
    ['จัดการสมาชิก', '–', '✓'],
    ['อ่านกล่องข้อความ', '–', '✓'],
    ['จัดการบัญชีผู้ดูแลระบบและสิทธิ์', '–', '✓'],
    ['ดูรายงาน ส่งออก Excel / CSV', '–', '✓'],
    ['ดูบันทึกการทำงานของผู้ดูแล', '–', '✓'],
  ];
  const extras = [
    'ตัวอ่าน e-Book: เปิดอ่านไฟล์ PDF แบบพลิกหน้าในเว็บ ซูม ค้นหาข้อความในเล่ม',
    'หน้าแนะนำก่อนเข้าเว็บ (Intro) และลูกเล่นการแสดงผล ซึ่งเปิด / ปิดได้ในไฟล์ตั้งค่า',
    'หน้าภาษาอังกฤษของเมนูและข้อความบนหน้าเว็บ (ไม่รวมการแปลเนื้อหาบทความ)',
    'หน้ากิจกรรม IPPS e-Library และวิดีโอ จากข้อมูลเว็บไซต์เดิม',
    'ถังขยะกู้คืนเนื้อหา บันทึกการทำงานของผู้ดูแล และคำสั่งสำรองข้อมูล',
  ];
  const outScope = [
    ['งานที่ไม่ทำ', 'เหตุผล / ผู้รับผิดชอบแทน'],
    ['ค่าเช่าเซิร์ฟเวอร์ โดเมน และใบรับรอง SSL', 'ผู้ว่าจ้างเป็นผู้จัดหา ทีมพัฒนาช่วยติดตั้งตามคู่มือ DEPLOY.md'],
    ['บัญชีเซิร์ฟเวอร์อีเมล (SMTP) และคีย์ Google reCAPTCHA ของสถาบัน', 'ผู้ว่าจ้างเป็นผู้สมัคร ทีมพัฒนาช่วยตั้งค่าในระบบ'],
    ['ผลิตเนื้อหาใหม่ เขียนบทความ ถ่ายภาพ หาไฟล์ต้นฉบับที่เว็บไซต์เดิมไม่มี (เช่น ไฟล์ MP4 ของวิดีโอ ภาพจริงแทนภาพหน้าจอเว็บเดิม)', 'เป็นงานของเจ้าหน้าที่สถาบัน ใส่เองผ่านระบบหลังบ้านได้'],
    ['แปลเนื้อหาบทความ จดหมายข่าว และสิ่งพิมพ์ทั้งหมดเป็นภาษาอังกฤษ', 'ระบบแปลเฉพาะเมนูและข้อความบนหน้าเว็บ'],
    ['พัฒนาเว็บบอร์ดใหม่ หรือย้ายข้อมูลเว็บบอร์ดเดิม', 'เว็บบอร์ดเดิมลิงก์เสีย (404) ไม่มีข้อมูลให้ย้าย ถ้าต้องการ ให้ขอเปลี่ยนแปลงตามข้อ 7 (ดูข้อ 3.3)'],
    ['แอปพลิเคชันบนมือถือ (iOS / Android)', 'ระบบเป็นเว็บที่แสดงผลตามขนาดจอแทน'],
    ['งานที่เสนอไว้แต่ยังไม่ได้ตกลง: เข้าสู่ระบบสองขั้นตอน ตอบกลับข้อความจากในระบบ ตั้งเวลาเผยแพร่', 'ทำได้เมื่อผ่านการขอเปลี่ยนแปลงตามข้อ 7'],
    ['เชื่อมต่อระบบภายนอกที่ SRS ไม่ได้ระบุ เช่น รับชำระเงิน เข้าสู่ระบบด้วย Facebook / Google ส่งอีเมลจดหมายข่าวถึงสมาชิกจำนวนมาก', 'ไม่อยู่ใน SRS'],
    ['ทดสอบเจาะระบบ (Penetration Test) และทดสอบรับผู้ใช้จำนวนมาก (Load Test)', 'ทีมพัฒนาทดสอบตามกรณีใน DOC-05 ถ้าต้องการ ใช้ผู้ให้บริการเฉพาะทาง'],
    ['งานการตลาด โฆษณา และปรับอันดับการค้นหา (SEO) เชิงลึก', 'ไม่อยู่ใน SRS'],
    ['การดูแลระบบหลังส่งมอบ (Maintenance) และแก้ไขงานหลังตรวจรับ', 'ถ้าต้องการ ให้ทำข้อตกลงแยก'],
  ];
  const assume = [
    'SRS เว็บไซต์ใหม่ของสถาบันนโยบายศึกษา (25 FR + 7 NFR พร้อม RTM) ที่ทีมพัฒนาได้รับเมื่อ 25 พฤศจิกายน 2569 เป็นฐานของขอบเขตงานทั้งหมด',
    'ข้อมูลเดิมที่นำเข้า คือข้อมูลที่เปิดดูได้บนเว็บไซต์ www.fpps.or.th ณ วันที่คัดลอก เพราะเว็บไซต์เดิมไม่มีฐานข้อมูลหรือ API ให้ใช้',
    'เนื้อหา รูปภาพ และไฟล์บนเว็บไซต์เดิมเป็นของสถาบัน นำมาใช้ในเว็บไซต์ใหม่ได้',
    'ผู้ว่าจ้างจัดหาเซิร์ฟเวอร์ที่ติดตั้ง Node.js 22.13 ขึ้นไปได้ พร้อมโดเมน ใบรับรอง SSL บัญชีอีเมล (SMTP) และคีย์ reCAPTCHA ก่อนวันติดตั้ง',
    'ผู้ว่าจ้างส่งผู้แทนตอบเรื่องในข้อ 3.3 ทดสอบ UAT และลงนามตรวจรับ ภายในช่วงฝึกงาน',
  ];
  const limits = [
    'ระยะเวลาจำกัดตามช่วงฝึกงาน งานต้องตรวจรับให้เสร็จก่อนวันสิ้นสุดฝึกงาน (ข้อ 4)',
    'ทีมพัฒนาเป็นนักศึกษาฝึกงาน ทำงานภายใต้การดูแลของพี่เลี้ยง การตัดสินใจที่กระทบขอบเขตต้องผ่านพี่เลี้ยง',
    'การทดสอบก่อนส่งทำบนเครื่องผู้พัฒนาด้วย Chrome แบบไม่มีหน้าจอและการจำลองขนาดจอ ยังไม่ได้ทดสอบบนอุปกรณ์จริงทุกรุ่นและบนเซิร์ฟเวอร์จริง',
    'อีเมลจริงและ reCAPTCHA ทำงานได้เมื่อผู้ว่าจ้างให้บัญชีและคีย์แล้ว ระหว่างนี้ระบบเก็บอีเมลเป็นไฟล์เพื่อการทดสอบ',
    'ระบบใช้ฐานข้อมูล SQLite ไฟล์เดียว ไม่ต้องติดตั้งเซิร์ฟเวอร์ฐานข้อมูลแยก (รายละเอียดใน DOC-02 และ DOC-04)',
  ];
  const milestones = [
    ['จุดตรวจ', 'ผลที่ต้องได้', 'กำหนด', 'ผู้ยืนยัน'],
    ['M1', 'ได้รับ SRS เริ่มวิเคราะห์และพัฒนา', '25 พ.ย. 2569', 'พี่เลี้ยง'],
    ['M2', 'โครงหน้าเว็บตามผังใหม่ และนำเข้าข้อมูลเดิมครบ', 'ภายใน 1 ธ.ค. 2569', 'พี่เลี้ยง'],
    ['M3', 'หน้าเว็บและระบบหลังบ้านครบ 3 ช่วง', 'ภายใน 11 ธ.ค. 2569', 'พี่เลี้ยง'],
    ['M4', 'เอกสาร ISO/IEC 29110 ครบ 5 รายการ และทดสอบก่อนส่งตรวจรับ', 'ภายใน 15 ธ.ค. 2569', 'พี่เลี้ยง'],
    ['M5', 'ได้คำตอบเรื่องที่รอยืนยันครบ (ข้อ 3.3)', [todo('วันที่', 'accept'), r(' หรือก่อนหน้า', { size: SM })], 'ผู้ว่าจ้าง'],
    ['M6', 'ผู้ว่าจ้างทดสอบ UAT ติดตั้งจริง และลงนามตรวจรับ (DOC-05)', [todo('วันตรวจรับงาน', 'accept')], 'ผู้ว่าจ้าง'],
    ['M7', 'นำเสนอผลงานต่ออาจารย์ที่ปรึกษา', [r('ภายใน ', { size: SM }), todo('วันสิ้นสุดฝึกงาน', 'end')], 'อาจารย์ที่ปรึกษา'],
  ];
  const raci = [
    ['งาน', 'ผู้พัฒนา', 'พี่เลี้ยง', 'ผู้ดูแลเอกสาร', 'ผู้ว่าจ้าง', 'อาจารย์'],
    ['วิเคราะห์ความต้องการ จัดทำข้อตกลงนี้', 'R', 'A', 'I', 'C', 'I'],
    ['ตอบเรื่องที่รอยืนยัน (ข้อ 3.3)', 'C', 'C', '–', 'R/A', '–'],
    ['ออกแบบผังเว็บไซต์และหน้าจอ', 'R', 'A', '–', 'C', '–'],
    ['ปรับความสวยงามของ UI', 'C', 'R/A', '–', 'I', '–'],
    ['เขียนโค้ดเว็บไซต์และระบบหลังบ้าน', 'R', 'A', '–', '–', '–'],
    ['นำเข้าข้อมูลเดิม', 'R', 'A', '–', 'C', '–'],
    ['ทดสอบก่อนส่งตรวจรับ', 'R', 'A', '–', 'I', '–'],
    ['จัดทำเอกสาร DOC-01 ถึง DOC-05', 'R', 'A', 'I', 'I', 'I'],
    ['รวบรวมและอัปโหลดเอกสารขึ้น Google Drive', 'C', 'I', 'R/A', '–', '–'],
    ['พิจารณาคำขอเปลี่ยนแปลง (ข้อ 7)', 'R', 'A', 'I', 'C / A *', '–'],
    ['ทดสอบ UAT และลงนามตรวจรับ', 'C', 'C', 'I', 'R/A', 'I'],
    ['ประเมินผลการฝึกงาน', 'I', 'C', '–', '–', 'R/A'],
  ];
  const files = [
    ['รหัส', 'ผลงาน', 'ชื่อไฟล์'],
    ['DOC-00', 'สารบัญเอกสารและเช็กลิสต์', '00_DocumentIndex_Checklist_v1.0'],
    ['DOC-01', 'ข้อตกลงโครงการ (ฉบับนี้)', '01_Agreement_v1.0'],
    ['DOC-02', 'แผนการดำเนินงาน', '02_ProjectPlan_v1.0'],
    ['DOC-03', 'บันทึกการประชุม และทะเบียนการเปลี่ยนแปลง', '03_MeetingRecord_20261215'],
    ['DOC-04', 'การออกแบบระบบและผังเว็บไซต์ + เอกสาร Wireframe', '04_SoftwareDesign_Sitemap_v1.0 · 04_SoftwareDesign_Wireframe_v1.0'],
    ['DOC-05', 'การทดสอบและบันทึกการตรวจรับงาน', '05_UAT_AcceptanceRecord_v1.0'],
    ['รวมเล่ม', 'เอกสารทุกฉบับรวมเป็น PDF ไฟล์เดียว', 'รวมเอกสาร_ISO29110_v1.0.pdf'],
    ['ซอฟต์แวร์', 'ซอร์สโค้ดเว็บไซต์และระบบหลังบ้าน คู่มือติดตั้ง DEPLOY.md', 'ที่เก็บ Git ส่วนตัว ipps-website'],
  ];
  const crFields = [
    ['ช่อง', 'สิ่งที่บันทึก'],
    ['เลขที่คำขอ', 'CR-001, CR-002, … เรียงตามวันที่ขอ'],
    ['วันที่ขอ / ผู้ขอ', 'วันที่ และชื่อผู้ขอพร้อมบทบาท (ผู้ว่าจ้าง พี่เลี้ยง หรือผู้พัฒนา)'],
    ['เรื่องที่ขอเปลี่ยน', 'สิ่งที่มีอยู่ตอนนี้ และสิ่งที่ต้องการให้เป็น'],
    ['เหตุผล', 'ทำไมต้องเปลี่ยน'],
    ['ผลกระทบ', 'ขอบเขต (ข้อ 3) เวลา (ข้อ 4) REQ ที่เกี่ยวข้อง และเอกสารที่ต้องแก้'],
    ['ระดับ', 'เล็ก / กลาง / ใหญ่ ตามตารางข้อ 7.3'],
    ['ผลการพิจารณา', 'อนุมัติ · ไม่อนุมัติ · เลื่อนไปหลังส่งมอบ พร้อมชื่อผู้อนุมัติและวันที่'],
    ['การดำเนินการ', 'วันที่แก้เสร็จ ข้อความบันทึกใน Git และเวอร์ชันเอกสารใหม่'],
  ];
  const crLevels = [
    ['ระดับ', 'ลักษณะ', 'ผู้อนุมัติ'],
    ['เล็ก', 'ไม่กระทบ REQ และวันส่งมอบ เช่น แก้ข้อความ สี ตำแหน่ง รูปภาพ', 'พี่เลี้ยง'],
    ['กลาง', 'เปลี่ยนวิธีทำงานของ REQ ที่มีอยู่ แต่ไม่กระทบวันส่งมอบ', 'พี่เลี้ยง แล้วแจ้งผู้ว่าจ้างให้รับทราบ'],
    ['ใหญ่', 'เพิ่มหรือตัดความต้องการ หรือกระทบวันตรวจรับ', 'ผู้ว่าจ้างเห็นชอบเป็นลายลักษณ์อักษร และออกข้อตกลงนี้ฉบับใหม่ (v2.0)'],
  ];
  const glossary = [
    ['คำ', 'ความหมาย'],
    ['SRS', 'Software Requirements Specification เอกสารข้อกำหนดความต้องการของซอฟต์แวร์'],
    ['FR / REQ', 'ความต้องการด้านการทำงาน (Functional Requirement) มีรหัสขึ้นต้นด้วย REQ-'],
    ['NFR', 'ความต้องการด้านที่ไม่เกี่ยวกับการทำงาน เช่น ความปลอดภัย ความเร็ว (Non-Functional Requirement)'],
    ['RTM', 'ตารางตรวจสอบความสอดคล้องของความต้องการ (Requirements Traceability Matrix)'],
    ['In-Scope / Out-of-Scope', 'สิ่งที่อยู่ในขอบเขตงาน / สิ่งที่ไม่อยู่ในขอบเขตงาน'],
    ['Scope Creep', 'งานที่ค่อย ๆ เพิ่มเกินขอบเขตโดยไม่ผ่านการตกลง เอกสารนี้ป้องกันด้วยข้อ 3 และข้อ 7'],
    ['CR', 'คำขอเปลี่ยนแปลง (Change Request)'],
    ['Baseline', 'เอกสารฉบับที่ลงนามแล้ว ใช้เป็นฐานเทียบเมื่อมีการเปลี่ยนแปลง'],
    ['CMS / ระบบหลังบ้าน', 'ระบบที่เจ้าหน้าที่ใช้จัดการเนื้อหา ไฟล์ สมาชิก และรายงาน (Content Management System)'],
    ['UAT', 'การทดสอบการยอมรับโดยผู้ใช้ (User Acceptance Test) ทำโดยผู้แทนผู้ว่าจ้างก่อนตรวจรับ'],
    ['Super Admin / Editor', 'ผู้ดูแลระบบสูงสุด / ผู้แก้ไขเนื้อหา'],
    ['Responsive', 'การแสดงผลที่ปรับตามขนาดจอ คอมพิวเตอร์ แท็บเล็ต มือถือ'],
    ['PDPA', 'พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562'],
    ['SMTP / reCAPTCHA', 'เซิร์ฟเวอร์สำหรับส่งอีเมล / ระบบของ Google ที่ช่วยกันข้อความขยะจากโปรแกรมอัตโนมัติ'],
  ];

  await save(file, 'DOC-01', 'ข้อตกลงโครงการ', [{ children: [
    ...titleBlock('DOC-01', 'ข้อตกลงโครงการ', 'Project Agreement', 'เอกสารนี้ระบุชื่อโครงการ วัตถุประสงค์ ขอบเขตงาน (ทำ / ไม่ทำ) ระยะเวลา ผู้รับผิดชอบ เกณฑ์การตรวจรับ และวิธีขอเปลี่ยนแปลงงาน เพื่อให้ทุกฝ่ายเข้าใจตรงกันตั้งแต่ต้น ป้องกันงานงอกนอกขอบเขต (Scope Creep) และใช้เป็นฐานของการตรวจรับงาน'),
    ...control('DOC-01', 'ข้อตกลงโครงการ (Agreement)', file, [
      ['เอกสารอ้างอิง', 'SRS เว็บไซต์ใหม่ของสถาบันนโยบายศึกษา (ISO/IEC 29110 Basic Profile) 25 FR + 7 NFR พร้อม RTM · แนวทางสรุปเอกสารสำคัญตามมาตรฐาน ISO/IEC 29110 (v2)'],
      ['เอกสารที่เกี่ยวข้อง', 'DOC-02 แผนการดำเนินงาน · DOC-03 บันทึกการประชุมและทะเบียนการเปลี่ยนแปลง · DOC-05 การทดสอบและบันทึกการตรวจรับงาน'],
    ]),

    H1('1. ชื่อโครงการ', { pageBreakBefore: true }),
    kv([
      ['ชื่อโครงการ (ไทย)', PROJECT],
      ['ชื่อโครงการ (อังกฤษ)', 'New Website Development for the Institute of Public Policy Studies (IPPS)'],
      ['ชื่อย่อในเอกสาร', 'เว็บไซต์ IPPS'],
      ['รหัสโครงการ', [todo('รหัสโครงการ (SRS 1.3 ยังรอข้อมูล)', 'code')]],
      ['ประเภทงาน', 'พัฒนาเว็บไซต์และระบบบริหารจัดการเนื้อหา (Web-based) ตามมาตรฐาน ISO/IEC 29110 Basic Profile'],
      ['ผู้ว่าจ้าง (Customer)', 'สถาบันนโยบายศึกษา มูลนิธิส่งเสริมนโยบายศึกษา'],
      ['ผู้พัฒนา (Supplier)', 'บริษัท ดินสอ แอดเวอร์ไทซิ่ง จำกัด (พัฒนาโดยนักศึกษาฝึกงาน ภายใต้การดูแลของพี่เลี้ยง)'],
      ['เว็บไซต์เดิม', 'www.fpps.or.th'],
    ]),
    gap(80),
    note([[r('ชื่อโครงการต้องตรงกันทุกเอกสาร  ', { bold: true, size: SM }), r(`ชื่อ "${PROJECT}" ใช้ในหัวเอกสาร ท้ายหน้า และหน้าปกของ DOC-00 ถึง DOC-05 ทุกฉบับ เพราะเครื่องมือสร้างเอกสารอ่านชื่อจากค่าเดียวกัน ถ้าจะเปลี่ยนชื่อ ให้ขอเปลี่ยนแปลงตามข้อ 7`, { size: SM })]]),
    H2('1.1 ความเป็นมา'),
    P('สถาบันนโยบายศึกษาเผยแพร่องค์ความรู้ บทความ จดหมายข่าว สิ่งพิมพ์ และสื่อการศึกษาผ่านเว็บไซต์เดิม www.fpps.or.th สถาบันต้องการเว็บไซต์ใหม่ที่จัดเมนูตามผังเว็บไซต์ใหม่ของสถาบัน แสดงผลได้ทุกขนาดจอ มีระบบสมาชิกสำหรับดาวน์โหลดเอกสาร และมีระบบหลังบ้านให้เจ้าหน้าที่ดูแลเนื้อหาได้เอง โดยย้ายข้อมูลเดิมทั้งหมดมาด้วย'),
    P('ความต้องการทั้งหมดระบุไว้ใน SRS ซึ่งมีความต้องการด้านการทำงาน 25 ข้อ (REQ) ความต้องการด้านที่ไม่เกี่ยวกับการทำงาน 7 ข้อ (NFR) และตาราง RTM ทีมพัฒนาได้รับ SRS เมื่อ 25 พฤศจิกายน 2569 รายการความต้องการทั้งหมดอยู่ในภาคผนวก ก'),

    H1('2. วัตถุประสงค์'),
    H2('2.1 วัตถุประสงค์ของโครงการ'),
    ...nums([
      'พัฒนาเว็บไซต์ใหม่ของสถาบันนโยบายศึกษาให้เป็นแหล่งเผยแพร่องค์ความรู้ บทความ จดหมายข่าว สิ่งพิมพ์ และสื่อการศึกษา ตามผังเว็บไซต์ใหม่ของสถาบัน',
      'ให้ใช้งานได้ดีบนคอมพิวเตอร์ แท็บเล็ต และโทรศัพท์มือถือ (Responsive)',
      'มีระบบสมาชิก เพื่อให้ดาวน์โหลดเอกสารและสื่อความรู้ได้ และสถาบันรู้สถิติการใช้งาน',
      'มีระบบหลังบ้าน (CMS) ให้เจ้าหน้าที่จัดการเนื้อหา ไฟล์ สมาชิก ข้อความ และดูรายงานได้เอง',
      'ย้ายข้อมูลเดิมทั้งหมดจากเว็บไซต์ www.fpps.or.th เข้าสู่ระบบใหม่',
    ]),
    H2('2.2 ตัวชี้วัดความสำเร็จ'),
    P('วัตถุประสงค์แต่ละข้อวัดผลด้วยกรณีทดสอบใน DOC-05 ดังนี้:', { after: 60 }),
    table([800, 5246, 3700], [['ข้อ', 'ตัวชี้วัด', 'ตรวจด้วย (DOC-05)'],
      ['1', 'เมนูหลัก 6 เมนูและหน้าย่อยครบตามผังเว็บไซต์ใหม่ เนื้อหาทุกหมวดเปิดอ่านได้ หน้าแรกแสดงเนื้อหาล่าสุด', 'TC-04 หน้าแรก · TC-05 เมนู · TC-09 ค้นหา'],
      ['2', 'ทุกหน้าแสดงผลครบ ไม่ล้นจอ บนคอมพิวเตอร์ แท็บเล็ต และมือถือ', 'TC-22 แสดงผลตามขนาดจอ'],
      ['3', 'สมัคร ยืนยันอีเมล เข้าสู่ระบบ ดาวน์โหลด และบันทึกประวัติได้ครบ ไฟล์เฉพาะสมาชิกเปิดผ่านลิงก์ตรงไม่ได้', 'TC-01 – 03 · TC-06 – 08 · TC-26'],
      ['4', 'เจ้าหน้าที่เพิ่ม แก้ไข ลบ เผยแพร่เนื้อหา อัปโหลดไฟล์ จัดการสมาชิก อ่านข้อความ และส่งออกรายงานได้เอง โดยไม่ต้องแก้โค้ด', 'TC-12 – 20'],
      ['5', 'บทความ จดหมายข่าว สิ่งพิมพ์ และไฟล์เดิมอยู่ในระบบใหม่ครบ เมื่อตรวจนับเทียบกับเว็บไซต์เดิม', 'TC-21 นำเข้าข้อมูลเดิม'],
    ], { zebra: true }),

    H1('3. ขอบเขตงาน'),
    P('ขอบเขตงานยึดตาม SRS งานที่ไม่อยู่ในข้อ 3.1 ถือว่าอยู่นอกขอบเขต ถ้าต้องการให้ทำ ต้องผ่านขั้นตอนขอเปลี่ยนแปลงในข้อ 7 ก่อน'),
    H2('3.1 สิ่งที่ทำ (In-Scope)'),
    H3('3.1.1 หน้าเว็บไซต์ (สำหรับบุคคลทั่วไปและสมาชิก)'),
    scope(front),
    H3('3.1.2 ระบบหลังบ้าน (CMS) สำหรับเจ้าหน้าที่'),
    scope(back),
    H3('3.1.3 ข้อมูล คุณภาพ และความปลอดภัย'),
    scope(quality),
    H3('3.1.4 เอกสารและการส่งมอบ'),
    scope(deliver),
    H3('3.1.5 สิทธิ์การใช้งานตามบทบาท'),
    P('หน้าเว็บไซต์ (SRS ข้อ 2.1):', { after: 60 }),
    table([5146, 2300, 2300], rolesFront, { zebra: true, cellOpt: (i, j) => (j > 0 ? { align: AlignmentType.CENTER } : {}) }),
    gap(80),
    P('ระบบหลังบ้าน (REQ-ADM-02):', { after: 60 }),
    table([5146, 2300, 2300], rolesBack, { zebra: true, cellOpt: (i, j) => (j > 0 ? { align: AlignmentType.CENTER } : {}) }),
    P(r('* SRS ระบุว่าผู้แก้ไขเนื้อหา "เพิ่มหรือแก้ไขได้เฉพาะเนื้อหา" ตอนนี้ตั้งให้เผยแพร่เองได้ และปิดได้ด้วยค่าตั้งค่าเดียว รอผู้ว่าจ้างยืนยันในข้อ 3.3', { size: SM, color: GREY }), { before: 60 }),
    H3('3.1.6 ส่วนเสริมที่ทำเพิ่มจาก SRS'),
    P('ส่วนต่อไปนี้ทำไว้แล้วและส่งมอบพร้อมระบบ แต่ไม่ใช่เกณฑ์ตรวจรับ ถ้าผู้ว่าจ้างไม่ต้องการ ปิดหรือเอาออกได้ ส่วนที่ SRS ระบุว่ารอยืนยัน (หน้าภาษาอังกฤษ กิจกรรม e-Library) ให้ตัดสินตามข้อ 3.3:', { after: 60 }),
    ...bullets(extras),

    H2('3.2 สิ่งที่ไม่ทำ (Out-of-Scope)'),
    table([5046, 4700], outScope, { zebra: true }),

    H2('3.3 เรื่องที่รอยืนยันกับผู้ว่าจ้าง'),
    P('เรื่องต่อไปนี้ SRS ระบุว่า "รอยืนยันกับลูกค้า" หรือมีการเปลี่ยนแปลงระหว่างพัฒนา ต้องได้คำตอบก่อนลงนามตรวจรับ (DOC-05):', { after: 60 }),
    ...nums(pendingClient),
    P(r('ระหว่างรอคำตอบ ระบบใช้ค่าที่เขียนไว้ในวงเล็บ คำตอบที่ได้ให้บันทึกใน DOC-03 ถ้าคำตอบทำให้ขอบเขตเปลี่ยน ให้ปรับเอกสารนี้ตามข้อ 7', { size: SM, color: GREY }), { before: 60 }),

    H2('3.4 สมมติฐาน (Assumptions)'),
    ...bullets(assume),
    H2('3.5 ข้อจำกัด (Constraints)'),
    ...bullets(limits),

    H1('4. ระยะเวลาดำเนินงาน'),
    H2('4.1 กรอบเวลา'),
    kv([
      ['วันเริ่มโครงการ', '25 พฤศจิกายน 2569 (วันที่ได้รับ SRS และเริ่มพัฒนา)'],
      ['ช่วงฝึกงาน', [todo('วันเริ่มฝึกงาน – วันสิ้นสุดฝึกงาน', 'period')]],
      ['วันสิ้นสุดโครงการ (ตรวจรับ)', [todo('วันที่ตกลงตรวจรับงาน ต้องอยู่ในช่วงฝึกงาน', 'accept')]],
      ['แผนงานละเอียด', 'DOC-02 แผนการดำเนินงาน (รายสัปดาห์ พร้อมสถานะ)'],
    ]),
    P(r('วันเริ่มโครงการ ระยะงาน และวันตรวจรับต้องอยู่ในช่วงฝึกงาน ถ้าช่วงฝึกงานเปลี่ยน ให้ปรับข้อ 4 ตามข้อ 7', { size: SM, color: GREY }), { before: 60 }),
    H2('4.2 ระยะงาน'),
    table([3200, 2300, 2746, 1500], [['ระยะ', 'ช่วงเวลา', 'ผลงานที่ส่งมอบ', 'ผู้ตรวจ'],
      ['1. วิเคราะห์ ออกแบบ นำเข้าข้อมูล', '25 พ.ย. – 1 ธ.ค. 2569', 'โครงหน้าเว็บ ข้อมูลเดิมครบ', 'พี่เลี้ยง'],
      ['2. พัฒนาหน้าเว็บและระบบหลังบ้าน', '2 – 11 ธ.ค. 2569', 'เว็บไซต์ + ระบบหลังบ้าน 3 ช่วง', 'พี่เลี้ยง'],
      ['3. เอกสารและทดสอบ', '8 – 15 ธ.ค. 2569', 'Wireframe เอกสาร ISO 5 รายการ ผลทดสอบ', 'พี่เลี้ยง'],
      ['4. ตรวจรับ ติดตั้ง และนำเสนอ', [todo('วันที่', 'accept')], 'UAT ลงนาม ติดตั้งจริง นำเสนออาจารย์', 'ผู้ว่าจ้าง'],
    ], { zebra: true }),
    H2('4.3 จุดตรวจสำคัญ (Milestones)'),
    table([1000, 4646, 2600, 1500], milestones, { zebra: true }),
    H2('4.4 การรายงานความคืบหน้า'),
    ...bullets([
      'ผู้พัฒนารายงานความคืบหน้าและปัญหาให้พี่เลี้ยงตามรอบที่นัด',
      'การประชุมกับพี่เลี้ยงหรือผู้ว่าจ้างทุกครั้ง บันทึกใน DOC-03 (วาระ ข้อสรุป งานที่ต้องทำ ผู้รับผิดชอบ กำหนดเสร็จ)',
      'สถานะงานรายสัปดาห์ดูได้ใน DOC-02 และประวัติการแก้ไขโค้ดดูได้ใน Git',
      'เอกสาร ISO ทุกฉบับสร้างใหม่จากข้อมูลกลางเมื่อมีงานใหม่ ข้อมูลในเอกสารจึงตรงกับงานจริงเสมอ',
    ]),

    H1('5. ผู้รับผิดชอบและช่องทางลงนาม'),
    H2('5.1 ผู้เกี่ยวข้องและหน้าที่'),
    table([2400, 3346, 4000], [['บทบาท', 'ชื่อ', 'หน้าที่'], ...people.map(([a, b, c]) => [a, b, c])], { zebra: true }),
    H2('5.2 ตารางความรับผิดชอบ (RACI)'),
    P(r('R = ผู้ลงมือทำ · A = ผู้อนุมัติ / รับผิดชอบผลสุดท้าย · C = ผู้ให้ความเห็น · I = ผู้รับทราบ', { size: SM, color: GREY }), { after: 60 }),
    table([3746, 1200, 1200, 1200, 1200, 1200], raci, { zebra: true, size: XS, cellOpt: (i, j) => (j > 0 ? { align: AlignmentType.CENTER } : {}) }),
    P(r('* ผู้ว่าจ้างให้ความเห็น (C) ในคำขอทั่วไป และต้องเห็นชอบ (A) เมื่อคำขอกระทบขอบเขตที่ตกลงไว้ (ระดับใหญ่ ข้อ 7.3)', { size: SM, color: GREY }), { before: 60 }),
    H2('5.3 ช่องทางติดต่อและการลงนาม'),
    ...nums([
      'งานประจำวัน: ผู้พัฒนาติดต่อพี่เลี้ยงผ่านช่องทางสื่อสารที่ทีมกำหนด',
      'เรื่องขอบเขตและการตัดสินใจ: ผู้พัฒนาสรุปเรื่อง พี่เลี้ยงนำไปคุยกับผู้แทนผู้ว่าจ้าง แล้วบันทึกผลใน DOC-03',
      'การลงนาม: พิมพ์เอกสารฉบับล่าสุด ลงนามตามลำดับ ผู้พัฒนา → พี่เลี้ยง → ผู้แทนผู้ว่าจ้าง ในข้อ 10',
      'สแกนฉบับที่ลงนามครบเป็น PDF ส่งให้ผู้ดูแลเอกสารกลางอัปโหลดขึ้น Google Drive ของทีม ฉบับนี้ใช้เป็นฐาน (Baseline) ของการตรวจรับและการขอเปลี่ยนแปลง',
    ]),

    H1('6. ผลงานและเอกสารที่ส่งมอบ'),
    H2('6.1 รายการผลงาน'),
    table([1500, 4846, 3400], files, { zebra: true }),
    H2('6.2 การตั้งชื่อไฟล์และเวอร์ชัน'),
    ...bullets([
      'รูปแบบชื่อไฟล์: ลำดับ 2 หลัก_ชื่อเอกสารภาษาอังกฤษ_vเวอร์ชัน เช่น 01_Agreement_v1.0.docx (ตามแนวทางของพี่เลี้ยง)',
      'บันทึกการประชุมใช้วันที่แทนเวอร์ชัน เช่น 03_MeetingRecord_20261215',
      'ทุกฉบับมีทั้งไฟล์ Word (.docx) สำหรับแก้ไข และ PDF สำหรับส่งและพิมพ์',
      'ก่อนลงนาม เอกสารเป็นฉบับร่าง v1.0 สร้างใหม่ได้เรื่อย ๆ โดยไม่ขึ้นเวอร์ชัน และบันทึกวันที่ปรับในตารางประวัติการแก้ไข',
      'หลังลงนาม แก้ไขที่ไม่เปลี่ยนสาระ (คำผิด รูปแบบ ข้อมูลที่รอเติม) ขึ้นเวอร์ชันย่อย เช่น v1.0 → v1.1 และเก็บฉบับเก่าไว้',
      'หลังลงนาม เปลี่ยนขอบเขตหรือสาระสำคัญ ขึ้นเวอร์ชันหลัก เช่น v1.1 → v2.0 และลงนามใหม่',
      'ทุกครั้งที่แก้ บันทึกในตารางประวัติการแก้ไขท้ายข้อมูลควบคุมเอกสาร',
    ]),
    H2('6.3 การจัดเก็บ'),
    ...bullets([
      'ฉบับส่งมอบและฉบับที่ลงนามแล้ว: Google Drive ของทีม (ผู้ดูแลเอกสารกลางเป็นผู้อัปโหลด)',
      'ต้นฉบับเอกสาร เครื่องมือสร้างเอกสาร และหลักฐานการทดสอบ: ที่เก็บ Git ส่วนตัว ipps-project',
      'ซอร์สโค้ดเว็บไซต์และระบบหลังบ้าน: ที่เก็บ Git ส่วนตัว ipps-website',
    ]),

    H1('7. การเปลี่ยนแปลงขอบเขตงาน (Change Request)'),
    H2('7.1 ขั้นตอน'),
    P('ตาม NFR-MAINT-01 การเปลี่ยนความต้องการหรือผลงานหลังลงนามเอกสารนี้ ให้ทำดังนี้:', { after: 60 }),
    ...nums([
      'ผู้ขอแจ้งเรื่องที่ต้องการเปลี่ยน พร้อมเหตุผล (ในที่ประชุมหรือเป็นลายลักษณ์อักษร)',
      'ผู้พัฒนาประเมินผลกระทบต่อขอบเขต เวลา และ REQ ที่เกี่ยวข้อง แล้วบันทึกตามแบบในข้อ 7.2 ลงทะเบียนการเปลี่ยนแปลงใน DOC-03',
      'ผู้อนุมัติตามระดับในข้อ 7.3 พิจารณา: อนุมัติ ไม่อนุมัติ หรือเลื่อนไปหลังส่งมอบ',
      'ถ้าอนุมัติ ผู้พัฒนาแก้งาน บันทึกใน Git ปรับเวอร์ชันเอกสารที่เกี่ยวข้องตามข้อ 6.2 และเพิ่มกรณีทดสอบใน DOC-05 ถ้าจำเป็น',
      'งานที่ยังไม่ผ่านขั้นตอนนี้ ผู้พัฒนาจะยังไม่ทำ แม้มีผู้ขอด้วยวาจา',
    ]),
    H2('7.2 สิ่งที่บันทึกในคำขอเปลี่ยนแปลง'),
    table([2600, 7146], crFields, { zebra: true, keep: true }),
    H2('7.3 ระดับของการเปลี่ยนแปลงและผู้อนุมัติ'),
    table([1300, 4946, 3500], crLevels, { zebra: true, keep: true }),

    H1('8. เกณฑ์การตรวจรับงาน'),
    P('ผู้ว่าจ้างตรวจรับงานด้วย DOC-05 เมื่อครบทุกข้อต่อไปนี้:', { after: 60 }),
    ...nums([
      'ทุกความต้องการในข้อ 3.1 (ยกเว้นที่ตกลงตัดออกตามข้อ 3.3) ผ่านการทดสอบใน DOC-05',
      'ไม่มีข้อบกพร่องระดับวิกฤตหรือสูง (Critical / High Severity) ค้างอยู่ คือข้อบกพร่องที่ทำให้งานหลักใช้ไม่ได้ (สมัครสมาชิก เข้าสู่ระบบ ดาวน์โหลด จัดการเนื้อหา) หรือทำให้ข้อมูลเสียหายหรือรั่วไหล',
      'เรื่องในข้อ 3.3 ได้คำตอบครบ และบันทึกใน DOC-03',
      'ติดตั้งบนเซิร์ฟเวอร์จริงของผู้ว่าจ้าง ใช้ HTTPS ได้ อีเมลและ reCAPTCHA ทำงาน (เมื่อผู้ว่าจ้างจัดหาตามข้อ 3.2 แล้ว)',
      'ส่งมอบผลงานครบตามข้อ 6.1',
      'ผู้แทนผู้ว่าจ้างทดสอบ UAT ทั้งบนคอมพิวเตอร์และโทรศัพท์มือถือ และลงนามในบันทึกการตรวจรับ',
    ]),
    P('ผลการตรวจรับใน DOC-05 มี 3 แบบ: ยอมรับงาน · ยอมรับงานโดยมีเงื่อนไข (ระบุรายการที่ต้องแก้และกำหนดเสร็จ) · ไม่ยอมรับงาน (ระบุเหตุผล)', { before: 60 }),

    H1('9. การดูแลข้อมูลและความลับ'),
    ...bullets([
      'เนื้อหา ไฟล์ ข้อมูลสมาชิก และข้อความติดต่อ เป็นข้อมูลของผู้ว่าจ้าง ทีมพัฒนาใช้เพื่องานนี้เท่านั้น',
      'ระหว่างพัฒนาและทดสอบ ใช้ฐานข้อมูลทดสอบแยกจากฐานข้อมูลจริง',
      'ทีมพัฒนาไม่สร้างบัญชีผู้ดูแลระบบในฐานข้อมูลจริงแทนผู้ว่าจ้าง ผู้ดูแลคนแรกสร้างเองด้วยรหัสตั้งค่าครั้งเดียวตอนติดตั้ง',
      'รหัสผ่าน คีย์ และบัญชีบริการต่าง ๆ ไม่เขียนลงในเอกสารหรือในที่เก็บโค้ด',
      'ที่เก็บโค้ดและเอกสารเป็นแบบส่วนตัว (Private) เข้าถึงได้เฉพาะผู้ที่ได้รับเชิญ',
      'กรรมสิทธิ์ในซอร์สโค้ดและเงื่อนไขการใช้งานหลังส่งมอบ เป็นไปตามข้อตกลงระหว่างบริษัท ดินสอ แอดเวอร์ไทซิ่ง จำกัด กับผู้ว่าจ้าง',
    ]),

    H1('10. ลงนามรับทราบข้อตกลง', { pageBreakBefore: true }),
    P('ผู้ลงนามด้านล่างได้อ่านและเข้าใจข้อความในข้อตกลงนี้โดยตลอดแล้ว เห็นว่าถูกต้องตรงตามเจตนารมณ์ และเห็นชอบชื่อโครงการ วัตถุประสงค์ ขอบเขตงาน ระยะเวลา ผู้รับผิดชอบ เกณฑ์การตรวจรับ และวิธีขอเปลี่ยนแปลงงานตามเอกสารนี้ จึงลงลายมือชื่อไว้เป็นหลักฐาน', { after: 200 }),
    sign([{ role: 'ผู้พัฒนา คนที่ 1 (นักศึกษาฝึกงาน)', name: INFO.intern }, { role: 'ผู้พัฒนา คนที่ 2 (นักศึกษาฝึกงาน)', name: INFO.intern2 }]),
    gap(120),
    sign([{ role: 'พี่เลี้ยง คนที่ 1', name: INFO.mentor }, { role: 'พี่เลี้ยง คนที่ 2', name: INFO.mentor2 }, { role: 'ผู้แทนผู้ว่าจ้าง / ผู้ตรวจรับงาน', name: INFO.client }]),
    gap(160),
    P(r('ผู้รับทราบ', { bold: true, color: PRI }), { after: 60 }),
    sign([{ role: 'ผู้ดูแลเอกสารกลาง', name: INFO.got }, { role: 'อาจารย์ที่ปรึกษา', name: INFO.advisor }]),

    H1('ภาคผนวก ก รายการความต้องการตาม SRS', { pageBreakBefore: true }),
    P(`ความต้องการ 25 FR + 7 NFR จัดเป็น ${UAT.results.length} กรณีทดสอบ (เมนู 5 ข้อรวมเป็นกรณีเดียว) ผลการทดสอบอยู่ใน DOC-05`, { after: 80 }),
    table([2300, 6046, 1400], [['รหัสความต้องการ', 'ความต้องการ', 'กรณีทดสอบ'], ...UAT.results.map((x) => [x.req, x.title, x.id])], { zebra: true, size: XS }),

    H1('ภาคผนวก ข คำศัพท์'),
    table([2600, 7146], glossary, { zebra: true }),
  ] }]);
}

// =====================================================================================================
// DOC-02 Project Plan
// =====================================================================================================
async function doc02() {
  const file = '02_ProjectPlan_v1.0.docx';
  const st = (s) => [r(s, { size: XS, bold: true, color: s === 'เสร็จ' ? GREEN : s === 'กำลังทำ' ? AMBER : GREY })];
  const weeks = [
    ['สัปดาห์ที่ 1', '23 – 29 พ.ย. 2569', 'วิเคราะห์', ['อ่านและวิเคราะห์ SRS (25 FR + 7 NFR) จัดโครงหน้าเว็บตามผังเว็บไซต์ใหม่', 'คัดลอกเว็บไซต์เดิมเก็บไว้ในเครื่อง (fpps-template) เพื่อนำข้อมูลมาใช้', 'นำลูกเล่นจากเทมเพลตต้นแบบมาใช้ โดยคงอัตลักษณ์ IPPS (แบนเนอร์ โลโก้ สี)'], 'เสร็จ'],
    ['สัปดาห์ที่ 2', '30 พ.ย. – 6 ธ.ค. 2569', 'ออกแบบ + พัฒนา', ['นำเข้าข้อมูลเดิมครบทุกหมวด 1,803 รายการ (1,559 เรื่อง) จดหมายข่าว 223 ฉบับ', 'กฎรูปภาพ (กรอบเท่ารูปจริง) e-Book 85 เล่ม หน้า Intro หน้าอ่านจัดกลาง ลูกเล่น 7 อย่าง', 'ระบบหลังบ้านช่วงที่ 1–3: API + SQLite เนื้อหา ไฟล์ ผู้ดูแล สมาชิก อีเมล กล่องข้อความ รายงาน Excel', 'คู่มือติดตั้ง DEPLOY.md เก็บโค้ดใน GitHub ส่วนตัว'], 'เสร็จ'],
    ['สัปดาห์ที่ 3', '7 – 13 ธ.ค. 2569', 'ออกแบบ + เอกสาร', ['เอกสาร Wireframe และคำอธิบายระบบ 123 หน้า ข้อมูลการออกแบบสำหรับ Figma สไลด์นำเสนอ 36 หน้า', 'แถบเครื่องมือบนสุดแบบสัญลักษณ์ ส่วนหัวทุกหน้าแบบสไลด์หน้าแรก เติมข้อมูลที่ขาดจากเว็บเดิม', 'เว็บตัวอย่างบน Vercel ปุ่มลบสมาชิก ปรับระบบหลังบ้านทั้งระบบ'], 'เสร็จ'],
    ['สัปดาห์ที่ 4', '14 – 20 ธ.ค. 2569', 'ทดสอบ + เอกสาร', ['จัดทำเอกสาร ISO/IEC 29110 ครบ 5 รายการ', 'ทดสอบก่อนส่งตรวจรับ 28 กรณี (15 ธ.ค. 2569) บันทึกใน DOC-05', `16 ธ.ค. 2569: แก้บั๊ก e-Book และทั้งเว็บ ทดสอบซ้ำ ${UAT.results.length} กรณี ขยาย DOC-01`, 'สรุปเรื่องที่รอยืนยันกับผู้ว่าจ้าง'], 'เสร็จ'],
    ['ระยะถัดไป', [todo('วันที่', 'accept')], 'ส่งมอบ', ['ผู้ว่าจ้างทดสอบ UAT แก้ไขตามผล', 'ติดตั้งเซิร์ฟเวอร์จริง: HTTPS อีเมล (SMTP) reCAPTCHA สำรองข้อมูลอัตโนมัติ', 'สร้างผู้ดูแลระบบคนแรกด้วยรหัสตั้งค่า อบรมเจ้าหน้าที่', 'ลงนามตรวจรับ (DOC-05) และนำเสนออาจารย์ที่ปรึกษา'], 'ยังไม่เริ่ม'],
  ];
  const tech = [
    ['หน้าเว็บ', 'HTML5, CSS3, JavaScript (ES Modules) ไม่ใช้เฟรมเวิร์ก', 'โหลดเร็ว ดูแลง่าย ไม่ต้องติดตั้งเครื่องมือสร้างเว็บ'],
    ['เซิร์ฟเวอร์และ API', 'Node.js 22.13 ขึ้นไป (พัฒนาด้วย 24.12) โมดูลมาตรฐาน http, crypto', 'โปรแกรมเดียวให้บริการหน้าเว็บ API /api/v1 และหลังบ้าน'],
    ['ฐานข้อมูล', 'SQLite ผ่าน node:sqlite (ไฟล์เดียว server/data/ipps.sqlite) + migrations', 'ไม่ต้องติดตั้งเซิร์ฟเวอร์ฐานข้อมูล สำรองได้ทั้งไฟล์'],
    ['เครื่องมือแก้ไขข้อความ', 'Jodit 4.20.1 (เมนูภาษาไทย)', 'REQ-CMS-02 รองรับรูปภาพและวิดีโอ'],
    ['ความปลอดภัย', 'scrypt (เข้ารหัสรหัสผ่าน) session ฝั่งเซิร์ฟเวอร์ ตรวจ Origin จำกัดจำนวนครั้ง', 'NFR-SEC-02, NFR-SEC-03'],
    ['อีเมลและรายงาน', 'ตัวส่งอีเมล SMTP และตัวสร้างไฟล์ Excel (.xlsx) เขียนเอง', 'ไม่ต้องพึ่งไลบรารีภายนอก'],
    ['ควบคุมเวอร์ชัน', 'Git + GitHub (ที่เก็บส่วนตัว 2 ที่: ipps-website, ipps-project)', 'NFR-MAINT-01'],
    ['ทดสอบ', 'Chrome แบบไม่มีหน้าจอ (DevTools Protocol) axe-core (การเข้าถึง) สคริปต์ทดสอบ UAT', 'DOC-05'],
    ['ออกแบบและเอกสาร', 'Figma, Microsoft Word, PowerPoint', 'DOC-04 และเอกสารนำเสนอ'],
    ['เครื่องมือพัฒนา', 'Visual Studio Code + Claude Code, Python 3.12 (สคริปต์คัดลอกเว็บเดิม)', '–'],
    ['เว็บตัวอย่าง', 'Vercel (เฉพาะหน้าเว็บ ไม่มีหลังบ้าน) ipps-website-ivory.vercel.app', 'ให้ลูกค้าดูระหว่างพัฒนา'],
  ];
  const goals = [
    ['ระยะ 1 วิเคราะห์', 'เข้าใจ SRS ครบ โครงหน้าเว็บตามผัง ข้อมูลเดิมพร้อมใช้', 'เสร็จ'],
    ['ระยะ 2 พัฒนา', 'หน้าเว็บทุกหน้า + ระบบหลังบ้านครบทุก REQ ที่อยู่ในขอบเขต', 'เสร็จ'],
    ['ระยะ 3 เอกสารและทดสอบ', 'เอกสาร 5 รายการ เอกสาร Wireframe ผลทดสอบทุก REQ', 'กำลังทำ'],
    ['ระยะ 4 ส่งมอบ', 'ผ่าน UAT ของผู้ว่าจ้าง ติดตั้งจริง ลงนามตรวจรับ นำเสนออาจารย์', 'ยังไม่เริ่ม'],
  ];
  await save(file, 'DOC-02', 'แผนการดำเนินงาน', [
    { children: [
      ...titleBlock('DOC-02', 'แผนการดำเนินงาน', 'Project Plan', 'ไทม์ไลน์ตั้งแต่เริ่มโครงการจนส่งมอบ เทคโนโลยีที่ใช้ และเป้าหมายการส่งมอบแต่ละระยะ ใช้ติดตามความคืบหน้าและเป็นแผนหลักในการนำเสนอ'),
      ...control('DOC-02', 'แผนการดำเนินงาน (Project Plan)', file),
      H1('1. ภาพรวมแผนงาน', { pageBreakBefore: true }),
      P('โครงการเริ่มวันที่ 25 พฤศจิกายน 2569 แบ่งเป็น 4 ระยะ: วิเคราะห์ → ออกแบบและพัฒนา → ทดสอบและจัดทำเอกสาร → ส่งมอบ แต่ละระยะจบด้วยผลงานที่ตรวจได้ งานพัฒนาและเอกสารเกือบทั้งหมดเสร็จแล้ว ที่เหลือคือการทดสอบโดยผู้ว่าจ้าง การติดตั้งบนเซิร์ฟเวอร์จริง และการลงนามตรวจรับ'),
      kv([['สถานะ ณ ' + TODAY, 'ระยะ 1–2 เสร็จ · ระยะ 3 กำลังทำ (เอกสารครบ ทดสอบก่อนส่งตรวจรับแล้ว) · ระยะ 4 รอนัดผู้ว่าจ้าง'], ['ผลทดสอบล่าสุด', uatLine()], ['วันสิ้นสุด', [todo('วันสิ้นสุดฝึกงาน / วันตรวจรับ', 'accept')]]]),
    ] },
    { landscape: true, children: [
      H1('2. ตารางไทม์ไลน์รายสัปดาห์'),
      P(r('งานที่สถานะ "เสร็จ" และงานที่มีวันที่กำกับ บันทึกตามงานที่ทำจริง (ยืนยันได้จากประวัติ Git และไฟล์งาน) · งานที่เหลือเป็นแผน', { size: 26, color: GREY }), { after: 100 }),
      table([1700, 2300, 1900, 6900, 1600], [['สัปดาห์', 'ช่วงวันที่', 'ระยะ', 'งานหลัก', 'สถานะ'], ...weeks.map(([a, b, c, list, s]) => [a, b, c, list.map((t) => new Paragraph({ children: [r('• ' + t, { size: XS })], spacing: { after: 20 } })), st(s)])], { size: XS, zebra: true }),
    ] },
    { children: [
      H1('3. เทคโนโลยีและเครื่องมือที่ใช้'),
      table([2300, 4300, 3146], [['ส่วน', 'เทคโนโลยี / เครื่องมือ', 'เหตุผล / อ้างอิง'], ...tech], { zebra: true }),
      H1('4. เป้าหมายการส่งมอบแต่ละระยะ'),
      table([2600, 5346, 1800], [['ระยะ', 'เป้าหมาย / ผลงาน', 'สถานะ'], ...goals.map(([a, b, s]) => [a, b, st(s)])], { zebra: true }),
      H1('5. การติดตามความคืบหน้า'),
      ...bullets([
        'ประชุมกับพี่เลี้ยงเป็นระยะ และบันทึกทุกครั้งใน DOC-03',
        'ทุกการเปลี่ยนแปลงความต้องการบันทึกในทะเบียนการเปลี่ยนแปลง (DOC-03 ส่วนที่ 2) และอ้างอิง REQ ที่กระทบ',
        'โค้ดทุกช่วงงานบันทึกใน Git พร้อมข้อความภาษาไทยอธิบายสิ่งที่เปลี่ยน',
        'ปรับเวอร์ชันเอกสารนี้เมื่อแผนเปลี่ยน (v1.1, v1.2 …) และส่งให้ผู้ดูแลเอกสารกลางอัปโหลดขึ้น Google Drive',
      ]),
      note([[r('ความเสี่ยงที่กระทบแผน', { bold: true, size: SM })], 'ยังไม่มีวันสิ้นสุดโครงการและเซิร์ฟเวอร์จริง และยังรอคำตอบจากผู้ว่าจ้างหลายเรื่อง (DOC-01 ข้อ 3.3) รายละเอียดและวิธีรับมืออยู่ในตารางประเมินความเสี่ยง DOC-05 ส่วนที่ 4']),
      H1('6. บันทึกงานจาก Git'),
      P(r(`ดึงจากประวัติ Git ของที่เก็บโค้ดเว็บไซต์ (ipps-website) และที่เก็บเอกสาร (ipps-project) อัตโนมัติ ล่าสุดอยู่บน · ข้อมูล ณ ${TODAY} · รวม ${GIT.length} ครั้ง${GIT.length > GIT_MAX ? ` แสดง ${GIT_MAX} ครั้งล่าสุด (ประวัติทั้งหมดดูได้ใน GitHub)` : ''}`, { size: SM, color: GREY }), { after: 80 }),
      GIT.length ? table([1500, 1500, 6746], [['วันที่', 'ที่เก็บ', 'สิ่งที่ทำ'], ...GIT.slice(0, GIT_MAX)], { size: SM, zebra: true }) : P('ยังไม่มีประวัติ Git'),
      new Paragraph({ children: [], spacing: { before: 0, after: 0, line: 20, lineRule: 'exact' } }), // 1 pt section end, so a full last page does not add an empty one
    ] },
  ]);
}

// =====================================================================================================
// DOC-03 Meeting Record
// =====================================================================================================
async function doc03() {
  const file = '03_MeetingRecord_20261215.docx';
  const form = (n) => [
    H2(`บันทึกการประชุมครั้งที่ ${n}`),
    kv([['วันที่ / เวลา', '..................................................'], ['สถานที่ / ช่องทาง', '..................................................'], ['ผู้เข้าร่วมประชุม', '..................................................'], ['ผู้จดบันทึก', '..................................................']]),
    gap(60),
    table([700, 5246, 3800], [['ข้อ', 'ประเด็นที่หารือ', 'ข้อสรุป / มติ'], ['1', '', ''], ['2', '', ''], ['3', '', '']].map((row, i) => (i ? row.map((c) => [P(r(c || ' ', { size: SM }), { after: 360 })]) : row))),
    gap(60),
    table([700, 4846, 2300, 1900], [['ข้อ', 'สิ่งที่ต้องดำเนินการต่อ (Action Item)', 'ผู้รับผิดชอบ', 'กำหนดเสร็จ'], ['1', '', '', ''], ['2', '', '', '']].map((row, i) => (i ? row.map((c) => [P(r(c || ' ', { size: SM }), { after: 260 })]) : row))),
    gap(60),
    kv([['REQ / เอกสารที่กระทบ', '..................................................'], ['ลงชื่อผู้จดบันทึก', '..................................................   ลงชื่อพี่เลี้ยง ..................................................']]),
  ];
  const changes = readCsv(path.join(DATA, 'บันทึกการเปลี่ยนแปลง.csv')).slice(1).map((c) => [0, 1, 2, 3].map((i) => c[i] || ''));
  await save(file, 'DOC-03', 'บันทึกการประชุม', [
    { children: [
      ...titleBlock('DOC-03', 'บันทึกการประชุม', 'Meeting Record', 'ส่วนที่ 1 คือแบบบันทึกการประชุมสำหรับกรอกทุกครั้งที่ประชุมคุยงาน ส่วนที่ 2 คือทะเบียนข้อตกลงและการเปลี่ยนแปลงระหว่างพัฒนา ใช้เป็นหลักฐานอ้างอิงเมื่อความต้องการของระบบเปลี่ยน'),
      ...control('DOC-03', 'บันทึกการประชุม (Meeting Record)', file, [['การตั้งชื่อไฟล์', 'บันทึกครั้งใหม่ตั้งชื่อตามวันที่ประชุม (ปี ค.ศ. เดือน วัน) เช่น ประชุม 20 ธ.ค. 2569 ใช้ชื่อ 03_MeetingRecord_20261220.docx']]),
      note([[r('สิ่งที่ยังต้องเติม', { bold: true, size: SM })], 'เอกสารนี้ไม่ได้แต่งรายละเอียดการประชุมขึ้นเอง ให้ผู้เข้าร่วมกรอกแบบบันทึกในส่วนที่ 1 ตามการประชุมจริง (วันที่ ผู้เข้าร่วม ประเด็น ข้อสรุป สิ่งที่ต้องทำต่อ) ส่วนที่ 2 รวบรวมจากบันทึกการทำงานและประวัติ Git ให้พี่เลี้ยงตรวจทานและลงชื่อยืนยัน']),
      H1('ส่วนที่ 1 แบบบันทึกการประชุม', { pageBreakBefore: true }),
      P('คัดลอกหน้านี้ 1 ชุดต่อการประชุม 1 ครั้ง บันทึกสั้น กระชับ แต่ครบประเด็น', { after: 120 }),
      ...form(1),
    ] },
    { children: [...form(2)] },
    { landscape: true, children: [
      H1('ส่วนที่ 2 ทะเบียนข้อตกลงและการเปลี่ยนแปลงระหว่างพัฒนา'),
      P(r(`รวบรวมจากบันทึกการทำงานและประวัติ Git ตั้งแต่ 25 พ.ย. 2569 · ข้อมูล ณ ${TODAY} · ${changes.length} รายการ · คอลัมน์ "ยืนยันโดย" ให้พี่เลี้ยงหรือผู้ว่าจ้างลงชื่อ`, { size: SM, color: GREY }), { after: 100 }),
      table([1700, 2800, 5700, 2300, 1900], [['วันที่', 'เรื่อง', 'ข้อตกลง / การเปลี่ยนแปลง', 'REQ ที่กระทบ', 'ยืนยันโดย'], ...changes.map((c) => [...c, ''])], { size: XS, zebra: true, split: true }),
      // Word always ends a section with a paragraph; keep it 1 pt high so a table that fills the last page does not push it onto an empty page
      new Paragraph({ children: [], spacing: { before: 0, after: 0, line: 20, lineRule: 'exact' } }),
    ] },
  ]);
}

// =====================================================================================================
// DOC-04 Software Design / Sitemap
// =====================================================================================================
async function doc04() {
  const file = '04_SoftwareDesign_Sitemap_v1.0.docx';
  const REQ = { intro: '–', home: 'REQ-HOME-01, REQ-MENU-01', about: 'REQ-MENU-02', activities: 'REQ-MENU-02', lastyear: 'REQ-MENU-02', links: 'REQ-MENU-02', newsletter: 'REQ-MENU-03', archive: 'REQ-MENU-03', issue: 'REQ-MENU-03', articles: 'REQ-MENU-04', publications: 'REQ-MENU-05', radio: 'REQ-MENU-05', videos: 'REQ-CMS-02', article: 'REQ-SHARE-01, REQ-DL-01', book: 'REQ-DL-01 – 03, REQ-FILE-02', flip: 'REQ-DL-01, NFR-SEC-03', search: 'REQ-SRCH-01', sitemap: 'REQ-MENU-01', english: 'รอยืนยัน', p404: '–', login: 'REQ-AUTH-02, REQ-DL-02', register: 'REQ-AUTH-01', forgot: 'REQ-AUTH-02', profile: 'REQ-AUTH-03', contact: 'REQ-CONT-01', survey: 'REQ-ADM-01',
    'a-setup': 'REQ-ADM-02', 'a-login': 'REQ-ADM-02', 'a-home': 'REQ-RPT-01', 'a-reports': 'REQ-RPT-01 – 02', 'a-items': 'REQ-CMS-01', 'a-item': 'REQ-CMS-01 – 02, REQ-FILE-01', 'a-pages': 'REQ-CMS-01', 'a-videos': 'REQ-CMS-02', 'a-files': 'REQ-FILE-02', 'a-trash': 'REQ-CMS-01', 'a-members': 'REQ-MEM-01', 'a-messages': 'REQ-ADM-01', 'a-users': 'REQ-ADM-02', 'a-emails': 'REQ-AUTH-01 – 02', 'a-audit': 'NFR-MAINT-01', 'a-account': 'NFR-SEC-02' };
  const P0 = Object.fromEntries(SCREENS.P.map((x) => [x[0], x]));
  let ws = 0, wa = 0;
  const rows = [];
  SCREENS.SITE_GROUPS.forEach(([, ids]) => ids.forEach((id) => { const x = P0[id]; rows.push([`W${String(++ws).padStart(2, '0')}`, x[2], x[3], x[4], REQ[id] || x[5], x[6]]); }));
  SCREENS.ADMIN_GROUPS.forEach(([, ids]) => ids.forEach((id) => { const x = P0[id]; rows.push([`A${String(++wa).padStart(2, '0')}`, x[2], x[3], x[4], REQ[id] || x[5], x[6]]); }));
  const db = [
    ['users', 'ผู้ใช้ทุกบทบาท (สมาชิก ผู้แก้ไขเนื้อหา ผู้ดูแลระบบสูงสุด) รหัสผ่านเข้ารหัส scrypt สถานะ รอยืนยัน/ใช้งาน/ระงับ'],
    ['sessions, user_tokens', 'การเข้าสู่ระบบฝั่งเซิร์ฟเวอร์ และลิงก์ใช้ครั้งเดียว (ยืนยันอีเมล 24 ชม. ตั้งรหัสใหม่ 1 ชม.)'],
    ['sections, categories', 'ส่วนของเว็บ 7 ส่วน และหมวด 16 หมวด ตามผังเว็บไซต์'],
    ['items, item_revisions', 'เนื้อหาทั้งหมด (บทความ จดหมายข่าว สิ่งพิมพ์ …) สถานะเผยแพร่/ฉบับร่าง และฉบับก่อนหน้าสำหรับกู้คืน'],
    ['attachments, files, uploads', 'ไฟล์แนบของแต่ละเรื่อง สิทธิ์ "เฉพาะสมาชิก" รายไฟล์ และไฟล์ที่อัปโหลดจากหลังบ้าน'],
    ['issues', 'จดหมายข่าว 223 ฉบับ (ปก PDF สารบัญ)'],
    ['downloads', 'ประวัติดาวน์โหลด (ใคร ไฟล์ไหน เมื่อไร) ใช้ทั้งหน้าโปรไฟล์ หลังบ้าน และรายงาน'],
    ['messages', 'ข้อความจากหน้าติดต่อเรา และแบบประเมินความพึงพอใจ'],
    ['pages, links, videos', 'หน้าเกี่ยวกับเรา เว็บไซต์แนะนำ และรายการวิดีโอ'],
    ['emails, audit_log', 'บันทึกอีเมลที่ระบบส่ง และบันทึกการใช้งานของเจ้าหน้าที่ (ใครทำอะไร เมื่อไร)'],
    ['schema_migrations', 'รุ่นของโครงสร้างฐานข้อมูล (ไม่แก้ migration ที่รันไปแล้ว)'],
  ];
  const api = [
    ['สาธารณะ', 'GET /api/v1/items, /items/:id, /taxonomy, /issues, /links, /videos, /pages/:slug', 'เนื้อหาที่เผยแพร่ ค้นหาและกรองด้วย q, cat, section, year'],
    ['สมาชิก', 'POST /members, /members/verify, /members/login, /members/password/forgot, /reset · GET/PATCH /members/me, /members/me/downloads', 'REQ-AUTH-01 – 03'],
    ['ดาวน์โหลด', 'GET /api/v1/download?url=…&item=…', 'ตรวจสิทธิ์ที่เซิร์ฟเวอร์ บันทึกประวัติ ส่งไฟล์ (REQ-DL, NFR-SEC-03)'],
    ['ติดต่อ', 'POST /api/v1/messages', 'แบบฟอร์มติดต่อและแบบประเมิน พร้อม reCAPTCHA'],
    ['หลังบ้าน', 'GET/POST/PATCH/DELETE /api/v1/admin/items, /uploads, /files, /members, /messages, /users, /pages, /videos, /trash, /audit, /emails', 'ทุกเส้นทางตรวจสิทธิ์ตามบทบาท และตรวจ Origin ทุกคำขอที่แก้ข้อมูล'],
    ['รายงาน', 'GET /api/v1/admin/overview, /reports/summary, /reports/export?format=xlsx|csv', 'REQ-RPT-01 – 02'],
  ];
  const Y = '✓', N = '–';
  const roles = [
    ['อ่านเนื้อหาทุกหน้า', Y, Y, Y, Y], ['สมัครสมาชิก', Y, N, N, N], ['ดาวน์โหลดไฟล์เฉพาะสมาชิก / ประวัติของตัวเอง', N, Y, Y, Y],
    ['เพิ่ม / แก้ไขเนื้อหา อัปโหลดไฟล์', N, N, Y, Y], ['เผยแพร่เนื้อหา', N, N, 'ตั้งค่าได้', Y], ['ลบเนื้อหา ถังขยะ', N, N, N, Y],
    ['ตั้งไฟล์เฉพาะสมาชิก', N, N, Y, Y], ['จัดการสมาชิก กล่องข้อความ', N, N, N, Y], ['รายงาน ส่งออก Excel/CSV', N, N, N, Y], ['จัดการผู้ดูแลระบบ บันทึกการใช้งาน อีเมล', N, N, N, Y],
  ];
  const flows = [
    ['ดาวน์โหลดไฟล์เฉพาะสมาชิก (REQ-DL-01 – 03)', ['ผู้เข้าชมกดปุ่มดาวน์โหลดในหน้าเนื้อหา', 'ถ้ายังไม่เข้าสู่ระบบ ระบบแสดงหน้าต่าง "กรุณาเข้าสู่ระบบ" พร้อมปุ่มเข้าสู่ระบบและสมัครสมาชิก', 'เข้าสู่ระบบสำเร็จ ระบบพากลับหน้าเนื้อหาเดิม (redirect)', 'กดดาวน์โหลดอีกครั้ง เซิร์ฟเวอร์ตรวจ session บันทึกประวัติ แล้วส่งไฟล์ชื่อเป็นชื่อเรื่อง', 'ถ้าเปิดที่อยู่ไฟล์ตรง ๆ โดยไม่เข้าสู่ระบบ เซิร์ฟเวอร์ปฏิเสธ (NFR-SEC-03)']],
    ['สมัครสมาชิก (REQ-AUTH-01)', ['กรอกชื่อ นามสกุล หน่วยงาน อาชีพ อีเมล รหัสผ่าน', 'ระบบสร้างบัญชีสถานะ "รอยืนยัน" และส่งอีเมลที่มีลิงก์ยืนยัน (ใช้ได้ 24 ชั่วโมง ครั้งเดียว)', 'กดลิงก์ บัญชีเปลี่ยนเป็น "ใช้งาน" และเข้าสู่ระบบให้ทันที', 'ก่อนยืนยัน เข้าสู่ระบบไม่ได้ ขอส่งอีเมลซ้ำได้']],
    ['เพิ่มเนื้อหา (REQ-CMS-01 – 02)', ['เจ้าหน้าที่เข้าหลังบ้าน เลือก "เพิ่มเนื้อหาใหม่" เลือกหมวด', 'พิมพ์เนื้อหาในเครื่องมือแก้ไขข้อความ แทรกรูป วิดีโอ แนบไฟล์', 'บันทึกเป็นฉบับร่าง (ไม่แสดงบนเว็บ) หรือเผยแพร่', 'ทุกการบันทึกเก็บฉบับก่อนหน้าไว้กู้คืน และเขียนบันทึกการใช้งาน']],
  ];
  // RTM screens come from the REQ column of the screen table, so they follow when screens are renumbered
  const span = (codes) => {
    const out = [];
    for (const c of codes) {
      const last = out[out.length - 1];
      if (last && last.p === c[0] && +c.slice(1) === last.b + 1) last.b++; else out.push({ p: c[0], a: +c.slice(1), b: +c.slice(1) });
    }
    return out.map(({ p, a, b }) => (a === b ? `${p}${String(a).padStart(2, '0')}` : `${p}${String(a).padStart(2, '0')}–${p}${String(b).padStart(2, '0')}`)).join(', ');
  };
  const screensFor = (...mods) => span(rows.filter((x) => mods.some((m) => String(x[4]).includes(m))).map((x) => x[0]));
  const rtm = [
    ['REQ-AUTH-01 – 03', screensFor('REQ-AUTH'), 'TC-01 – TC-03'], ['REQ-HOME-01, REQ-MENU-01 – 05', screensFor('REQ-HOME', 'REQ-MENU'), 'TC-04, TC-05'], ['REQ-DL-01 – 03', screensFor('REQ-DL'), 'TC-06 – TC-08'],
    ['REQ-SRCH-01, REQ-SHARE-01, REQ-CONT-01', screensFor('REQ-SRCH', 'REQ-SHARE', 'REQ-CONT'), 'TC-09 – TC-11'], ['REQ-CMS-01 – 02, REQ-FILE-01 – 02', screensFor('REQ-CMS', 'REQ-FILE'), 'TC-12 – TC-15'], ['REQ-MEM-01, REQ-ADM-01 – 02', screensFor('REQ-MEM', 'REQ-ADM'), 'TC-16 – TC-18'],
    ['REQ-RPT-01 – 02', screensFor('REQ-RPT'), 'TC-19, TC-20'], ['REQ-MIG-01', 'ทุกหน้าที่แสดงข้อมูลเดิม', 'TC-21'], ['NFR-USE-01 – NFR-MAINT-01', 'ทุกหน้าจอ', 'TC-22 – TC-28'],
  ];
  await save(file, 'DOC-04', 'การออกแบบระบบและผังเว็บไซต์', [
    { children: [
      ...titleBlock('DOC-04', 'การออกแบบระบบและผังเว็บไซต์', 'Software Design / Sitemap', 'โครงสร้างเว็บไซต์ทั้งหมด ลำดับชั้นของเมนู หน้าจอทุกหน้าพร้อมคำอธิบาย สถาปัตยกรรม ฐานข้อมูล สิทธิ์ผู้ใช้ และขั้นตอนการทำงานหลัก ภาพโครงหน้าจอ (Wireframe) ทุกหน้าอยู่ในเอกสารแนบ 04_SoftwareDesign_Wireframe_v1.0'),
      ...control('DOC-04', 'การออกแบบระบบและผังเว็บไซต์ (Software Design / Sitemap)', file, [['เอกสารแนบ', `04_SoftwareDesign_Wireframe_v1.0 (Word และ PDF ${WF_PAGES} หน้า: โครงหน้าจอทุกหน้า แบบคอมและมือถือ องค์ประกอบ 69 ชิ้น ขั้นตอนการทำงาน 12 เรื่อง · ภาพหน้าจอเปลี่ยนเป็นชุดเดียวกับไฟล์ Figma (ชุดสี) เมื่อ 21 ธ.ค. 2569)`]]),
      H1('1. ผังเว็บไซต์ (Sitemap)', { pageBreakBefore: true }),
      P('เมนูหลัก 6 เมนูเรียงตาม REQ-MENU-01 เมนูย่อยที่ SRS กำหนด (REQ-MENU-02 ถึง 05) มีครบทุกรายการ และเพิ่มหน้าที่มาจากข้อมูลเว็บไซต์เดิม เช่น กิจกรรม บทความทั่วไป รายการวิทยุ วิดีโอ'),
      P('ภาพผังเว็บไซต์เป็นภาพเดียวกับในไฟล์ Figma (Sitemap + Wireframe): หน้าแรกอยู่บนสุด กล่องสีเขียวคือเมนูหลัก กลุ่ม "สมาชิก" และ "อื่น ๆ" คือหน้าที่เปิดจากแถบบนสุดและส่วนท้ายเว็บ กล่องเส้นประคือหน้าที่เปิดจากรายการ และรหัส W/A ในกล่องตรงกับรหัสหน้าจอในข้อ 3 และในเอกสาร Wireframe'),
      imgP('sitemap-figma.png', 640),
      caption('ภาพที่ 1 ผังเว็บไซต์และระบบหลังบ้าน (จากไฟล์ Figma)'),
      H1('2. สถาปัตยกรรมระบบ'),
      imgP('arch.png', 640),
      caption('ภาพที่ 2 สถาปัตยกรรมระบบ'),
      ...bullets([
        'หน้าเว็บเป็นไฟล์ HTML CSS JavaScript ธรรมดา อ่านข้อมูลจาก API /api/v1 (ถ้าไม่มีเซิร์ฟเวอร์ อ่านจากไฟล์ data/*.json สำรอง)',
        'เซิร์ฟเวอร์ Node.js ตัวเดียว ให้บริการหน้าเว็บ API และหลังบ้าน บนเซิร์ฟเวอร์จริงวางหลังตัวรับหน้า (nginx หรือ IIS) ที่ทำ HTTPS',
        'ข้อมูลทั้งหมดอยู่ในไฟล์ SQLite ไฟล์เดียว สำรองด้วยคำสั่ง npm run backup · ไฟล์ PDF และรูปอยู่ในโฟลเดอร์ uploads/',
      ]),
    ] },
    { landscape: true, children: [
      H1('3. รายการหน้าจอและคำอธิบายการทำงาน'),
      P(r(`หน้าเว็บไซต์ ${ws} หน้า (W01–W${String(ws).padStart(2, '0')}) และระบบหลังบ้าน ${wa} หน้า (A01–A${String(wa).padStart(2, '0')}) · ภาพโครงหน้าจอของแต่ละรหัสอยู่ในเอกสารแนบ Wireframe`, { size: SM, color: GREY }), { after: 100 }),
      table([800, 2500, 2700, 1700, 2100, 4600], [['รหัส', 'หน้าจอ', 'ที่อยู่', 'ผู้ใช้', 'REQ', 'คำอธิบายการทำงาน'], ...rows], { size: XS, zebra: true }),
    ] },
    { children: [
      H1('4. ฐานข้อมูล'),
      table([2900, 6846], [['ตาราง', 'เก็บอะไร'], ...db], { zebra: true }),
      H1('5. ส่วนเชื่อมต่อ (API)'),
      table([1600, 4746, 3400], [['กลุ่ม', 'เส้นทาง', 'หน้าที่'], ...api], { zebra: true, size: XS }),
      H1('6. สิทธิ์ผู้ใช้'),
      table([3746, 1500, 1500, 1500, 1500], [['การใช้งาน', 'บุคคลทั่วไป', 'สมาชิก', 'ผู้แก้ไขเนื้อหา', 'ผู้ดูแลสูงสุด'], ...roles], { zebra: true, cellOpt: (i, j) => (j && i ? { align: AlignmentType.CENTER } : {}) }),
      P(r('ผู้แก้ไขเนื้อหาเผยแพร่เองได้ตามค่าเริ่มต้น ปิดได้ด้วยค่าตั้ง IPPS_EDITOR_CAN_PUBLISH=0 (รอผู้ว่าจ้างยืนยัน)', { size: 26, color: GREY }), { before: 80 }),
      H1('7. ขั้นตอนการทำงานหลัก'),
      ...flows.flatMap(([t, steps]) => [H2(t), ...nums(steps)]),
      H1('8. ความสอดคล้องกับความต้องการ (RTM)'),
      table([3600, 3046, 3100], [['ความต้องการ', 'หน้าจอ', 'กรณีทดสอบ (DOC-05)'], ...rtm], { zebra: true }),
    ] },
  ]);
}

// =====================================================================================================
// DOC-05 UAT & Acceptance Record
// =====================================================================================================
async function doc05() {
  const file = '05_UAT_AcceptanceRecord_v1.0.docx';
  const res = UAT.results;
  const count = (k) => res.filter((x) => x.result === k).length;
  const risks = [
    ['R-01', 'ยังไม่ได้ต่อเซิร์ฟเวอร์อีเมล (SMTP) สมาชิกจึงยังไม่ได้รับลิงก์ยืนยันและลิงก์ตั้งรหัสผ่านทางอีเมลจริง', 'สูง', 'สูง', 'สูง', 'ผู้ว่าจ้างจัดหาบัญชี SMTP แล้วตั้งค่าตาม DEPLOY.md กดทดสอบในหน้า "อีเมลจากระบบ"', 'ผู้ว่าจ้าง / ผู้พัฒนา'],
    ['R-02', 'ยังไม่ได้ใส่คีย์ reCAPTCHA หน้าติดต่อเราอาจได้รับข้อความขยะ', 'กลาง', 'ต่ำ', 'กลาง', 'ระหว่างนี้มีช่องดักโปรแกรมอัตโนมัติและจำกัด 5 ข้อความ/10 นาที ใส่คีย์ของสถาบันก่อนเปิดใช้จริง', 'ผู้ว่าจ้าง'],
    ['R-03', 'เอาแถบคุกกี้ หน้านโยบายความเป็นส่วนตัว และช่องยินยอม PDPA ออก (NFR-SEC-04)', 'กลาง', 'สูง', 'สูง', 'ยืนยันกับผู้ว่าจ้าง ถ้าต้องมี ใส่กลับก่อนเปิดใช้จริง (ระบบเก็บข้อมูลส่วนบุคคลของสมาชิก)', 'พี่เลี้ยง / ผู้ว่าจ้าง'],
    ['R-04', 'ยังไม่ได้เลือกเซิร์ฟเวอร์จริง Vercel รันระบบหลังบ้านไม่ได้ (ไม่เก็บไฟล์ถาวร)', 'สูง', 'สูง', 'สูง', 'เลือก VPS หรือเซิร์ฟเวอร์ของสถาบันที่มีดิสก์ถาวร ติดตั้งตาม DEPLOY.md', 'ผู้ว่าจ้าง'],
    ['R-05', 'HTTPS ความเร็ว และการทำงานบนเซิร์ฟเวอร์จริงยังไม่ได้ทดสอบ (TC-23, TC-24)', 'กลาง', 'กลาง', 'กลาง', 'ทดสอบซ้ำทันทีหลังติดตั้ง และบันทึกผลเพิ่มในเอกสารนี้', 'ผู้พัฒนา'],
    ['R-06', 'ข้อมูลอยู่ในไฟล์ SQLite ไฟล์เดียว ถ้าเครื่องเสียข้อมูลหาย', 'ต่ำ', 'สูง', 'กลาง', 'ตั้ง npm run backup ทุกวัน และเก็บสำเนาไว้นอกเซิร์ฟเวอร์ ทดลองกู้คืนตาม DEPLOY.md ข้อ 8', 'ผู้ดูแลเซิร์ฟเวอร์'],
    ['R-07', 'ไฟล์เฉพาะสมาชิกต้องเข้าสู่ระบบก่อนอ่านแบบ e-Book ด้วย ผู้ว่าจ้างอาจต้องการให้อ่านได้ทุกคน', 'กลาง', 'ต่ำ', 'ต่ำ', 'แจ้งผู้ว่าจ้าง ตั้งไฟล์ที่ต้องการให้ "เปิดให้ทุกคน" ได้ในหน้าไฟล์ให้ดาวน์โหลด', 'พี่เลี้ยง'],
    ['R-08', 'เบราว์เซอร์ใน VS Code เล่นภาพ YouTube ไม่ได้ (จอดำ) ถ้าใช้เบราว์เซอร์นี้นำเสนอ', 'กลาง', 'ต่ำ', 'ต่ำ', 'นำเสนอด้วย Chrome หรือ Edge หรืออัปโหลดไฟล์ MP4 ของสถาบัน', 'ผู้พัฒนา'],
    ['R-09', 'มีหมวดเนื้อหาการเมืองแสดงอยู่ ผู้ว่าจ้างอาจไม่ต้องการ', 'กลาง', 'กลาง', 'กลาง', 'ซ่อนได้ทันทีด้วยสวิตช์ hiddenCats โดยไม่ลบข้อมูล', 'ผู้พัฒนา'],
    ['R-10', SITE_DIRTY ? `งานที่แก้ตั้งแต่ 11 ธ.ค. 2569 ยังไม่ได้บันทึกเข้า Git (${SITE_DIRTY} ไฟล์ในที่เก็บเว็บไซต์ ณ ${TODAY})` : `งานเว็บไซต์บันทึกเข้า Git ครบแล้ว ณ ${TODAY} ต้องบันทึกต่อทุกครั้งที่แก้`, SITE_DIRTY ? 'สูง' : 'ต่ำ', 'กลาง', SITE_DIRTY ? 'กลาง' : 'ต่ำ', 'บันทึกเข้า Git และส่งขึ้น GitHub ส่วนตัวหลังพี่เลี้ยงตรวจ', 'ผู้พัฒนา'],
    ['R-11', `ไฟล์เดิมบางไฟล์หาไม่ได้แล้ว (article_april_2009.pdf, sound04.mp3) และ ${SHOT_STORIES.toLocaleString('en-US')} เรื่องยังไม่มีรูปจริง ใช้ภาพหน้าจอเว็บเดิมแทน`, 'ต่ำ', 'ต่ำ', 'ต่ำ', 'ขอไฟล์และภาพจริงจากสถาบัน แล้วอัปโหลดผ่านหลังบ้าน', 'ผู้ว่าจ้าง'],
    ['R-12', 'ยังไม่มีวันสิ้นสุดโครงการ และยังรอคำตอบผู้ว่าจ้างหลายเรื่อง (DOC-01 ข้อ 3.3)', 'กลาง', 'กลาง', 'กลาง', 'นัดประชุมผู้ว่าจ้าง ใช้รายการใน DOC-01 ข้อ 3.3 เป็นวาระ บันทึกผลใน DOC-03', 'พี่เลี้ยง'],
  ];
  const lvlColor = (v) => (v === 'สูง' ? RED : v === 'กลาง' ? AMBER : GREEN);
  await save(file, 'DOC-05', 'การทดสอบและบันทึกการตรวจรับงาน', [
    { children: [
      ...titleBlock('DOC-05', 'การทดสอบและบันทึกการตรวจรับงาน', 'UAT & Acceptance Record', 'ผลการทดสอบทุกความต้องการใน SRS เทียบกับข้อตกลง (DOC-01) ตารางประเมินความเสี่ยง และบันทึกการตรวจรับพร้อมช่องลงนามส่งมอบ'),
      ...control('DOC-05', 'การทดสอบและบันทึกการตรวจรับงาน (UAT & Acceptance Record)', file, [['หลักฐานการทดสอบ', 'โฟลเดอร์ 05_หลักฐานการทดสอบ: uat-results.json (ผลดิบ) และ uat.mjs (สคริปต์ทดสอบ รันซ้ำได้)']]),
      H1('1. การทดสอบก่อนส่งตรวจรับ', { pageBreakBefore: true }),
      kv([
        ['วันที่ทดสอบ', UAT_DATE],
        ['ผู้ทดสอบ', [todo('ชื่อ-นามสกุล นักศึกษาฝึกงาน คนที่ 1', 'intern'), r(' และ ', { size: SM }), todo('ชื่อ-นามสกุล นักศึกษาฝึกงาน คนที่ 2', 'intern2'), r(' (ทดสอบด้วยสคริปต์อัตโนมัติ ตรวจผลด้วยตนเอง)', { size: SM })]],
        ['สภาพแวดล้อม', `เซิร์ฟเวอร์ทดสอบ ${UAT.server} บนเครื่องผู้พัฒนา ใช้สำเนาฐานข้อมูล (ข้อมูลเดิมครบ ไม่มีสมาชิกจริง) · Chrome แบบไม่มีหน้าจอที่ความกว้าง 1440 / 768 / 390 พิกเซล`],
        ['วิธีทดสอบ', 'ทำตามขั้นตอนเดียวกับผู้ใช้ทุกบทบาท (บุคคลทั่วไป สมาชิก ผู้แก้ไขเนื้อหา ผู้ดูแลระบบสูงสุด) ผ่านหน้าเว็บและ API แล้วเทียบผลกับผลที่คาดหวัง'],
        ['หลังทดสอบ', 'ลบข้อมูลทดสอบทั้งหมด (ทดสอบบนสำเนาของฐานข้อมูลทดสอบ แล้วลบสำเนานั้น และลบไฟล์ทดสอบที่อัปโหลด) ระบบทดสอบที่ใช้สาธิตไม่ถูกแก้ไข'],
      ]),
      H2('สรุปผล'),
      table([2436, 2436, 2437, 2437], [['ผ่าน', 'ผ่านบางส่วน', 'ทดสอบที่นี่ไม่ได้', 'ไม่ผ่าน'], [[r(String(count('pass')), { size: 44, bold: true, color: GREEN })], [r(String(count('partial')), { size: 44, bold: true, color: AMBER })], [r(String(count('na')), { size: 44, bold: true, color: GREY })], [r(String(count('fail')), { size: 44, bold: true, color: RED })]]], { cellOpt: () => ({ align: AlignmentType.CENTER }) }),
      gap(80),
      ...bullets([
        `ทดสอบทั้งหมด ${res.length} กรณี ครอบคลุม FR ทั้ง 25 ข้อ และ NFR ทั้ง 7 ข้อ ตาม RTM ใน SRS`,
        'ผ่านบางส่วน: TC-11 reCAPTCHA ระบบรองรับแล้วแต่ยังไม่ได้ใส่คีย์ของสถาบัน',
        'ทดสอบที่นี่ไม่ได้: TC-23 (SRS ยังไม่กำหนดเกณฑ์ความเร็ว) TC-24 (HTTPS ทดสอบได้บนเซิร์ฟเวอร์จริงเท่านั้น) TC-27 (PDPA ถูกเอาออกระหว่างพัฒนา รอยืนยัน)',
        'การทดสอบนี้เป็นการทดสอบของผู้พัฒนาก่อนส่งตรวจรับ การทดสอบการยอมรับโดยผู้ใช้ (UAT) จริงคือส่วนที่ 3 ซึ่งผู้ว่าจ้างเป็นผู้ทดสอบ',
      ]),
    ] },
    { landscape: true, children: [
      H1('2. รายการทดสอบและผลการทดสอบ (Test Cases)'),
      table([950, 1700, 3000, 2700, 4650, 1400], [['รหัส', 'REQ', 'กรณีทดสอบ / ขั้นตอน', 'ผลที่คาดหวัง', 'ผลที่ได้', 'ผล'],
        ...res.map((x) => [x.id, x.req, [new Paragraph({ children: [r(x.title, { size: XS, bold: true })], spacing: { after: 20 } }), ...x.steps.map((s, i) => new Paragraph({ children: [r(`${i + 1}. ${s}`, { size: XS })], spacing: { after: 0 } }))], x.expected, x.actual, [r(resultTH[x.result], { size: XS, bold: true, color: resultColor[x.result] })]])],
      { size: XS, zebra: true }),
    ] },
    { landscape: true, children: [
      H1('3. การทดสอบการยอมรับโดยผู้ว่าจ้าง (UAT)'),
      P(r('ผู้ตรวจรับทดลองใช้งานตามรายการด้านล่างบนระบบทดสอบหรือระบบจริง แล้วทำเครื่องหมายในช่องผล · ระบบทดสอบ: http://localhost:5191/admin/ (บัญชีทดสอบให้ผู้พัฒนาเปิดให้)', { size: SM, color: GREY }), { after: 100 }),
      table([950, 1700, 6800, 1250, 1250, 2450], [['รหัส', 'REQ', 'สิ่งที่ให้ทดลอง', 'ผ่าน', 'ไม่ผ่าน', 'หมายเหตุ'], ...res.map((x) => [x.id, x.req, x.title, '☐', '☐', ''])], { size: XS, zebra: true, cellOpt: (i, j) => (i && (j === 3 || j === 4) ? { align: AlignmentType.CENTER } : {}) }),
    ] },
    { landscape: true, children: [
      H1('4. ตารางประเมินความเสี่ยง (Risk Assessment)'),
      P(r('ระดับความเสี่ยง = โอกาสเกิด × ผลกระทบ (สูง / กลาง / ต่ำ)', { size: SM, color: GREY }), { after: 100 }),
      table([800, 4300, 1000, 1000, 1000, 4500, 1800], [['รหัส', 'ความเสี่ยง / ข้อจำกัด', 'โอกาส', 'ผลกระทบ', 'ระดับ', 'แนวทางป้องกัน / แก้ไข', 'ผู้รับผิดชอบ'],
        ...risks.map(([a, b, c, dd, e, f, g]) => [a, b, [r(c, { size: XS, color: lvlColor(c), bold: true })], [r(dd, { size: XS, color: lvlColor(dd), bold: true })], [r(e, { size: XS, color: lvlColor(e), bold: true })], f, g])], { size: XS, zebra: true }),
    ] },
    { children: [
      H1('5. บันทึกการตรวจรับและส่งมอบงาน (Acceptance Sign-off)'),
      kv([['โครงการ', PROJECT], ['ผู้ว่าจ้าง (Customer)', 'สถาบันนโยบายศึกษา มูลนิธิส่งเสริมนโยบายศึกษา'], ['ผู้พัฒนา (Supplier)', 'บริษัท ดินสอ แอดเวอร์ไทซิ่ง จำกัด'], ['ผลงานที่ส่งมอบ', 'เว็บไซต์และระบบหลังบ้านตาม DOC-01 ข้อ 3.1 · ซอร์สโค้ด · คู่มือติดตั้ง DEPLOY.md · เอกสาร DOC-01 ถึง DOC-05 และเอกสาร Wireframe'], ['วันที่ตรวจรับ', '........ / ........ / ............']]),
      gap(120),
      P(r('ผลการตรวจรับ', { bold: true, color: PRI })),
      P('☐  ยอมรับงาน ระบบทำงานครบถ้วนตรงตามข้อตกลง (DOC-01)'),
      P('☐  ยอมรับงานโดยมีเงื่อนไข ให้แก้ไขรายการต่อไปนี้ภายในวันที่ ........ / ........ / ............'),
      P('      ........................................................................................................................................................', { after: 40 }),
      P('      ........................................................................................................................................................'),
      P('☐  ไม่ยอมรับงาน เนื่องจาก ........................................................................................................................'),
      gap(120),
      sign([{ role: 'ผู้พัฒนา คนที่ 1 (นักศึกษาฝึกงาน)', name: INFO.intern }, { role: 'ผู้พัฒนา คนที่ 2 (นักศึกษาฝึกงาน)', name: INFO.intern2 }]),
      gap(120),
      sign([{ role: 'พี่เลี้ยง คนที่ 1', name: INFO.mentor }, { role: 'พี่เลี้ยง คนที่ 2', name: INFO.mentor2 }, { role: 'ผู้ตรวจรับงาน (ผู้ว่าจ้าง)', name: INFO.client }]),
    ] },
  ]);
}

// =====================================================================================================
// DOC-00 index, file management and checklist
// =====================================================================================================
async function doc00() {
  const file = '00_DocumentIndex_Checklist_v1.0.docx';
  const files = [
    ['00_DocumentIndex_Checklist_v1.0', 'สารบัญเอกสาร การจัดการไฟล์ และเช็กลิสต์ (ฉบับนี้)'],
    ['01_Agreement_v1.0', 'DOC-01 ข้อตกลงโครงการ'],
    ['02_ProjectPlan_v1.0', 'DOC-02 แผนการดำเนินงาน'],
    ['03_MeetingRecord_20261215', 'DOC-03 แบบบันทึกการประชุม และทะเบียนการเปลี่ยนแปลง'],
    ['04_SoftwareDesign_Sitemap_v1.0', 'DOC-04 การออกแบบระบบและผังเว็บไซต์'],
    ['04_SoftwareDesign_Wireframe_v1.0', `DOC-04 เอกสารแนบ: Wireframe และคำอธิบายระบบ ${WF_PAGES} หน้า`],
    ['05_UAT_AcceptanceRecord_v1.0', 'DOC-05 การทดสอบและบันทึกการตรวจรับงาน'],
    ['รวมเอกสาร_ISO29110_v1.0.pdf', 'เอกสารทุกฉบับข้างบน (ยกเว้นเอกสารแนบ Wireframe) รวมเป็น PDF ไฟล์เดียว'],
    ['05_หลักฐานการทดสอบ/', 'ผลการทดสอบดิบ (uat-results.json) และสคริปต์ทดสอบ (uat.mjs)'],
  ];
  const chk = [
    ['☑', 'จัดทำ Agreement ระบุชื่อโครงการ ขอบเขตงาน (ทำ/ไม่ทำ) ระยะเวลา และผู้รับผิดชอบ', 'นักศึกษาฝึกงาน', 'จัดทำแล้ว · เติมชื่อและวันที่ที่ยังรอข้อมูล แล้วลงนาม'],
    ['☑', 'จัดทำ Project Plan วางไทม์ไลน์ตั้งแต่เริ่มจนจบฝึกงาน และระบุเทคโนโลยีที่ใช้', 'นักศึกษาฝึกงาน', 'จัดทำแล้ว · เติมวันสิ้นสุดฝึกงาน'],
    ['◐', 'บันทึก Meeting Record สรุปประเด็นสำคัญทุกครั้งที่มีการประชุมคุยงาน', 'นักศึกษาฝึกงาน', 'มีแบบฟอร์มและทะเบียนการเปลี่ยนแปลงแล้ว · ต้องกรอกตามการประชุมจริงทุกครั้ง'],
    ['☑', 'จัดทำ Software Design / Sitemap (เน้นเอกสารโครงสร้างและโค้ดเป็นหลัก)', 'นักศึกษาฝึกงาน / พี่เลี้ยง', `จัดทำแล้ว + เอกสาร Wireframe ${WF_PAGES} หน้า · รอพี่เลี้ยงตรวจ`],
    ['◐', 'ทดสอบ UAT ตรงตามข้อตกลง ประเมินความเสี่ยง และเซ็นส่งมอบ Acceptance Record', 'นักศึกษาฝึกงาน / พี่เลี้ยง', `ทดสอบก่อนส่งตรวจรับแล้ว (${UAT.results.length} กรณี ล่าสุด ${UAT_DATE}) และประเมินความเสี่ยงแล้ว · รอผู้ว่าจ้างทดสอบ UAT และลงนาม`],
    ['◐', 'ตั้งชื่อไฟล์ให้เป็นระบบ สำรองข้อมูล และส่งไฟล์ให้ผู้ดูแลเอกสารกลางอัปโหลดขึ้น Google Drive', 'นักศึกษาฝึกงาน / ผู้ดูแลเอกสารกลาง', 'ตั้งชื่อและสำรองแล้ว · รอส่งให้ผู้ดูแลเอกสารกลางอัปโหลด'],
  ];
  await save(file, 'DOC-00', 'สารบัญเอกสารและเช็กลิสต์', [{ children: [
    ...titleBlock('DOC-00', 'สารบัญเอกสารและเช็กลิสต์', 'Document Index & Deliverable Checklist', 'รายการเอกสารทั้งหมดตาม ISO/IEC 29110 (คัดย่อ 5 รายการจาก 23 รายการ) วิธีตั้งชื่อและสำรองไฟล์ และเช็กลิสต์ตรวจความครบถ้วนก่อนส่งมอบงานและนำเสนออาจารย์'),
    H1('1. รายการเอกสาร'),
    table([4300, 5446], [['ชื่อไฟล์ (มีทั้ง .docx และ .pdf)', 'เนื้อหา'], ...files], { zebra: true }),
    H1('2. การตั้งชื่อไฟล์ (File Naming Convention)'),
    ...bullets([
      [r('รูปแบบ: ', { bold: true }), r('ลำดับเอกสาร_ชื่อเรื่อง_เวอร์ชัน เช่น 01_Agreement_v1.0.docx')],
      [r('บันทึกการประชุม: ', { bold: true }), r('ใช้วันที่ประชุม (ค.ศ.) แทนเวอร์ชัน เช่น 03_MeetingRecord_20261215.docx')],
      [r('แก้ไขเอกสาร: ', { bold: true }), r('ก่อนลงนาม เอกสารเป็นฉบับร่าง v1.0 สร้างใหม่ได้โดยไม่ขึ้นเวอร์ชัน (บันทึกวันที่ในตาราง "ประวัติการแก้ไข") · หลังลงนาม แก้เมื่อไรเพิ่มเลขเวอร์ชัน (v1.0 → v1.1) และเก็บฉบับเก่าไว้ ไม่เขียนทับ')],
      [r('ห้ามใช้: ', { bold: true }), r('ชื่อแบบ "final", "ล่าสุดจริง", "แก้2" เพราะตรวจย้อนหลังไม่ได้')],
    ]),
    H1('3. การสำรองข้อมูล (Backup)'),
    P('พื้นที่แชร์ไฟล์ของบริษัทเต็ม และบัญชีหลุดเมื่อใช้หลายเครื่องพร้อมกัน จึงเก็บไฟล์งานไว้ 3 ที่ควบคู่กันเสมอ:', { after: 60 }),
    table([2800, 4146, 2800], [['ที่เก็บ', 'อะไร', 'ใครดูแล'],
      ['เครื่องผู้พัฒนา', 'D:\\ฝึกงานดินสอ\\เอกสาร-ISO29110 (ต้นฉบับ) และไฟล์ zip สำรองแยกตามวันที่ในโฟลเดอร์ สำรองเอกสาร', 'นักศึกษาฝึกงาน'],
      ['คลาวด์ส่วนตัว (Git)', 'ที่เก็บ GitHub ส่วนตัว ipps-project (เอกสาร) และ ipps-website (โค้ด) มีประวัติทุกเวอร์ชัน', 'นักศึกษาฝึกงาน'],
      ['Google Drive ของทีม', 'ไฟล์ล่าสุดทุกฉบับ ให้ทุกคนในทีมเปิดได้', 'ผู้ดูแลเอกสารกลาง (อัปโหลดเอกสาร)'],
    ], { zebra: true }),
    gap(80),
    ...bullets(['ทุกครั้งที่แก้เอกสาร: บันทึกไฟล์ใหม่ตามชื่อเวอร์ชัน ทำ zip สำรอง บันทึกเข้า Git แล้วส่งไฟล์ให้ผู้ดูแลเอกสารกลางอัปโหลดขึ้น Google Drive', 'ส่งให้ผู้ดูแลเอกสารกลางทั้งไฟล์ .docx (แก้ไขต่อได้) และ .pdf (เปิดดูได้ทุกเครื่อง)']),
    H1('4. เช็กลิสต์ตรวจความครบถ้วนก่อนส่งมอบงานและนำเสนออาจารย์'),
    P(r(`สถานะ ณ ${TODAY} · ☑ เสร็จ · ◐ เสร็จบางส่วน (ดูหมายเหตุ) · ☐ ยังไม่เริ่ม`, { size: SM, color: GREY }), { after: 80 }),
    table([800, 4346, 1900, 2700], [['สถานะ', 'รายการตรวจสอบ', 'ผู้รับผิดชอบหลัก', 'หมายเหตุ'], ...chk], { zebra: true, cellOpt: (i, j) => (i && j === 0 ? { align: AlignmentType.CENTER } : {}) }),
    H1('5. ข้อมูลที่ต้องเติมก่อนส่ง'),
    P(MISSING.length ? `กรอกในไฟล์ ข้อมูลสำหรับอัปเดต\\ข้อมูลโครงการ.txt แล้วสั่งอัปเดตเอกสาร ช่อง [รอข้อมูล: …] สีส้มจะเปลี่ยนเป็นข้อมูลจริงทุกฉบับ ยังขาด ${MISSING.length} ช่อง:` : 'ข้อมูลโครงการกรอกครบทุกช่องแล้ว ที่ยังต้องทำต่อ:', { after: 60 }),
    ...bullets([...MISSING, 'บันทึกการประชุมจริงทุกครั้ง (DOC-03 ส่วนที่ 1)', 'คำตอบจากผู้ว่าจ้างในเรื่องที่รอยืนยัน (DOC-01 ข้อ 3.3)']),
  ] }]);
}

(async () => {
  await doc00(); await doc01(); await doc02(); await doc03(); await doc04(); await doc05();
})().catch((e) => { console.error(e); process.exit(1); });
