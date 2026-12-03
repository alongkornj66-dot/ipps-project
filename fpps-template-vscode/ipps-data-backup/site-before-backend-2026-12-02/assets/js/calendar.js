// Month calendar (reference: ปฏิทินกิจกรรม). Days with content are highlighted; click one to list it.
import { esc, icon, TH_MONTHS, itemUrl } from './core.js';

const DOW = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

export function calendar(el, { items, start }) {
  const byDate = new Map();
  for (const it of items) {
    if (!it.date) continue;
    if (!byDate.has(it.date)) byDate.set(it.date, []);
    byDate.get(it.date).push(it);
  }
  const s = new Date((start || new Date().toISOString().slice(0, 10)) + 'T00:00:00');
  let y = s.getFullYear();
  let m = s.getMonth();
  let selected = null;
  const todayIso = new Date().toISOString().slice(0, 10);
  const iso = (d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  function render() {
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    let cells = '';
    let day = 1 - first;
    for (let r = 0; r < 6 && day <= days; r++) {
      cells += '<tr>';
      for (let c = 0; c < 7; c++, day++) {
        if (day < 1 || day > days) { cells += '<td></td>'; continue; }
        const d = iso(day);
        const list = byDate.get(d) || [];
        const cls = `cal__day${list.length ? ' has-items' : ''}${d === todayIso ? ' is-today' : ''}${d === selected ? ' is-selected' : ''}`;
        cells += list.length
          ? `<td><button class="${cls}" type="button" data-d="${d}" aria-label="วันที่ ${day} มีเนื้อหา ${list.length} เรื่อง"><span>${day}</span></button></td>`
          : `<td><span class="${cls}"><span>${day}</span></span></td>`;
      }
      cells += '</tr>';
    }
    const sel = selected && byDate.get(selected);
    el.innerHTML = `<div class="cal">
      <div class="cal__head">
        <button class="btn-icon" type="button" data-nav="-1" aria-label="เดือนก่อนหน้า">${icon('chevron-left')}</button>
        <span class="cal__title" aria-live="polite">${TH_MONTHS[m]} ${y + 543}</span>
        <button class="btn-icon" type="button" data-nav="1" aria-label="เดือนถัดไป">${icon('chevron-right')}</button>
      </div>
      <table class="cal__grid"><thead><tr>${DOW.map((d) => `<th scope="col">${d}</th>`).join('')}</tr></thead><tbody>${cells}</tbody></table>
      ${sel ? `<div class="cal__list">${sel.slice(0, 6).map((it) => `<a href="${itemUrl(it)}">${icon('file-text')}<span>${esc(it.title)}</span></a>`).join('')}</div>` : ''}
    </div>`;
  }
  el.addEventListener('click', (e) => {
    const nav = e.target.closest('button[data-nav]'); // "button": <body> also has a data-nav (the menu to highlight)
    if (nav) {
      m += Number(nav.dataset.nav);
      if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; }
      selected = null;
      render();
      el.querySelector(`[data-nav="${nav.dataset.nav}"]`)?.focus();
      return;
    }
    const b = e.target.closest('[data-d]');
    if (b) { selected = b.dataset.d === selected ? null : b.dataset.d; render(); el.querySelector(`[data-d="${b.dataset.d}"]`)?.focus(); }
  });
  render();
}
