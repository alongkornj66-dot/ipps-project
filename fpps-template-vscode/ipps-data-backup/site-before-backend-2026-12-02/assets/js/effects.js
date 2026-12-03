// Effects (ลูกเล่น) on every page. Each one can be switched off in config.js → effects; the styles are in main.css section 21.
// Motion follows the ui-ux-pro-max skill for public-service sites: only transform and opacity move, small things take
// 150–300 ms, nothing keeps moving on its own, and nothing moves at all when the device asks for reduced motion.
// Imported by shell.js.
import { CONFIG } from './config.js';
import { $, $$, esc, icon, data, uniq, itemUrl, thDate, catOf, shapeStyle, mediaHTML, highlight, debounce } from './core.js';

const FX = { pageTransition: true, quickSearch: true, spotlight: true, bookshelf3d: true, readingProgress: true, scrollMotion: true, headingLinks: true, ...(CONFIG.effects || {}) };
const root = document.documentElement;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// quickSearch → class fx-quick-search on <html>
Object.entries(FX).forEach(([name, on]) => { if (on) root.classList.add(`fx-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`); });

/* ── 1. Pages fade into each other (View Transitions, Chrome/Edge 126+; other browsers just open the page) ── */
if (!FX.pageTransition) {
  addEventListener('pageswap', (e) => e.viewTransition?.skipTransition());
  addEventListener('pagereveal', (e) => e.viewTransition?.skipTransition());
}

/* ── 2. Quick search: results while typing in the search box at the top; "/" jumps to the box ── */
function quickSearch() {
  const input = $('#tb-q');
  if (!input) return;
  const form = input.closest('form');
  const list = document.createElement('div');
  list.className = 'qs';
  list.id = 'qs-list';
  list.hidden = true;
  const status = Object.assign(document.createElement('p'), { className: 'sr-only' });
  status.setAttribute('aria-live', 'polite');
  form.append(list, status);
  Object.entries({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': 'qs-list', 'aria-keyshortcuts': '/' })
    .forEach(([k, v]) => input.setAttribute(k, v));
  input.title = 'กด / เพื่อค้นหาจากทุกหน้า';

  const norm = (s) => String(s || '').toLowerCase().normalize('NFC');
  let index = null, tax = null, active = -1;
  const load = async () => {
    if (index) return;
    const [items, t] = await Promise.all([data.items(), data.taxonomy()]);
    tax = t;
    index = uniq(items).map((it) => ({ it, title: norm(it.title), more: norm(`${it.excerpt || ''} ${it.author || ''}`) }));
  };
  const options = () => $$('[role=option]', list);
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
  const choose = (i) => {
    const all = options();
    active = all.length ? (i + all.length) % all.length : -1;
    all.forEach((o, k) => o.setAttribute('aria-selected', String(k === active)));
    if (active < 0) { input.removeAttribute('aria-activedescendant'); return; }
    input.setAttribute('aria-activedescendant', all[active].id);
    all[active].scrollIntoView({ block: 'nearest' });
  };

  const show = debounce(async () => {
    const q = input.value.trim();
    if (q.length < 2) { close(); status.textContent = ''; return; }
    await load();
    if (input.value.trim() !== q) return; // typed on while loading
    const words = norm(q).split(/\s+/).filter(Boolean);
    const found = [];
    for (const x of index) {
      const inTitle = words.every((w) => x.title.includes(w));
      if (inTitle || words.every((w) => x.title.includes(w) || x.more.includes(w))) found.push({ x, score: inTitle ? (x.title.startsWith(words[0]) ? 3 : 2) : 1 });
    }
    found.sort((a, b) => b.score - a.score); // the list is newest first already, and sort() keeps that order within a score
    const more = `search.html?q=${encodeURIComponent(q)}`;
    list.innerHTML = found.length
      ? `<div class="qs__list" role="listbox" aria-label="ผลการค้นหาแบบทันที">${found.slice(0, 6).map(({ x: { it } }, k) => `
          <a class="qs__item" id="qs-${k}" role="option" aria-selected="false" href="${itemUrl(it)}" style="${shapeStyle(it)}">
            <span class="qs__thumb">${mediaHTML(it, tax, { label: false })}</span>
            <span class="qs__text"><strong>${highlight(it.title, q)}</strong><small>${esc(catOf(tax, it.cat).th)}${it.date ? ` · ${thDate(it.date)}` : ''}</small></span>
          </a>`).join('')}</div>
        <a class="qs__all" href="${more}">${icon('search')} ดูผลทั้งหมด ${found.length.toLocaleString('th-TH')} รายการ</a>`
      : `<p class="qs__none">ไม่พบเรื่องที่ตรงกับ “${esc(q)}”</p><a class="qs__all" href="${more}">${icon('search')} ค้นหาแบบละเอียด</a>`;
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    active = -1;
    status.textContent = found.length ? `พบ ${found.length} รายการ กดลูกศรลงเพื่อเลือก` : 'ไม่พบเรื่องที่ตรงกัน';
  }, 120);

  input.addEventListener('input', show);
  input.addEventListener('focus', () => { if (input.value.trim().length >= 2) show(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); close(); return; }
    if (list.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); choose(active + (e.key === 'ArrowDown' ? 1 : -1)); }
    if (e.key === 'Enter' && active >= 0) { e.preventDefault(); location.href = options()[active].href; }
  });
  form.addEventListener('focusout', (e) => { if (!form.contains(e.relatedTarget)) close(); });
  list.addEventListener('mousedown', (e) => e.preventDefault()); // keep the box open while a result is clicked
  document.addEventListener('keydown', (e) => {
    const typing = e.target.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
    if (e.key !== '/' || typing || e.ctrlKey || e.metaKey || e.altKey || !input.offsetParent) return;
    e.preventDefault();
    input.focus();
    input.select();
  });
}
if (FX.quickSearch) quickSearch();

/* ── 3. Soft light that follows the mouse on cards ── */
const SPOT = '.card, .tl-card, .link-card, .dbrow, .post-nav a';
if (FX.spotlight) {
  let frame = 0, last = null;
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    last = e;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const el = last.target.closest?.(SPOT);
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${Math.round(last.clientX - r.left)}px`);
      el.style.setProperty('--my', `${Math.round(last.clientY - r.top)}px`);
    });
  }, { passive: true });
}

/* ── 5. How far the article has been read, and a ring around the "back to top" button ── */
if (FX.readingProgress) {
  const bar = Object.assign(document.createElement('div'), { className: 'read-progress', innerHTML: '<span></span>' });
  bar.setAttribute('aria-hidden', 'true');
  bar.hidden = true;
  document.body.append(bar);
  const toTop = $('[data-to-top]');
  toTop?.insertAdjacentHTML('afterbegin', '<svg class="to-top__ring" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="22" pathLength="100"></circle></svg>');
  let frame = 0;
  const update = () => {
    frame = 0;
    const doc = document.documentElement;
    const page = Math.min(1, Math.max(0, scrollY / Math.max(1, doc.scrollHeight - innerHeight)));
    toTop?.style.setProperty('--done', page.toFixed(4));
    const sheet = $('.sheet .prose') ? $('.sheet') : null; // reading pages only
    bar.hidden = !sheet;
    if (!sheet) return;
    const r = sheet.getBoundingClientRect();
    const read = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / Math.max(1, r.height)));
    bar.firstChild.style.transform = `scaleX(${read.toFixed(4)})`;
  };
  const later = () => { if (!frame) frame = requestAnimationFrame(update); };
  addEventListener('scroll', later, { passive: true });
  addEventListener('resize', later);
  document.addEventListener('prose:ready', later);
  later();
}

/* ── 7. A button beside each heading of an article copies a link to that heading ── */
if (FX.headingLinks) {
  document.addEventListener('prose:ready', (e) => {
    if (!location.pathname.endsWith('content.html')) return;
    e.target.querySelectorAll('h2[id]').forEach((h) => {
      if (h.querySelector('.h-link')) return;
      const url = `${location.origin}${location.pathname}${location.search}#${h.id}`;
      h.insertAdjacentHTML('beforeend', ` <button class="h-link" type="button" data-copy-link data-url="${esc(url)}" data-added aria-label="คัดลอกลิงก์ของหัวข้อนี้">${icon('link')}</button>`);
    });
  });
}

// 4 (bookshelf) and 6 (header pattern and heading lines while scrolling) are CSS only: main.css section 21
export const effects = FX;
export const reducedMotion = calm;
