// List pages (newsletter, articles, publications, activities, radio, English).
// Settings come from <body data-section data-layout data-cats>. REQ-SRCH-01: filter by category & year, search, paging.
// On a page with several categories, "ทั้งหมด" opens as an overview: one block per category with its newest items.
// Choosing a year or typing a search there lists the matches of all categories together (each article once).
import '../shell.js';
import { CONFIG } from '../config.js';
import { $, $$, esc, icon, data, params, catOf, yearOf, debounce, fail, setMeta, uniq, CAT_ICON, TH_MONTHS_SHORT } from '../core.js';
import { renderPager, reveal } from '../ui.js';
import { fitRows } from '../fit.js';
import { card, journalRow, book, shelf, dateRow, emptyState } from '../render.js';
import { fillProse } from '../prose.js';

const body = document.body;
const section = body.dataset.section;
const layout = body.dataset.layout || 'cards';
const pageTitle = body.dataset.title || '';
const TOP = { journal: 4, shelf: 4, cards: 3 }[layout] || 3; // items per category in the overview
const L = section === 'english'
  ? { all: 'All', more: (name, n) => `View all ${name} (${n})`, empty: 'No items in this category yet' }
  : { all: 'ทั้งหมด', more: (name, n) => `ดู${name}ทั้งหมด ${n} เรื่อง`, empty: 'ยังไม่มีรายการในหมวดนี้' };
const num = (n) => n.toLocaleString('th-TH');

const el = {
  results: $('[data-results]'), pager: $('[data-pager]'), count: $('[data-count]'), tabs: $('[data-tabs]'),
  year: $('[data-year]'), q: $('[data-q]'), title: $('[data-hero-title]'), crumb: $('[data-crumb-current]'), lead: $('[data-hero-lead]'),
};
const crumbAll = el.crumb?.textContent || L.all; // heading and breadcrumb of the page itself (no category chosen)
const titleAll = el.title?.textContent || pageTitle;
const p = params();
const state = { cat: p.get('cat') || 'all', year: p.get('year') || '', q: p.get('q') || '', page: Math.max(1, Number(p.get('page')) || 1) };

try {
  const [items, tax, issues] = await Promise.all([data.items(), data.taxonomy(), section === 'newsletter' ? data.issues() : []]);
  const cats = (body.dataset.cats || '').split(',').filter((c) => tax.cats[c]);
  if (!cats.includes(state.cat)) state.cat = 'all';
  const pool = items.filter((it) => it.section === section && cats.includes(it.cat));
  const inCat = (slug) => uniq(slug === 'all' ? pool : pool.filter((it) => it.cat === slug));
  const per = layout === 'shelf' ? 12 : CONFIG.pageSize;

  // Category tabs (filter buttons)
  if (el.tabs) {
    el.tabs.innerHTML = (cats.length > 1 ? ['all', ...cats] : [])
      .map((c) => `<button class="tab" type="button" data-cat="${c}" aria-pressed="false">${esc(c === 'all' ? L.all : catOf(tax, c).th)} <span class="tab__count">${num(inCat(c).length)}</span></button>`).join('')
      + (body.dataset.extraTab ? body.dataset.extraTab.split('|').map((x) => { const [href, label] = x.split('>'); return `<a class="tab" href="${esc(href)}">${esc(label)} ${icon('arrow-right')}</a>`; }).join('') : '');
  }
  const openCat = (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    e.preventDefault();
    Object.assign(state, { cat: b.dataset.cat, page: 1, year: '' });
    render(true);
  };
  el.tabs?.addEventListener('click', openCat);
  el.results.addEventListener('click', openCat); // "view all" links of the overview
  el.year?.addEventListener('change', () => { Object.assign(state, { year: el.year.value, page: 1 }); render(true); });
  if (el.q) {
    el.q.value = state.q;
    el.q.addEventListener('input', debounce(() => { Object.assign(state, { q: el.q.value.trim(), page: 1 }); render(); }, 250));
  }

  // Items in the layout of this page
  const draw = (list, showCat = false) => {
    if (layout === 'journal') return `<div class="jlist">${list.map((it) => journalRow(it, tax, { q: state.q })).join('')}</div>`;
    if (layout === 'shelf') return shelf(list.map((it) => book(it)), 4);
    return `<div class="fit-grid" data-fit>${list.map((it) => card(it, tax, { q: state.q, showCat })).join('')}</div>`;
  };
  const block = ({ id, iconName, name, en, html, more }) => `<section class="cat-block" aria-labelledby="cat-${id}">
      <div class="sec-head sec-head--split"><h2 class="sec-title cat-block__title" id="cat-${id}">${icon(iconName)} ${esc(name)}</h2>${en && en !== name ? `<span class="sec-en" lang="en">${esc(en)}</span>` : ''}</div>
      ${html}<div class="sec-more">${more}</div></section>`;
  // an article that is in two categories is shown in the first block only
  const overview = () => {
    const shown = new Set();
    return cats.map((slug) => {
      const c = catOf(tax, slug);
      const list = inCat(slug);
      const top = list.filter((it) => !it.g || !shown.has(it.g)).slice(0, TOP);
      top.forEach((it) => it.g && shown.add(it.g));
      return list.length ? block({
        id: slug, iconName: CAT_ICON[slug] || 'file-text', name: c.th, en: c.en, html: draw(top.length ? top : list.slice(0, TOP)),
        more: `<a class="btn btn--outline" href="${esc(c.url)}" data-cat="${slug}">${esc(L.more(c.th, num(list.length)))} ${icon('arrow-right')}</a>`,
      }) : '';
    }).join('');
  };
  const backIssues = () => (issues.length ? block({
    id: 'issues', iconName: 'archive', name: 'ฉบับย้อนหลัง', en: 'Back Issues',
    html: `<div class="issue-grid">${issues.slice(0, 8).map((is) => dateRow({ href: `issue.html?id=${is.id}`, top: TH_MONTHS_SHORT[is.month - 1], bottom: `พ.ศ. ${is.year}`, title: is.title, desc: is.pdf ? 'มีฉบับ e-Book' : '' })).join('')}</div>`,
    more: `<a class="btn btn--outline" href="newsletter-archive.html">ดูฉบับย้อนหลังทั้งหมด ${num(issues.length)} ฉบับ ${icon('arrow-right')}</a>`,
  }) : '');

  function render(scroll = false) {
    // header & tabs
    const c = state.cat === 'all' ? null : catOf(tax, state.cat);
    const name = c ? c.th : pageTitle;
    if (el.title) el.title.textContent = c ? c.th : titleAll;
    if (el.crumb) el.crumb.textContent = c ? c.th : crumbAll;
    setMeta({ title: name, description: el.lead?.textContent });
    $$('[data-cat]', el.tabs || document.createElement('div')).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === state.cat)));

    // years available in this category
    if (el.year) {
      const ys = [...new Set(inCat(state.cat).map(yearOf).filter(Boolean))].sort((a, b) => b - a);
      el.year.innerHTML = `<option value="">ทุกปี (พ.ศ.)</option>${ys.map((y) => `<option value="${y}" ${String(y) === state.year ? 'selected' : ''}>พ.ศ. ${y}</option>`).join('')}`;
    }

    const grouped = state.cat === 'all' && cats.length > 1 && !state.year && !state.q;
    if (grouped) {
      state.page = 1;
      const total = inCat('all').length;
      const sum = cats.reduce((n, slug) => n + inCat(slug).length, 0);
      if (el.count) el.count.textContent = `ทั้งหมด ${num(total)} เรื่อง แยกเป็น ${num(cats.length)} หมวด${sum > total ? ' (เรื่องที่อยู่สองหมวดนับครั้งเดียว)' : ''}`;
      el.results.innerHTML = overview() + backIssues() || emptyState(L.empty);
      renderPager(el.pager, { page: 1, pages: 1 });
    } else {
      const q = state.q.toLowerCase();
      const list = inCat(state.cat).filter((it) => (!state.year || String(yearOf(it)) === state.year)
        && (!q || `${it.title} ${it.excerpt} ${it.author}`.toLowerCase().includes(q)));
      const pages = Math.max(1, Math.ceil(list.length / per));
      state.page = Math.min(state.page, pages);
      const slice = list.slice((state.page - 1) * per, state.page * per);
      if (el.count) el.count.textContent = `พบ ${num(list.length)} รายการ${pages > 1 ? ` · หน้า ${state.page} จาก ${pages}` : ''}`;
      el.results.innerHTML = slice.length ? draw(slice, state.cat === 'all' && cats.length > 1) : emptyState(state.q ? `ไม่พบรายการที่ตรงกับ "${state.q}"` : L.empty);
      renderPager(el.pager, { page: state.page, pages, onPage: (n) => { state.page = n; render(true); } });
    }

    // keep the address bar in sync so the view can be shared / bookmarked
    const qs = new URLSearchParams();
    if (state.cat !== 'all') qs.set('cat', state.cat);
    if (state.year) qs.set('year', state.year);
    if (state.q) qs.set('q', state.q);
    if (state.page > 1) qs.set('page', state.page);
    history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs : ''));
    fitRows(el.results);
    reveal(el.results);
    if (scroll) (el.tabs || el.count)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  if (section === 'english') { el.results.setAttribute('lang', 'en'); el.tabs?.setAttribute('lang', 'en'); }
  render();

  // English page: "About IPPS" text from the old English page
  const aboutEn = $('[data-about-en]');
  if (aboutEn) data.page('about-en').then((pg) => { if (pg.html) fillProse(aboutEn, pg.html, { english: true, toc: false }); else aboutEn.closest('section')?.remove(); }).catch((e) => fail(aboutEn, e));
} catch (err) {
  fail(el.results, err);
}
