// flipbook.html?file=uploads/....pdf&title=...&back=... — page-turning e-Book reader
// PDF.js renders the pages, StPageFlip turns them. Both MIT/Apache licensed (see assets/vendor/*/LICENSE).
import { getDocument, GlobalWorkerOptions } from '../../vendor/pdfjs/pdf.min.mjs';
import { $, $$, esc, icon, params } from '../core.js';
import { toast } from '../ui.js';
import { download, safeRedirect, ready, isLocked } from '../auth.js';

GlobalWorkerOptions.workerSrc = 'assets/vendor/pdfjs/pdf.worker.min.mjs';
const p = params();
const file = p.get('file') || '';
const title = p.get('title') || 'e-Book';
const back = safeRedirect(p.get('back'), 'publications.html');
const status = $('[data-fb-status]');
const wrap = $('[data-fb-wrap]');
const bookEl = $('[data-fb-book]');
const panel = $('[data-fb-panel]');

document.title = `${title} | e-Book สถาบันนโยบายศึกษา`;
$('[data-fb-title]').textContent = title;
$('[data-fb-back]').href = back;
$('[data-fb-home]').href = back;

// Only open PDFs that belong to this site (no arbitrary URLs)
const okFile = /^uploads\/[\w\-./]+\.pdf$/i.test(file) && !file.includes('..');
const dl = $('[data-fb-download]');
dl.href = okFile ? file : '#';
dl.addEventListener('click', (e) => { e.preventDefault(); if (okFile) download({ url: file }); });

// a members-only book opened by a guest (e.g. a shared link): log in first, then come back to this book
function membersOnly() {
  const me = encodeURIComponent(location.pathname + location.search);
  $('[data-fb-loading]').innerHTML = `${icon('lock', 'ic--lg')}<span>หนังสือเล่มนี้สำหรับสมาชิก กรุณาเข้าสู่ระบบหรือสมัครสมาชิก (ฟรี) ก่อนอ่าน</span>
    <span style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><a class="btn btn--gold" href="login.html?redirect=${me}">${icon('log-in')} เข้าสู่ระบบ</a>
    <a class="btn btn--light" href="register.html?redirect=${me}">${icon('user-plus')} สมัครสมาชิก</a><a class="btn btn--light" href="${esc(back)}">กลับ</a></span>`;
}

let flip = null;
let pdf = null;
let zoom = 1;
let pageRatio = 1.414;
const images = [];
const stage = $('#fb-stage');
function fit() {
  const sw = stage.clientWidth - 48;
  const sh = stage.clientHeight - 48;
  const single = wrap.classList.contains('is-single') || sw < 720;
  const pageW = Math.max(200, Math.floor(Math.min(single ? sw : sw / 2, sh / pageRatio)));
  wrap.style.width = `${single ? pageW : pageW * 2}px`;
}

async function renderPage(n) {
  const page = await pdf.getPage(n);
  const vp = page.getViewport({ scale: Math.min(2, 1100 / page.getViewport({ scale: 1 }).height) });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(vp.width);
  canvas.height = Math.floor(vp.height);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
  return new Promise((res) => canvas.toBlob((b) => res(URL.createObjectURL(b)), 'image/jpeg', 0.86));
}

function updateCount() {
  if (!flip) return;
  const i = flip.getCurrentPageIndex();
  const total = flip.getPageCount();
  const pair = flip.getOrientation() === 'landscape' && i > 0 && i < total - 1 ? `${i + 1}-${i + 2}` : `${i + 1}`;
  $('[data-fb-page]').textContent = pair;
  $$('button[data-go]', panel).forEach((b) => b.setAttribute('aria-current', String(Number(b.dataset.go) === i)));
}

async function open() {
  if (!okFile) throw new Error('bad file');
  pdf = await getDocument({ url: file }).promise;
  const n = pdf.numPages;
  $('[data-fb-total]').textContent = n;
  // shape of the book: the middle value of a few pages (a cover sheet can be wider than the other pages)
  const sample = [...new Set([1, 2, 3, Math.ceil(n / 2), n - 1])].filter((p) => p >= 1 && p <= n);
  const ratios = await Promise.all(sample.map(async (p) => { const v = (await pdf.getPage(p)).getViewport({ scale: 1 }); return v.height / v.width; }));
  const ratio = ratios.sort((a, b) => a - b)[Math.floor(ratios.length / 2)];

  // pages as HTML so they can be filled in as they finish rendering
  bookEl.innerHTML = Array.from({ length: n }, (_, i) => `<div class="fb-page" data-density="${i === 0 || i === n - 1 ? 'hard' : 'soft'}"><img alt="หน้า ${i + 1}" data-pg="${i + 1}"></div>`).join('');
  for (let i = 1; i <= Math.min(n, 4); i++) {
    status.textContent = `กำลังเตรียมหน้า ${i} จาก ${n}…`;
    images[i] = await renderPage(i);
    bookEl.querySelector(`[data-pg="${i}"]`).src = images[i];
  }
  $('[data-fb-loading]').hidden = true;
  wrap.hidden = false;
  // Size the book to the stage: two pages side by side when there is room, one page otherwise
  pageRatio = ratio;
  fit();
  window.addEventListener('resize', fit);
  const baseW = 520;
  flip = new window.St.PageFlip(bookEl, {
    width: baseW, height: Math.round(baseW * ratio), size: 'stretch', minWidth: 200, maxWidth: 2400, minHeight: Math.round(200 * ratio), maxHeight: Math.round(2400 * ratio),
    showCover: true, usePortrait: true, mobileScrollSupport: false, maxShadowOpacity: 0.5, flippingTime: 800,
  });
  flip.loadFromHTML($$('.fb-page', bookEl));
  flip.on('flip', updateCount);
  flip.on('changeOrientation', updateCount);
  updateCount();

  // thumbnails panel
  panel.innerHTML = `<label class="sr-only" for="fb-q">ค้นหาข้อความในเล่ม</label>
    <input class="input" id="fb-q" type="search" placeholder="ค้นหาในเล่ม…" data-fb-q style="min-height:40px">
    <div data-fb-results style="color:#f3e6d6;font-size:.88rem"></div>
    ${Array.from({ length: n }, (_, i) => `<button type="button" data-go="${i}"><img alt="" data-th="${i + 1}"><span>หน้า ${i + 1}</span></button>`).join('')}`;

  // render the rest in the background, always the page nearest to the open one first (books can have over 300 pages)
  const todo = new Set(Array.from({ length: n }, (_, i) => i + 1));
  while (todo.size) {
    const at = flip.getCurrentPageIndex() + 1;
    const i = [...todo].reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a));
    todo.delete(i);
    if (!images[i]) {
      images[i] = await renderPage(i);
      bookEl.querySelector(`[data-pg="${i}"]`)?.setAttribute('src', images[i]);
    }
    panel.querySelector(`[data-th="${i}"]`)?.setAttribute('src', images[i]);
  }
}

// toolbar
$('[data-fb-prev]').addEventListener('click', () => flip?.flipPrev());
$('[data-fb-next]').addEventListener('click', () => flip?.flipNext());
const setZoom = (z) => { zoom = Math.min(2.5, Math.max(1, z)); wrap.style.transform = `scale(${zoom})`; wrap.style.transformOrigin = zoom > 1 ? 'top center' : 'center'; };
$('[data-fb-zoomin]').addEventListener('click', () => setZoom(zoom + 0.25));
$('[data-fb-zoomout]').addEventListener('click', () => setZoom(zoom - 0.25));
const togglePanel = (btn, focusSearch) => {
  const open = panel.hidden || (focusSearch && document.activeElement !== $('[data-fb-q]'));
  panel.hidden = !open;
  $$('[data-fb-thumbs], [data-fb-search]').forEach((b) => b.setAttribute('aria-pressed', String(open && b === btn)));
  if (open && focusSearch) $('[data-fb-q]')?.focus();
};
$('[data-fb-thumbs]').addEventListener('click', (e) => togglePanel(e.currentTarget, false));
$('[data-fb-search]').addEventListener('click', (e) => togglePanel(e.currentTarget, true));
panel.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b && flip) flip.flip(Number(b.dataset.go)); });
panel.addEventListener('keydown', async (e) => {
  if (e.key !== 'Enter' || !e.target.matches('[data-fb-q]') || !pdf) return;
  const q = e.target.value.trim();
  const out = $('[data-fb-results]');
  if (!q) { out.textContent = ''; return; }
  out.textContent = 'กำลังค้นหา…';
  const found = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const txt = (await (await pdf.getPage(i)).getTextContent()).items.map((t) => t.str).join('').replace(/\s+/g, '');
    if (txt.includes(q.replace(/\s+/g, ''))) found.push(i);
  }
  out.innerHTML = found.length ? `พบในหน้า ${found.map((n) => `<button type="button" class="btn btn--sm btn--light" data-go="${n - 1}" style="min-height:30px;margin:2px">${n}</button>`).join('')}` : 'ไม่พบข้อความนี้ (ไฟล์บางเล่มเป็นภาพสแกน ค้นหาข้อความไม่ได้)';
});
$('[data-fb-full]').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => toast('เบราว์เซอร์นี้ไม่รองรับโหมดเต็มจอ', 'err'));
});
$('[data-fb-single]').addEventListener('click', (e) => {
  const single = !wrap.classList.contains('is-single');
  wrap.classList.toggle('is-single', single);
  e.currentTarget.setAttribute('aria-pressed', String(single));
  e.currentTarget.innerHTML = icon(single ? 'columns' : 'file');
  window.dispatchEvent(new Event('resize'));
  setTimeout(updateCount, 300);
});
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input')) return;
  if (e.key === 'ArrowRight') flip?.flipNext();
  if (e.key === 'ArrowLeft') flip?.flipPrev();
});

const start = async () => {
  await ready;
  if (isLocked(file)) { membersOnly(); return; }
  open().catch((err) => {
    if (err?.status === 401) { membersOnly(); return; } // e.g. the session ended meanwhile
    console.error(err);
    $('[data-fb-loading]').innerHTML = `${icon('alert', 'ic--lg')}<span>${okFile ? 'เปิดไฟล์ไม่สำเร็จ' : 'ไม่พบไฟล์ e-Book ที่ต้องการ'}</span><a class="btn btn--light" href="${esc(back)}">กลับ</a>`;
  });
};
if (window.St) start(); else window.addEventListener('load', start);
