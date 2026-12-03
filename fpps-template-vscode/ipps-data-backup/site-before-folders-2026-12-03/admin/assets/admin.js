// Shared code of the back office (ระบบหลังบ้าน): API calls, the page frame (menu + top bar), login check,
// messages, confirm dialog and uploads with progress. Every admin page has <base href="../">, so all relative
// addresses (api/v1/…, assets/…, uploads/…, admin/…) start from the site root, the same as on the public pages.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const icon = (name, cls = '') => `<svg class="ic ${cls}" aria-hidden="true" focusable="false"><use href="assets/img/icons.svg#i-${name}"></use></svg>`;
export const params = () => new URLSearchParams(location.search);

/* ── dates and sizes in Thai ──────────────────────────────────────────────── */
const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
// "2024-05-01" → "1 พ.ค. 2567"
export function thDate(iso) {
  if (!iso) return '';
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return y ? `${d} ${MONTHS[m - 1]} ${y + 543}` : '';
}
// a moment (ISO time in UTC) in the computer's local time: "2 ธ.ค. 2569 14:05"
export function thTime(iso) {
  if (!iso) return '';
  const t = new Date(iso);
  if (Number.isNaN(+t)) return '';
  return `${t.getDate()} ${MONTHS[t.getMonth()]} ${t.getFullYear() + 543} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
}
// "เมื่อ 5 นาทีที่แล้ว" for recent moments, the date otherwise
export function ago(iso) {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (!(s >= 0)) return thTime(iso);
  if (s < 60) return 'เมื่อสักครู่';
  if (s < 3600) return `${Math.floor(s / 60)} นาทีที่แล้ว`;
  if (s < 86400) return `${Math.floor(s / 3600)} ชั่วโมงที่แล้ว`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} วันที่แล้ว`;
  return thTime(iso);
}
export function fmtSize(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}
export const num = (n) => Number(n || 0).toLocaleString('th-TH');

/* ── API ──────────────────────────────────────────────────────────────────── */
export class ApiFail extends Error {
  constructor(status, error = {}) {
    super(error.message || (status ? `เกิดข้อผิดพลาด (${status})` : 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ต'));
    this.status = status;
    this.code = error.code || '';
    this.details = error.details || [];
  }
}
const NO_API = 'ระบบหลังบ้านต้องเปิดผ่านเซิร์ฟเวอร์ของเว็บ (npm run dev หรือ npm start) จึงจะใช้งานได้';

export function goLogin() {
  const here = location.pathname.split('/').pop() + location.search;
  location.replace(`admin/login.html${/^[a-z-]+\.html/.test(here) && !here.startsWith('login') ? `?next=${encodeURIComponent(here)}` : ''}`);
}

// api('items', {query:{page:2}}) → {data, meta}. Throws ApiFail; a lost session goes to the login page.
export async function api(path, { method = 'GET', body, query, login = true } = {}) {
  const qs = query ? `?${new URLSearchParams(Object.entries(query).filter(([, v]) => v !== '' && v != null))}` : '';
  let res;
  try {
    res = await fetch(`api/v1/admin/${path}${qs}`, {
      method, cache: 'no-store', credentials: 'same-origin',
      headers: { 'X-Requested-With': 'fetch', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch { throw new ApiFail(0); }
  if (res.status === 204) return { data: null };
  if (!(res.headers.get('content-type') || '').includes('application/json')) throw new ApiFail(res.status, { code: 'no_api', message: NO_API });
  const json = await res.json();
  if (!res.ok) {
    if (res.status === 401 && login) goLogin();
    throw new ApiFail(res.status, json.error);
  }
  return json;
}

// sends a file as it is (the server checks its type and size); onProgress gets 0…1
export const LIMITS = {
  image: { max: 15, ext: ['jpg', 'jpeg', 'png', 'gif', 'webp'], text: 'รูปภาพ JPG, PNG, GIF หรือ WEBP' },
  document: { max: 150, ext: ['pdf', 'docx', 'pptx', 'xlsx', 'doc', 'ppt', 'xls'], text: 'เอกสาร PDF, DOCX, PPTX, XLSX' },
  video: { max: 1024, ext: ['mp4', 'webm'], text: 'วิดีโอ MP4 หรือ WEBM' },
};
export function checkFile(file, kind) {
  const l = LIMITS[kind];
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!l.ext.includes(ext)) return `ไฟล์ "${file.name}" ไม่ใช่${l.text}`;
  if (file.size > l.max * 1024 * 1024) return `ไฟล์ "${file.name}" ใหญ่เกิน ${l.max >= 1024 ? '1 GB' : `${l.max} MB`}`;
  if (!file.size) return `ไฟล์ "${file.name}" ว่างเปล่า`;
  return '';
}
export function upload(file, kind, onProgress) {
  const problem = checkFile(file, kind);
  if (problem) return Promise.reject(new ApiFail(422, { message: problem }));
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `api/v1/admin/uploads?kind=${kind}&name=${encodeURIComponent(file.name)}`);
    xhr.setRequestHeader('X-Requested-With', 'fetch');
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
    xhr.onload = () => {
      let j = null;
      try { j = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status === 201 && j) resolve(j.data);
      else { if (xhr.status === 401) goLogin(); reject(new ApiFail(xhr.status, j?.error || (j ? {} : { message: NO_API }))); }
    };
    xhr.onerror = () => reject(new ApiFail(0));
    xhr.send(file);
  });
}

/* ── messages, confirm, busy buttons, form errors ─────────────────────────── */
export function toast(message, { error = false } = {}) {
  let box = $('.a-toasts');
  if (!box) { box = document.createElement('div'); box.className = 'a-toasts'; box.setAttribute('aria-live', 'polite'); document.body.append(box); }
  const t = document.createElement('div');
  t.className = `a-toast${error ? ' a-toast--err' : ''}`;
  t.setAttribute('role', error ? 'alert' : 'status');
  t.innerHTML = `${icon(error ? 'alert' : 'check-circle')}<span>${esc(message)}</span>`;
  box.append(t);
  setTimeout(() => t.remove(), error ? 7000 : 3500);
}
export const fail = (e) => toast(e?.message || String(e), { error: true });

// await confirmBox({title, text, ok:'ลบ', danger:true}) → true / false
export function confirmBox({ title, text = '', ok = 'ยืนยัน', cancel = 'ยกเลิก', danger = false }) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = 'a-dialog';
    d.innerHTML = `<form method="dialog"><div class="a-dialog__body"><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}</div>
      <div class="a-dialog__actions"><button class="a-btn a-btn--ghost" value="no">${esc(cancel)}</button>
      <button class="a-btn${danger ? ' a-btn--danger' : ''}" value="yes">${esc(ok)}</button></div></form>`;
    document.body.append(d);
    d.addEventListener('close', () => { resolve(d.returnValue === 'yes'); d.remove(); });
    d.showModal();
    $('button[value="no"]', d).focus(); // the safe choice has the focus
  });
}

// await askBox({title, label, type:'password'}) → the text, or null when cancelled
export function askBox({ title, text = '', label, type = 'text', ok = 'ตกลง', help = '' }) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = 'a-dialog';
    d.innerHTML = `<form method="dialog"><div class="a-dialog__body"><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}
      <div class="a-field"><label for="ask-in">${esc(label)}</label><input class="a-input" id="ask-in" type="${type}" autocomplete="${type === 'password' ? 'new-password' : 'off'}"${help ? ' aria-describedby="ask-help"' : ''}>
      ${help ? `<p class="a-help" id="ask-help">${esc(help)}</p>` : ''}</div></div>
      <div class="a-dialog__actions"><button class="a-btn a-btn--ghost" value="no" formnovalidate>ยกเลิก</button><button class="a-btn" value="yes">${esc(ok)}</button></div></form>`;
    document.body.append(d);
    const input = $('#ask-in', d);
    d.addEventListener('close', () => { resolve(d.returnValue === 'yes' && input.value ? input.value : null); d.remove(); });
    d.showModal();
    input.focus();
  });
}

// runs fn while the button shows a spinner (and cannot be pressed twice)
export async function busy(btn, fn) {
  if (btn?.classList.contains('is-busy')) return undefined;
  btn?.classList.add('is-busy'); btn?.setAttribute('aria-busy', 'true');
  try { return await fn(); } finally { btn?.classList.remove('is-busy'); btn?.removeAttribute('aria-busy'); }
}

// shows the server's per-field messages under the fields (name="…"); returns true when some were shown
export function showErrors(form, e) {
  clearErrors(form);
  let shown = false;
  for (const d of e?.details || []) {
    const input = form.querySelector(`[name="${d.field}"]`);
    if (!input) continue;
    const field = input.closest('.a-field') || input.parentElement;
    field.classList.add('has-error');
    const p = document.createElement('p');
    p.className = 'a-error'; p.id = `err-${d.field}`; p.textContent = d.message;
    field.append(p);
    input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', p.id);
    if (!shown) input.focus();
    shown = true;
  }
  return shown;
}
export function clearErrors(form) {
  $$('.a-error', form).forEach((p) => p.remove());
  $$('.has-error', form).forEach((f) => f.classList.remove('has-error'));
  $$('[aria-invalid]', form).forEach((i) => { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); });
}

/* ── page frame ───────────────────────────────────────────────────────────── */
export const ROLE_TH = { admin: 'ผู้ดูแลระบบสูงสุด', editor: 'ผู้แก้ไขเนื้อหา' };
// The menu in groups. Under "เนื้อหาทั้งหมด" come the parts of the website (จดหมายข่าว, บทความ …) with their counts,
// the same parts as the site's own menu; each opens the content list of that part.
const NAV = [
  { label: 'สรุปข้อมูล' },
  { href: 'index.html', icon: 'home', text: 'ภาพรวม', perm: 'content.read' },
  { href: 'reports.html', icon: 'clipboard-check', text: 'รายงาน', perm: 'reports.read' },
  { label: 'เนื้อหาเว็บไซต์' },
  { href: 'items.html', icon: 'file-text', text: 'เนื้อหาทั้งหมด', perm: 'content.read', also: ['item.html'], sections: true },
  { href: 'item.html', icon: 'edit', text: 'เพิ่มเนื้อหาใหม่', perm: 'content.write', only: (p) => !p.get('id') },
  { href: 'pages.html', icon: 'info', text: 'หน้าเกี่ยวกับเรา', perm: 'pages.write' },
  { href: 'videos.html', icon: 'video', text: 'วิดีโอ', perm: 'videos.write' },
  { href: 'files.html', icon: 'download', text: 'ไฟล์ให้ดาวน์โหลด', perm: 'files.write' },
  { href: 'trash.html', icon: 'archive', text: 'ถังขยะ', perm: 'content.delete' },
  { label: 'สมาชิกและข้อความ' },
  { href: 'members.html', icon: 'user-plus', text: 'สมาชิก', perm: 'members.manage', badge: 'pending_members', badgeText: 'รอยืนยันอีเมล' },
  { href: 'messages.html', icon: 'mail', text: 'กล่องข้อความ', perm: 'messages.read', badge: 'messages', badgeText: 'ข้อความใหม่' },
  { label: 'ตั้งค่าระบบ' },
  { href: 'users.html', icon: 'users', text: 'ผู้ดูแลระบบ', perm: 'admins.manage' },
  { href: 'emails.html', icon: 'message', text: 'อีเมลจากระบบ', perm: 'admins.manage' },
  { href: 'audit.html', icon: 'history', text: 'บันทึกการใช้งาน', perm: 'audit.read' },
  { href: 'account.html', icon: 'key', text: 'บัญชีของฉัน' },
];
// small numbers next to menu entries (new messages, members who have not confirmed their e-mail)
let badgeData = null;
async function drawBadges(fresh = true) {
  try {
    if (fresh || !badgeData) badgeData = (await api('badges')).data; // a redrawn menu reuses the last numbers
    const b = badgeData;
    for (const n of NAV.filter((x) => x.badge)) {
      const a = $(`.a-nav a[href="admin/${n.href}"]`);
      if (!a) continue;
      a.querySelector('.a-nav__badge')?.remove();
      if (b[n.badge] > 0) a.insertAdjacentHTML('beforeend', `<span class="a-nav__badge" title="${n.badgeText}">${num(b[n.badge])}<span class="sr-only"> ${n.badgeText}</span></span>`);
    }
  } catch { /* badges are a nicety */ }
}
export const refreshBadges = drawBadges;
export const can = (me, perm) => !perm || (me?.permissions || []).includes(perm);

// the parts of the website and their categories (from the API), for the menu and the content pages
let taxonomy = null;
export const getTaxonomy = async () => (taxonomy ||= (await api('categories')).data);
export const SECTION_ICON = { about: 'info', newsletter: 'newspaper', articles: 'file-text', publications: 'book-open', activities: 'users', radio: 'radio', english: 'globe' };

function navHTML(me, file) {
  const p = params();
  const section = file === 'items.html' ? p.get('section') || (taxonomy?.cats.find((c) => c.slug === p.get('cat'))?.section ?? '') : '';
  const out = [];
  for (const n of NAV) {
    if (n.label) { out.push(`<li class="a-nav__label" aria-hidden="true">${n.label}</li>`); continue; }
    if (!can(me, n.perm)) continue;
    // "เพิ่มเนื้อหาใหม่" is the current page only for a new item; an existing one belongs to "เนื้อหาทั้งหมด"
    const current = n.only ? file === n.href && n.only(p) : (file === n.href && !(n.sections && section)) || ((n.also || []).includes(file) && !!p.get('id'));
    out.push(`<li><a href="admin/${n.href}"${current ? ' aria-current="page"' : ''}>${icon(n.icon)}<span>${n.text}</span></a>`);
    if (n.sections && taxonomy) {
      const count = (s) => taxonomy.cats.filter((c) => c.section === s).reduce((a, c) => a + c.published + c.drafts, 0);
      out.push(`<ul class="a-nav__sub" aria-label="เนื้อหาแยกตามส่วนของเว็บไซต์">${taxonomy.sections.map((s) => `<li><a href="admin/items.html?section=${encodeURIComponent(s.slug)}"${section === s.slug ? ' aria-current="page"' : ''}>
        ${icon(SECTION_ICON[s.slug] || 'file-text')}<span>${esc(s.th)}</span><span class="a-nav__count">${num(count(s.slug))}</span></a></li>`).join('')}</ul>`);
    }
    out.push('</li>');
  }
  return out.join('');
}

// draws the frame and returns the <main> to fill
function shell(me, title) {
  const file = location.pathname.split('/').pop() || 'index.html';
  document.body.innerHTML = `
    <a class="skip" href="${esc(location.href.split('#')[0])}#main">ข้ามไปยังเนื้อหา</a>
    <div class="a-app">
      <nav class="a-side" id="a-side" aria-label="เมนูหลังบ้าน">
        <a class="a-brand" href="admin/index.html"><img src="assets/img/ipps-emblem.gif" alt="" width="42" height="42">
          <span><strong>สถาบันนโยบายศึกษา</strong><small>ระบบหลังบ้าน</small></span></a>
        <ul class="a-nav">${navHTML(me, file)}</ul>
        <div class="a-side__foot"><a href="index.html" target="_blank" rel="noopener">${icon('external')} ดูหน้าเว็บไซต์</a></div>
      </nav>
      <div class="a-main">
        <header class="a-top">
          <button class="a-btn a-btn--ghost a-btn--icon a-menu-btn" type="button" aria-controls="a-side" aria-expanded="false" aria-label="เปิดเมนู">${icon('menu')}</button>
          <h1>${esc(title)}</h1>
          <div class="a-top__user">
            <span class="a-who">${icon('user')} ${esc(me.first_name || me.email)} <span class="a-chip a-chip--${me.role}">${ROLE_TH[me.role] || me.role}</span></span>
            <button class="a-btn a-btn--outline a-btn--sm" type="button" data-logout>${icon('log-out')} ออกจากระบบ</button>
          </div>
        </header>
        <main class="a-content" id="main" tabindex="-1"></main>
      </div>
    </div>`;
  const side = $('#a-side');
  const menuBtn = $('.a-menu-btn');
  menuBtn.addEventListener('click', () => {
    const open = side.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) $('a', side).focus();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && side.classList.contains('is-open')) { side.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.focus(); } });
  // a label that ends up with no links under it is dropped
  $$('.a-nav__label', side).forEach((l) => { const next = l.nextElementSibling; if (!next || next.classList.contains('a-nav__label')) l.remove(); });
  $('[data-logout]').addEventListener('click', async (e) => {
    await busy(e.currentTarget, () => api('auth/logout', { method: 'POST', login: false }).catch(() => {}));
    location.replace('admin/login.html');
  });
  return $('#main');
}

function fatal(message) {
  document.body.innerHTML = `<div class="a-auth"><div class="a-auth__card" role="alert"><div class="a-auth__brand">
    <img src="assets/img/ipps-emblem.gif" alt="" width="72" height="72"><h1>เปิดหน้านี้ไม่ได้</h1><p>${esc(message)}</p></div>
    <a class="a-btn" href="admin/index.html" style="width:100%">${icon('home')} กลับหน้าภาพรวม</a></div></div>`;
}

// Every admin page starts here: checks the session (→ login page), draws the frame, then calls render.
export async function boot({ title, perm }, render) {
  document.title = `${title} | หลังบ้าน สถาบันนโยบายศึกษา`;
  let me;
  try { me = (await api('me')).data; } catch (e) { if (e.status !== 401) fatal(e.message); return; }
  if (!can(me, perm)) { fatal('บัญชีของคุณไม่มีสิทธิ์ใช้หน้านี้ หากต้องใช้ กรุณาติดต่อผู้ดูแลระบบสูงสุด'); return; }
  currentUser = me;
  if (can(me, 'content.read')) await getTaxonomy().catch(() => {}); // the menu lists the parts of the site
  const main = shell(me, title);
  drawBadges();
  try { await render({ me, main }); } catch (e) { console.error(e); main.innerHTML = `<div class="a-card a-empty" role="alert">${icon('alert')} ${esc(e.message || 'เกิดข้อผิดพลาด')}</div>`; }
}

// redraws the menu after the address changed without loading a page (a new item got its id)
let currentUser = null;
export function refreshNav() {
  const ul = $('.a-nav');
  if (ul && currentUser) ul.innerHTML = navHTML(currentUser, location.pathname.split('/').pop() || 'index.html');
  $$('.a-nav__label').forEach((l) => { const next = l.nextElementSibling; if (!next || next.classList.contains('a-nav__label')) l.remove(); });
  drawBadges(false);
}

// sets the page heading (e.g. the title of the item being edited)
export function setTitle(text) {
  const h = $('.a-top h1');
  if (h) h.textContent = text;
  document.title = `${text} | หลังบ้าน สถาบันนโยบายศึกษา`;
}

/* ── small pieces used by several pages ───────────────────────────────────── */
// what each line of the audit log means
export const ACTION_TH = {
  'item.create': 'เพิ่มเรื่องใหม่', 'item.update': 'แก้ไขเรื่อง', 'item.delete': 'ลบเรื่อง (ไปถังขยะ)', 'item.restore': 'ย้อนกลับไปฉบับก่อน',
  'item.undelete': 'กู้คืนจากถังขยะ', 'attachment.add': 'แนบไฟล์', 'attachment.update': 'แก้ไขไฟล์แนบ', 'attachment.delete': 'ลบไฟล์แนบ', 'attachment.order': 'เรียงลำดับไฟล์แนบ',
  'page.update': 'แก้ไขหน้า', 'video.create': 'เพิ่มวิดีโอ', 'video.update': 'แก้ไขวิดีโอ', 'video.delete': 'ลบวิดีโอ', upload: 'อัปโหลดไฟล์',
  'admin.login': 'เข้าสู่ระบบ', 'admin.create': 'เพิ่มผู้ดูแลระบบ', 'admin.update': 'แก้ไขบัญชีผู้ดูแล', 'admin.password': 'เปลี่ยนรหัสผ่านตัวเอง',
  'member.register': 'สมัครสมาชิก', 'member.verify': 'ยืนยันอีเมล', 'member.reset': 'ตั้งรหัสผ่านใหม่ (ลิงก์ในอีเมล)', 'member.suspend': 'ระงับสมาชิก',
  'member.activate': 'เปิดใช้งานสมาชิก', 'member.delete': 'ลบสมาชิก', 'member.resend': 'ส่งอีเมลยืนยันให้สมาชิกอีกครั้ง',
  'message.status': 'เปลี่ยนสถานะข้อความ', 'message.delete': 'ลบข้อความ', 'files.lock': 'ตั้งไฟล์เป็นเฉพาะสมาชิก', 'files.open': 'เปิดไฟล์ให้ทุกคน',
  'email.test': 'ส่งอีเมลทดสอบ', 'import.json': 'นำเข้าข้อมูลจากเว็บเดิม', 'report.export': 'ส่งออกรายงาน',
};
// where a log line points to (an item, a page, a video …)
export function targetLink(action, target, title = '') {
  if (!target) return '';
  if (action.startsWith('item.') || action.startsWith('attachment.')) return `<a href="admin/item.html?id=${encodeURIComponent(target)}">${esc(title || target)}</a>`;
  if (action === 'page.update') return `<a href="admin/pages.html?slug=${encodeURIComponent(target)}">${esc(target)}</a>`;
  if (action === 'upload') return `<a href="${esc(target)}" target="_blank" rel="noopener">${esc(target.split('/').pop())}</a>`;
  const m = /^(member|message):(\d+)$/.exec(target);
  if (m) return `<a href="admin/${m[1]}s.html?id=${m[2]}">${m[1] === 'member' ? 'สมาชิก' : 'ข้อความ'} #${m[2]}</a>`;
  return esc(title || target);
}
export const statusChip = (s) => (s === 'published' ? `<span class="a-chip a-chip--published">${icon('check')} เผยแพร่แล้ว</span>` : `<span class="a-chip a-chip--draft">${icon('edit')} ฉบับร่าง</span>`);

export function pager(meta, go) {
  const el = document.createElement('div');
  el.className = 'a-pager';
  if (!meta || meta.total_pages <= 1) { el.innerHTML = meta ? `<span>ทั้งหมด ${num(meta.total)} รายการ</span>` : ''; return el; }
  const from = (meta.page - 1) * meta.per_page + 1;
  el.innerHTML = `<span>แสดง ${num(from)}–${num(Math.min(meta.total, from + meta.per_page - 1))} จาก ${num(meta.total)} รายการ</span>
    <span class="a-pager__btns">
      <button class="a-btn a-btn--outline a-btn--sm" type="button" data-go="${meta.page - 1}"${meta.page <= 1 ? ' disabled' : ''}>${icon('chevron-left')} ก่อนหน้า</button>
      <span class="a-btn a-btn--ghost a-btn--sm" aria-current="page">หน้า ${num(meta.page)} / ${num(meta.total_pages)}</span>
      <button class="a-btn a-btn--outline a-btn--sm" type="button" data-go="${meta.page + 1}"${meta.page >= meta.total_pages ? ' disabled' : ''}>ถัดไป ${icon('chevron-right')}</button>
    </span>`;
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b && !b.disabled) go(Number(b.dataset.go)); });
  return el;
}

// a drop zone + file picker; onFiles gets the chosen files
export function dropZone(el, { accept, multiple = false, onFiles }) {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = accept; input.multiple = multiple; input.className = 'sr-only'; input.tabIndex = -1;
  el.append(input);
  el.setAttribute('role', 'button'); el.tabIndex = 0;
  el.addEventListener('click', (e) => { if (e.target !== input) input.click(); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  input.addEventListener('change', () => { if (input.files.length) onFiles([...input.files]); input.value = ''; });
  el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('is-over'); });
  el.addEventListener('dragleave', () => el.classList.remove('is-over'));
  el.addEventListener('drop', (e) => { e.preventDefault(); el.classList.remove('is-over'); const f = [...(e.dataTransfer?.files || [])]; if (f.length) onFiles(multiple ? f : f.slice(0, 1)); });
}

// leave-page warning while there are unsaved changes
export function guardUnsaved(isDirty) {
  window.addEventListener('beforeunload', (e) => { if (isDirty()) { e.preventDefault(); e.returnValue = ''; } });
}
