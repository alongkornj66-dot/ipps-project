// All content: search, filter by section / category / status, open one to edit (REQ-CMS-01).
// The filters live in the address (?q=&section=&cat=&status=&sort=&page=), so "back" returns to the same list.
import { boot, api, esc, icon, num, thDate, ago, can, statusChip, pager, params, $ } from '../admin.js';

boot({ title: 'เนื้อหาทั้งหมด', perm: 'content.read' }, async ({ me, main }) => {
  const tax = (await api('categories')).data;
  const secTh = Object.fromEntries(tax.sections.map((s) => [s.slug, s.th]));
  const p = params();
  const state = { q: p.get('q') || '', section: p.get('section') || '', cat: p.get('cat') || '', status: p.get('status') || '', sort: p.get('sort') || '', page: Number(p.get('page')) || 1 };

  const catOptions = () => tax.sections.filter((s) => !state.section || s.slug === state.section).map((s) => `<optgroup label="${esc(s.th)}">${
    tax.cats.filter((c) => c.section === s.slug).map((c) => `<option value="${esc(c.slug)}"${c.slug === state.cat ? ' selected' : ''}>${esc(c.th)} (${num(c.published + c.drafts)})</option>`).join('')}</optgroup>`).join('');

  main.innerHTML = `
    <div class="a-toolbar">
      <div class="a-field a-field--grow"><label for="q">ค้นหา</label>
        <input class="a-input" id="q" type="search" placeholder="ชื่อเรื่อง ผู้เขียน หรือคำในเรื่องย่อ" value="${esc(state.q)}"></div>
      <div class="a-field"><label for="section">ส่วนของเว็บ</label>
        <select class="a-select" id="section"><option value="">ทุกส่วน</option>${tax.sections.map((s) => `<option value="${esc(s.slug)}"${s.slug === state.section ? ' selected' : ''}>${esc(s.th)}</option>`).join('')}</select></div>
      <div class="a-field"><label for="cat">หมวด</label>
        <select class="a-select" id="cat"><option value="">ทุกหมวด</option>${catOptions()}</select></div>
      <div class="a-field"><label for="sort">เรียงตาม</label>
        <select class="a-select" id="sort"><option value="">ลำดับบนเว็บไซต์</option><option value="-updated_at"${state.sort ? ' selected' : ''}>แก้ไขล่าสุดก่อน</option></select></div>
      ${can(me, 'content.write') ? `<a class="a-btn" id="add" href="admin/item.html">${icon('edit')} เพิ่มเนื้อหาใหม่</a>` : ''}
    </div>
    <div class="a-tabs" role="group" aria-label="สถานะ">
      <button type="button" data-status="">ทั้งหมด</button><button type="button" data-status="published">เผยแพร่แล้ว</button><button type="button" data-status="draft">ฉบับร่าง</button>
    </div>
    <p class="sr-only" id="result-note" aria-live="polite"></p>
    <div class="a-table-wrap"><table class="a-table">
      <caption class="sr-only">รายการเนื้อหา</caption>
      <thead><tr><th scope="col">รูป</th><th scope="col">ชื่อเรื่อง</th><th scope="col">หมวด</th><th scope="col">วันที่</th><th scope="col">สถานะ</th><th scope="col" class="num">ไฟล์</th><th scope="col">แก้ไขล่าสุด</th><th scope="col"><span class="sr-only">การทำงาน</span></th></tr></thead>
      <tbody id="rows"></tbody>
    </table></div>
    <div id="pager"></div>`;

  const rows = $('#rows');
  const tabs = [...main.querySelectorAll('[data-status]')];
  const addLink = $('#add');

  function syncUrl() {
    const qs = new URLSearchParams(Object.entries(state).filter(([k, v]) => v && !(k === 'page' && v === 1)));
    history.replaceState(null, '', `${location.pathname}${qs.toString() ? `?${qs}` : ''}`);
    tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.status === state.status)));
    if (addLink) addLink.href = `admin/item.html${state.cat ? `?cat=${encodeURIComponent(state.cat)}` : ''}`;
  }

  let ticket = 0;
  async function load() {
    syncUrl();
    const mine = ++ticket;
    rows.innerHTML = `<tr><td colspan="8">${'<div class="a-skel" style="margin:10px 0"></div>'.repeat(5)}</td></tr>`;
    const r = await api('items', { query: { ...state, per_page: 25 } });
    if (mine !== ticket) return; // a newer search has started
    $('#result-note').textContent = `พบ ${num(r.meta.total)} รายการ`;
    rows.innerHTML = r.data.length ? r.data.map(row).join('') : `<tr><td colspan="8" class="a-empty">${icon('search')} ไม่พบเนื้อหาที่ตรงกับตัวกรอง</td></tr>`;
    $('#pager').replaceChildren(pager(r.meta, (page) => { state.page = page; load().catch(show); main.scrollIntoView(); }));
  }
  const show = (e) => { rows.innerHTML = `<tr><td colspan="8" class="a-empty" role="alert">${icon('alert')} ${esc(e.message)}</td></tr>`; };

  const row = (it) => `<tr>
    <td><div class="a-thumb">${it.thumb ? `<img src="${esc(it.thumb)}" alt="" loading="lazy"${it.ar ? ` width="${Math.round(it.ar * 100)}" height="100"` : ''}>` : `<span class="a-thumb__none">${icon('image')}</span>`}</div></td>
    <td><a class="a-title-link" href="admin/item.html?id=${encodeURIComponent(it.id)}">${esc(it.title || '(ไม่มีชื่อเรื่อง)')}</a>
      ${it.copies > 1 ? `<span class="a-help">อยู่ใน ${it.copies} หมวด</span>` : ''}</td>
    <td>${esc(it.cat_th)}<br><span class="a-help">${esc(secTh[it.section] || '')}</span></td>
    <td class="nowrap">${it.date ? thDate(it.date) : '<span class="a-help">ไม่มีวันที่</span>'}</td>
    <td>${statusChip(it.status)}</td>
    <td class="num">${it.files ? num(it.files) : '–'}</td>
    <td class="nowrap"><span class="a-help">${esc(ago(it.updated_at))}</span></td>
    <td class="nowrap"><a class="a-btn a-btn--outline a-btn--sm" href="admin/item.html?id=${encodeURIComponent(it.id)}" aria-label="แก้ไข ${esc(it.title)}">${icon('edit')} แก้ไข</a>
      <a class="a-btn a-btn--ghost a-btn--sm a-btn--icon" href="content.html?id=${encodeURIComponent(it.id)}${it.status === 'draft' ? '&preview=1' : ''}" target="_blank" rel="noopener" aria-label="ดูบนเว็บไซต์ (เปิดแท็บใหม่)" title="ดูบนเว็บไซต์">${icon('eye')}</a></td>
  </tr>`;

  let t;
  $('#q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); state.page = 1; load().catch(show); }, 300); });
  $('#section').addEventListener('change', (e) => {
    state.section = e.target.value; state.page = 1;
    if (state.cat && tax.cats.find((c) => c.slug === state.cat)?.section !== state.section && state.section) state.cat = '';
    $('#cat').innerHTML = `<option value="">ทุกหมวด</option>${catOptions()}`;
    load().catch(show);
  });
  $('#cat').addEventListener('change', (e) => { state.cat = e.target.value; state.page = 1; load().catch(show); });
  $('#sort').addEventListener('change', (e) => { state.sort = e.target.value; state.page = 1; load().catch(show); });
  tabs.forEach((b) => b.addEventListener('click', () => { state.status = b.dataset.status; state.page = 1; load().catch(show); }));
  await load().catch(show);
});
