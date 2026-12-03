// List pages (newsletter, articles, publications, activities, radio, English).
// Settings come from <body data-section data-layout data-cats>. REQ-SRCH-01: filter by category & year, search, paging.
import '../shell.js';
import { CONFIG } from '../config.js';
import { $, $$, esc, icon, data, params, catOf, beYear, debounce, fail, setMeta } from '../core.js';
import { renderPager, reveal } from '../ui.js';
import { card, journalRow, book, shelf, emptyState } from '../render.js';
import { oldHeadImg } from '../ifront.js';

const body = document.body;
const section = body.dataset.section;
const layout = body.dataset.layout || 'cards';
const cats = (body.dataset.cats || '').split(',').filter(Boolean);
const pageTitle = body.dataset.title || '';
// fpps.or.th's own wording only (its category pages had no other intro)
const LEADS = {}; // intro text per category (none: the site has no content yet)

const el = {
  results: $('[data-results]'), pager: $('[data-pager]'), count: $('[data-count]'), tabs: $('[data-tabs]'),
  year: $('[data-year]'), q: $('[data-q]'), title: $('[data-hero-title]'), lead: $('[data-hero-lead]'), crumb: $('[data-crumb-current]'),
};
const p = params();
const state = { cat: p.get('cat') || 'all', year: p.get('year') || '', q: p.get('q') || '', page: Math.max(1, Number(p.get('page')) || 1) };
if (state.cat !== 'all' && !cats.includes(state.cat)) state.cat = 'all';

try {
  const [items, tax] = await Promise.all([data.items(), data.taxonomy()]);
  const pool = items.filter((it) => it.section === section && (!cats.length || cats.includes(it.cat)));
  const per = layout === 'shelf' ? 12 : CONFIG.pageSize;

  // Category tabs (filter buttons)
  const tabList = cats.length > 1 ? ['all', ...cats] : [];
  if (el.tabs) {
    el.tabs.innerHTML = tabList.map((c) => {
      const n = c === 'all' ? pool.length : pool.filter((it) => it.cat === c).length;
      return `<button class="tab" type="button" data-cat="${c}" aria-pressed="false">${esc(c === 'all' ? 'ทั้งหมด' : catOf(tax, c).th)} <span class="tab__count">${n.toLocaleString('th-TH')}</span></button>`;
    }).join('') + (body.dataset.extraTab ? body.dataset.extraTab.split('|').map((x) => { const [href, label] = x.split('>'); return `<a class="tab" href="${esc(href)}">${esc(label)} ${icon('arrow-right')}</a>`; }).join('') : '');
    el.tabs.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      Object.assign(state, { cat: b.dataset.cat, page: 1, year: '' });
      render(true);
    });
  }
  el.year?.addEventListener('change', () => { Object.assign(state, { year: el.year.value, page: 1 }); render(true); });
  if (el.q) {
    el.q.value = state.q;
    el.q.addEventListener('input', debounce(() => { Object.assign(state, { q: el.q.value.trim(), page: 1 }); render(); }, 250));
  }

  function filtered() {
    const q = state.q.toLowerCase();
    return pool.filter((it) => (state.cat === 'all' || it.cat === state.cat)
      && (!state.year || String(beYear(it.date)) === state.year)
      && (!q || `${it.title} ${it.excerpt} ${it.author}`.toLowerCase().includes(q)));
  }

  function render(scroll = false) {
    // header & tabs
    const c = state.cat === 'all' ? null : catOf(tax, state.cat);
    const name = c ? c.th : pageTitle;
    if (el.title) el.title.textContent = name;
    // the old site's heading picture of this category (or of the whole section)
    const headBox = $('[data-list-head]');
    if (headBox) { headBox.innerHTML = oldHeadImg(c ? state.cat : section); headBox.hidden = !headBox.innerHTML; }
    if (el.crumb) el.crumb.textContent = c ? c.th : 'ทั้งหมด';
    if (el.lead && (LEADS[state.cat] || (cats.length === 1 && LEADS[cats[0]]))) el.lead.textContent = LEADS[state.cat] || LEADS[cats[0]];
    setMeta({ title: name, description: el.lead?.textContent });
    $$('[data-cat]', el.tabs || document.createElement('div')).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === state.cat)));

    // years available in this category
    if (el.year) {
      const ys = [...new Set(pool.filter((it) => state.cat === 'all' || it.cat === state.cat).map((it) => beYear(it.date)).filter(Boolean))].sort((a, b) => b - a);
      el.year.innerHTML = `<option value="">ทุกปี (พ.ศ.)</option>${ys.map((y) => `<option value="${y}" ${String(y) === state.year ? 'selected' : ''}>พ.ศ. ${y}</option>`).join('')}`;
    }

    const list = filtered();
    const pages = Math.max(1, Math.ceil(list.length / per));
    state.page = Math.min(state.page, pages);
    const slice = list.slice((state.page - 1) * per, state.page * per);
    if (el.count) el.count.textContent = `พบ ${list.length.toLocaleString('th-TH')} รายการ${pages > 1 ? ` · หน้า ${state.page} จาก ${pages}` : ''}`;

    if (!slice.length) el.results.innerHTML = emptyState(state.q ? `ไม่พบรายการที่ตรงกับ "${state.q}"` : 'ยังไม่มีรายการในหมวดนี้');
    else if (layout === 'journal') el.results.innerHTML = `<div class="jlist">${slice.map((it) => journalRow(it, tax, { q: state.q })).join('')}</div>`;
    else if (layout === 'shelf') el.results.innerHTML = shelf(slice.map((it) => book(it)), 4);
    else el.results.innerHTML = `<div class="grid grid--3">${slice.map((it) => card(it, tax, { q: state.q, showCat: state.cat === 'all' && cats.length > 1 })).join('')}</div>`;

    renderPager(el.pager, { page: state.page, pages, onPage: (n) => { state.page = n; render(true); } });

    // keep the address bar in sync so the view can be shared / bookmarked
    const qs = new URLSearchParams();
    if (state.cat !== 'all') qs.set('cat', state.cat);
    if (state.year) qs.set('year', state.year);
    if (state.q) qs.set('q', state.q);
    if (state.page > 1) qs.set('page', state.page);
    history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs : ''));
    reveal(el.results);
    if (scroll) el.count?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  if (section === 'english') el.results.setAttribute('lang', 'en');
  render();

  // English page: "About IPPS" text from the old English page
  const aboutEn = $('[data-about-en]');
  if (aboutEn) data.page('about-en').then((pg) => { if (pg.html) aboutEn.innerHTML = pg.html; else aboutEn.closest('section')?.remove(); }).catch((e) => fail(aboutEn, e));
} catch (err) {
  fail(el.results, err);
}
