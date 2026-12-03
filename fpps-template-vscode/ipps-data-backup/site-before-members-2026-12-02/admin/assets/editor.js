// The rich text editor (REQ-CMS-02): Jodit 4 (MIT, assets/vendor/jodit). It keeps the old site's tables and
// captions as they are. Pictures pasted or dropped into the text are first kept inside the text; before saving,
// prepareHtml() uploads each one to the server and puts the file's address in its place.
import { upload } from './admin.js';

let loading = null;
export function loadJodit() {
  if (window.Jodit) return Promise.resolve(window.Jodit);
  loading ||= new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = 'assets/vendor/jodit/jodit.min.css';
    document.head.append(css);
    const s = document.createElement('script');
    s.src = 'assets/vendor/jodit/jodit.min.js';
    s.onload = () => resolve(window.Jodit);
    s.onerror = () => { loading = null; reject(new Error('โหลดตัวแก้ไขข้อความไม่สำเร็จ กรุณาโหลดหน้าใหม่')); };
    document.head.append(s);
  });
  return loading;
}

// Jodit has no Thai language file, so the words on its buttons and windows are given here
const TH = {
  'Type something': 'พิมพ์เนื้อหาที่นี่…', 'Start writing...': 'พิมพ์เนื้อหาที่นี่…',
  Bold: 'ตัวหนา', Italic: 'ตัวเอียง', Underline: 'ขีดเส้นใต้', 'Strike through': 'ขีดฆ่า', Superscript: 'ตัวยก', Subscript: 'ตัวห้อย',
  'Insert Unordered List': 'รายการแบบจุด', 'Insert Ordered List': 'รายการแบบตัวเลข', 'Decrease Indent': 'ลดการเยื้อง', 'Increase Indent': 'เพิ่มการเยื้อง',
  Align: 'จัดแนว', 'Align Left': 'ชิดซ้าย', 'Align Center': 'กึ่งกลาง', 'Align Right': 'ชิดขวา', 'Align Justify': 'เต็มบรรทัด',
  'Insert format block': 'รูปแบบย่อหน้า', Paragraph: 'ย่อหน้า', Normal: 'ข้อความปกติ', 'Heading 1': 'หัวข้อ 1', 'Heading 2': 'หัวข้อใหญ่',
  'Heading 3': 'หัวข้อรอง', 'Heading 4': 'หัวข้อย่อย', Quote: 'ข้อความยกมา', Code: 'โค้ด',
  'Insert link': 'ใส่ลิงก์', 'Insert Image': 'ใส่รูปภาพ', 'Insert youtube/vimeo video': 'ใส่วิดีโอ YouTube หรือ Vimeo', 'Insert table': 'ใส่ตาราง',
  'Insert Horizontal Line': 'ใส่เส้นคั่น', 'Insert special character': 'ใส่อักขระพิเศษ',
  Undo: 'เลิกทำ', Redo: 'ทำซ้ำ', 'Clear Formatting': 'ล้างรูปแบบตัวอักษร', Find: 'ค้นหา', Replace: 'แทนที่', 'Search for': 'ค้นหาคำ', 'Replace with': 'แทนที่ด้วย',
  'Change mode': 'ดู/แก้โค้ด HTML', 'Open in fullsize': 'เต็มจอ', 'Exit fullsize': 'ออกจากเต็มจอ', 'Select all': 'เลือกทั้งหมด',
  Upload: 'อัปโหลด', URL: 'ที่อยู่ (URL)', Browse: 'เลือกไฟล์', 'Drop image': 'ลากรูปมาวางที่นี่', 'Drop file': 'ลากไฟล์มาวางที่นี่', 'or click': 'หรือคลิกเพื่อเลือก',
  'Alternative text': 'คำอธิบายรูป (ให้ผู้ใช้โปรแกรมอ่านหน้าจอ)', Insert: 'ใส่', Cancel: 'ยกเลิก', Ok: 'ตกลง', OK: 'ตกลง', Update: 'บันทึก', Save: 'บันทึก',
  Unlink: 'เอาลิงก์ออก', 'Edit link': 'แก้ลิงก์', Text: 'ข้อความที่แสดง', 'Open in new tab': 'เปิดในแท็บใหม่', 'No follow': 'ไม่ให้ค้นหาติดตาม (nofollow)',
  Delete: 'ลบ', Remove: 'เอาออก', Edit: 'แก้ไข', pencil: 'แก้ไข', 'Image properties': 'คุณสมบัติรูป', Title: 'ชื่อ', Link: 'ลิงก์', Width: 'กว้าง',
  Height: 'สูง', Advanced: 'ขั้นสูง', Margins: 'ระยะขอบ', Styles: 'สไตล์', Classes: 'คลาส', 'Border radius': 'ความโค้งมุม', Image: 'รูปภาพ',
  'Vertical align': 'แนวตั้ง', Top: 'บน', Middle: 'กลาง', Bottom: 'ล่าง', Left: 'ซ้าย', Right: 'ขวา', Center: 'กลาง', Justify: 'เต็มบรรทัด',
  'Add column before': 'เพิ่มคอลัมน์ทางซ้าย', 'Add column after': 'เพิ่มคอลัมน์ทางขวา', 'Add row above': 'เพิ่มแถวด้านบน', 'Add row below': 'เพิ่มแถวด้านล่าง',
  'Delete table': 'ลบตาราง', 'Delete row': 'ลบแถว', 'Delete column': 'ลบคอลัมน์', 'Empty cell': 'ล้างช่อง', Merge: 'รวมช่อง',
  'Split vertical': 'แบ่งช่องแนวตั้ง', 'Split horizontal': 'แบ่งช่องแนวนอน', 'Chars: %d': 'ตัวอักษร: %d', 'Words: %d': 'คำ: %d',
  'Paste as HTML': 'วางแบบ HTML', Keep: 'คงรูปแบบ', Clean: 'ล้างรูปแบบ', 'Insert as Text': 'วางเป็นข้อความล้วน', 'Insert only Text': 'วางเฉพาะข้อความ',
  'You can only edit your own images. Download this image on the host?': 'แก้ได้เฉพาะรูปที่อัปโหลดเอง',
  'Your code is similar to HTML. Keep as HTML?': 'ข้อความที่วางดูเหมือน HTML จะเก็บเป็น HTML ไหม?',
  'Word Paste Detected': 'วางจาก Word', 'The pasted content is coming from a Microsoft Word/Excel document. Do you want to keep the format or clean it up?': 'ข้อความที่วางมาจาก Word/Excel จะคงรูปแบบเดิมหรือล้างรูปแบบ?',
};

// editor = await makeEditor(textarea, {onChange}); editor.value is the HTML
export async function makeEditor(textarea, { onChange, height = 560 } = {}) {
  const Jodit = await loadJodit();
  const ed = Jodit.make(textarea, {
    language: 'th',
    i18n: { th: TH },
    height, minHeight: 320,
    toolbarAdaptive: false,
    toolbarSticky: true, toolbarStickyOffset: 64, // below the sticky top bar
    buttons: ['paragraph', '|', 'bold', 'italic', 'underline', 'strikethrough', '|', 'ul', 'ol', 'outdent', 'indent', 'align', '|',
      'link', 'image', 'video', 'table', 'hr', 'symbols', '|', 'undo', 'redo', 'eraser', 'find', '|', 'source', 'fullsize'],
    controls: { paragraph: { list: { p: 'Normal', h2: 'Heading 2', h3: 'Heading 3', h4: 'Heading 4', blockquote: 'Quote' } } },
    disablePlugins: ['ai-assistant', 'speech-recognize', 'about', 'print', 'file', 'spellcheck'],
    hidePoweredByJodit: true, showXPathInStatusbar: false, showCharsCounter: false, showWordsCounter: true,
    // text pasted from Word or web pages keeps its structure (headings, lists, tables) but not its colours and fonts
    askBeforePasteHTML: false, askBeforePasteFromWord: false, defaultActionOnPaste: 'insert_clear_html', defaultActionOnPasteFromWord: 'insert_clear_html',
    uploader: { insertImageAsBase64URI: true, imagesExtensions: ['jpg', 'png', 'jpeg', 'gif', 'webp'] },
    link: { noFollowCheckbox: false, openInNewTabCheckbox: true },
    image: { editSrc: true, editTitle: false, editLink: true, editAlign: true, editSize: true, editMargins: false, editClass: false, editStyle: false, editId: false, editBorderRadius: false },
    beautifyHTML: false, // keeps the old content's markup as it is
  });
  if (onChange) ed.events.on('change', onChange);
  return ed;
}

// Uploads the pictures that are still inside the text (pasted / dropped) and returns the HTML with their addresses.
export async function prepareHtml(html, onStatus) {
  if (!/src=["']data:image\//i.test(html)) return html;
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const imgs = [...doc.querySelectorAll('img[src^="data:image/"]')];
  let i = 0;
  for (const img of imgs) {
    onStatus?.(`กำลังอัปโหลดรูปในเนื้อหา ${++i}/${imgs.length}`);
    const blob = await (await fetch(img.getAttribute('src'))).blob();
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' }[blob.type];
    if (!ext) { img.remove(); continue; } // e.g. a pasted BMP/TIFF: the server would not take it
    const up = await upload(new File([blob], `รูปในเนื้อหา.${ext}`, { type: blob.type }), 'image');
    img.setAttribute('src', up.url);
    if (up.width && up.height && !img.getAttribute('width')) { img.setAttribute('width', up.width); img.setAttribute('height', up.height); }
  }
  return doc.body.innerHTML;
}
