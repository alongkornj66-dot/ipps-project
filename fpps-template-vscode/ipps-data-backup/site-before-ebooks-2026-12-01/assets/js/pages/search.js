// search.html — REQ-SRCH-01: search by title / keyword / author, filter by section, category and year
import '../shell.js';
import { CONFIG } from '../config.js';
import { $, esc, data, params, beYear, fail, setMeta, uniq } from '../core.js';
import { renderPager, reveal } from '../ui.js';
import { journalRow, emptyState } from '../render.js';

const form = $('[data-search-form]');
const sel = { sec: $('[data-s-sec]'), cat: $('[data-s-cat]'), year: $('[data-s-year]') };
const out = $('[data-results]');
const p = params();
const state = { q: p.get('q') || '', sec: p.get('sec') || '', cat: p.get('cat') || '', year: p.get('year') || '', page: Math.max(1, Number(p.get('page')) || 1) };

try {
  const [items, tax] = await Promise.all([data.items(), data.taxonomy()]);
  // Thai has no spaces between words, so plain "contains" matching finds words inside sentences
  const norm = (s) => String(s || '').toLowerCase().normalize('NFC');
  const index = items.map((it) => ({ it, title: norm(it.title), body: norm(`${it.excerpt} ${it.author}`) }));

  sel.sec.innerHTML = `<option value="">ทุกส่วนของเว็บไซต์</option>${Object.entries(tax.sections).map(([k, s]) => `<option value="${k}">${esc(s.th)}</option>`).join('')}`;
  const fillCats = () => {
    const cats = Object.values(tax.cats).filter((c) => c.count && (!state.sec || c.section === state.sec));
    if (state.cat && !cats.some((c) => c.slug === state.cat)) state.cat = '';
    // categories grouped by part of the site (จดหมายข่าว, บทความ, สิ่งพิมพ์, …)
    sel.cat.innerHTML = `<option value="">ทุกหมวดหมู่</option>${Object.entries(tax.sections).map(([k, s]) => {
      const list = cats.filter((c) => c.section === k);
      return list.length ? `<optgroup label="${esc(s.th)}">${list.map((c) => `<option value="${c.slug}">${esc(c.th)} (${c.count.toLocaleString('th-TH')})</option>`).join('')}</optgroup>` : '';
    }).join('')}`;
    sel.cat.value = state.cat;
  };
  const years = [...new Set(items.map((it) => beYear(it.date)).filter(Boolean))].sort((a, b) => b - a);
  sel.year.innerHTML = `<option value="">ทุกปี (พ.ศ.)</option>${years.map((y) => `<option value="${y}">พ.ศ. ${y}</option>`).join('')}`;

  function run(scroll = false) {
    form.elements.q.value = state.q;
    sel.sec.value = state.sec;
    fillCats();
    sel.year.value = state.year;
    const words = norm(state.q).split(/\s+/).filter(Boolean);
    let list = index.filter(({ it, title, body }) => (!state.sec || it.section === state.sec) && (!state.cat || it.cat === state.cat)
      && (!state.year || String(beYear(it.date)) === state.year) && words.every((w) => title.includes(w) || body.includes(w)));
    const once = new Set(uniq(list.map((x) => x.it))); // an article that is in two categories appears once
    list = list.filter((x) => once.has(x.it));
    if (words.length) {
      list = list.map((x) => ({ ...x, score: words.reduce((s, w) => s + (x.title.includes(w) ? 3 : 0) + (x.body.includes(w) ? 1 : 0), 0) }))
        .sort((a, b) => b.score - a.score || (b.it.date || '').localeCompare(a.it.date || ''));
    }
    const per = CONFIG.pageSize;
    const pages = Math.max(1, Math.ceil(list.length / per));
    state.page = Math.min(state.page, pages);
    const slice = list.slice((state.page - 1) * per, state.page * per).map((x) => x.it);
    $('[data-count]').innerHTML = state.q
      ? `พบ <strong>${list.length.toLocaleString('th-TH')}</strong> รายการ สำหรับ “${esc(state.q)}”`
      : `ทั้งหมด ${list.length.toLocaleString('th-TH')} รายการ — พิมพ์คำค้นหาเพื่อกรองผลลัพธ์`;
    out.innerHTML = slice.length ? `<div class="jlist">${slice.map((it) => journalRow(it, tax, { q: state.q })).join('')}</div>`
      : emptyState(`ไม่พบผลลัพธ์${state.q ? ` สำหรับ “${state.q}”` : ''} ลองใช้คำที่สั้นลง หรือเลือก "ทุกหมวดหมู่"`);
    renderPager($('[data-pager]'), { page: state.page, pages, onPage: (n) => { state.page = n; run(true); } });
    const qs = new URLSearchParams(Object.entries(state).filter(([k, v]) => v && !(k === 'page' && v === 1)));
    history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs : ''));
    setMeta({ title: state.q ? `ค้นหา: ${state.q}` : 'ค้นหา' });
    reveal(out);
    if (scroll) $('[data-count]').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); Object.assign(state, { q: form.elements.q.value.trim(), page: 1 }); run(true); });
  sel.sec.addEventListener('change', () => { Object.assign(state, { sec: sel.sec.value, cat: '', page: 1 }); run(); });
  sel.cat.addEventListener('change', () => { Object.assign(state, { cat: sel.cat.value, page: 1 }); run(); });
  sel.year.addEventListener('change', () => { Object.assign(state, { year: sel.year.value, page: 1 }); run(); });
  $('[data-s-clear]').addEventListener('click', () => { Object.assign(state, { sec: '', cat: '', year: '', page: 1 }); run(); });
  run();
  if (!state.q) form.elements.q.focus({ preventScroll: true });
} catch (err) {
  fail(out, err);
}
