// Report dashboard (REQ-RPT-01) and exports to Excel / CSV (REQ-RPT-02).
// Charts are drawn here as SVG (no chart library): one series each, in one colour (brand-600, checked with the
// dataviz palette validator: lightness band and 3:1 contrast on white), numbers in text colours, a tooltip on hover
// and with the arrow keys, and every chart can be read as a table. Two measures with different scales get two charts.
import { boot, api, esc, icon, num, toast, fail, busy, params, $, $$, can } from '../admin.js';

const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const dayLabel = (p, long = false) => { const [y, m, d] = p.split('-').map(Number); return d ? `${d} ${MONTHS[m - 1]}${long ? ` ${y + 543}` : ''}` : `${MONTHS[m - 1]} ${long ? y + 543 : String(y + 543).slice(2)}`; };
const PRESETS = [['7', '7 วัน'], ['30', '30 วัน'], ['90', '90 วัน'], ['365', '12 เดือน'], ['all', 'ทั้งหมด']];

// 0, step, 2·step … with a step of 1, 2 or 5 × 10ⁿ: at most 5 lines
function ticks(max) {
  if (max <= 0) return [0, 1, 2, 3, 4];
  const raw = max / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw));
  const out = [];
  for (let v = 0; v <= max + step - 1e-9 && out.length < 7; v += step) out.push(v);
  return out;
}

// one column per day (or month); values: [{ label, long, value }]
function columnChart(box, { values, unitWord, name }) {
  let active = -1;
  const draw = () => {
    const W = Math.max(280, box.clientWidth), H = 220, L = 38, R = 6, T = 10, B = 26;
    const pw = W - L - R, ph = H - T - B;
    const ts = ticks(Math.max(...values.map((v) => v.value)));
    const top = ts.at(-1);
    const y = (v) => T + ph - (v / top) * ph;
    const band = pw / values.length;
    const bw = band > 6 ? band - 2 : Math.max(1, band * 0.75); // 2px gap between columns
    const every = Math.ceil(values.length / Math.max(2, Math.floor(pw / 70)));
    const bars = values.map((v, i) => {
      if (!v.value) return '';
      const x = L + i * band + (band - bw) / 2, yy = y(v.value), h = T + ph - yy, r = Math.min(4, bw / 2, h);
      return `<path class="a-chart__bar${i === active ? ' is-on' : ''}" d="M${x},${T + ph}V${yy + r}Q${x},${yy} ${x + r},${yy}H${x + bw - r}Q${x + bw},${yy} ${x + bw},${yy + r}V${T + ph}Z"/>`;
    }).join('');
    box.querySelector('svg')?.remove();
    box.insertAdjacentHTML('afterbegin', `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      ${ts.map((t) => `<line class="a-chart__grid" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text class="a-chart__tick" x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${num(t)}</text>`).join('')}
      ${bars}
      <line class="a-chart__base" x1="${L}" x2="${W - R}" y1="${T + ph}" y2="${T + ph}"/>
      ${values.map((v, i) => (i % every === 0 ? `<text class="a-chart__tick" x="${L + i * band + band / 2}" y="${H - 6}" text-anchor="middle">${esc(v.label)}</text>` : '')).join('')}
      ${values.map((v, i) => `<rect class="a-chart__hit" data-i="${i}" x="${L + i * band}" y="${T}" width="${band}" height="${ph}"/>`).join('')}
    </svg>`);
    const tip = box.querySelector('.a-chart__tip');
    if (active >= 0) {
      const v = values[active];
      tip.hidden = false;
      tip.innerHTML = `<strong>${num(v.value)}</strong> ${unitWord}<br><span>${esc(v.long)}</span>`;
      const cx = L + active * band + band / 2;
      tip.style.left = `${Math.min(W - tip.offsetWidth - 4, Math.max(4, cx - tip.offsetWidth / 2))}px`;
      tip.style.top = `${Math.max(0, y(v.value) - tip.offsetHeight - 8)}px`;
    } else tip.hidden = true;
  };
  box.classList.add('a-chart');
  box.tabIndex = 0;
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', `${name} ใช้ลูกศรซ้ายขวาเพื่ออ่านทีละช่วง`);
  box.innerHTML = '<div class="a-chart__tip" hidden></div><p class="sr-only" aria-live="polite"></p>';
  const say = () => { const v = values[active]; box.querySelector('[aria-live]').textContent = v ? `${v.long}: ${num(v.value)} ${unitWord}` : ''; };
  const set = (i) => { active = i; draw(); say(); };
  box.addEventListener('pointermove', (e) => { const h = e.target.closest('.a-chart__hit'); if (h && Number(h.dataset.i) !== active) set(Number(h.dataset.i)); });
  box.addEventListener('pointerleave', () => set(-1));
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); set(Math.min(values.length - 1, Math.max(0, (active < 0 ? (e.key === 'ArrowRight' ? -1 : values.length) : active) + (e.key === 'ArrowRight' ? 1 : -1)))); }
    if (e.key === 'Home') { e.preventDefault(); set(0); }
    if (e.key === 'End') { e.preventDefault(); set(values.length - 1); }
    if (e.key === 'Escape') set(-1);
  });
  box.addEventListener('blur', () => set(-1));
  new ResizeObserver(() => draw()).observe(box);
  draw();
}

// the same numbers as a table (for screen readers, printing, and anyone who prefers numbers)
const tableOf = (caption, head, rows) => `<details class="a-table-view"><summary>ดูเป็นตาราง</summary>
  <div class="a-table-wrap"><table class="a-table"><caption class="sr-only">${esc(caption)}</caption><thead><tr>${head.map((h, i) => `<th scope="col"${i ? ' class="num"' : ''}>${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${i ? ' class="num"' : ''}>${i ? num(c) : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;

// ranked bars: the number is written next to every bar, so no axis is needed
const barList = (rows, { max } = {}) => {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return `<ul class="a-bars a-bars--rank">${rows.map((r) => `<li><span class="a-bars__label">${r.html}</span>
    <span class="a-bars__track" aria-hidden="true"><span style="width:${(r.value / top) * 100}%"></span></span><span class="num">${num(r.value)}</span></li>`).join('')}</ul>`;
};

const change = (now, before, word) => {
  if (before === null || before === undefined) return '';
  const d = now - before;
  if (!d) return `เท่ากับช่วงก่อนหน้า`;
  return `${d > 0 ? icon('arrow-up') : icon('arrow-up', 'a-flip')} ${d > 0 ? 'มากกว่า' : 'น้อยกว่า'}ช่วงก่อนหน้า ${num(Math.abs(d))} ${word}`;
};

boot({ title: 'รายงาน', perm: 'reports.read' }, async ({ me, main }) => {
  const p = params();
  const state = p.get('from') && p.get('to') ? { range: '', from: p.get('from'), to: p.get('to') } : { range: PRESETS.some(([k]) => k === p.get('range')) ? p.get('range') : '30' };
  main.innerHTML = `
    <div class="a-toolbar a-toolbar--range">
      <div class="a-tabs" role="group" aria-label="ช่วงเวลา" id="presets" style="margin:0">${PRESETS.map(([k, t]) => `<button type="button" data-range="${k}">${t}</button>`).join('')}</div>
      <form id="custom" class="a-range" novalidate>
        <div class="a-field"><label for="from">ตั้งแต่</label><input class="a-input" id="from" type="date"></div>
        <div class="a-field"><label for="to">ถึง</label><input class="a-input" id="to" type="date"></div>
        <button class="a-btn a-btn--outline" type="submit">แสดง</button>
      </form>
    </div>
    <p class="a-help" id="range-note" aria-live="polite" style="margin:-4px 0 16px"></p>
    <div id="report"><div class="a-stats">${'<div class="a-stat"><div class="a-skel" style="width:60%"></div><div class="a-skel" style="height:2rem;margin-top:10px"></div></div>'.repeat(4)}</div></div>
    <section class="a-card" aria-labelledby="h-export" style="margin-top:20px">
      <h2 id="h-export">${icon('download')} ส่งออกรายงาน (Excel / CSV)</h2>
      <p class="a-help" style="margin-bottom:12px">ใช้ช่วงเวลาที่เลือกด้านบน · Excel แยกแผ่นและมีตัวกรองที่หัวตาราง · CSV เปิดใน Excel ได้ ภาษาไทยไม่เพี้ยน · การส่งออกข้อมูลสมาชิกถูกบันทึกไว้ในบันทึกการใช้งาน</p>
      <ul class="a-exports" id="exports"></ul>
    </section>`;

  const EXPORTS = [
    ['all', 'รายงานรวม (ทุกแผ่นในไฟล์เดียว)', 'สรุป สรุปรายวัน ไฟล์ยอดนิยม ประวัติดาวน์โหลด สมาชิก ข้อความติดต่อ และแบบประเมิน', 'reports.read', ['xlsx']],
    ['daily', 'สรุปรายวัน', 'ดาวน์โหลด สมาชิกใหม่ ข้อความติดต่อ และแบบประเมิน แต่ละวัน', 'reports.read', ['xlsx', 'csv']],
    ['top', 'ไฟล์ยอดนิยม', 'ทุกไฟล์ที่มีคนดาวน์โหลดในช่วงนี้ เรียงจากมากไปน้อย', 'reports.read', ['xlsx', 'csv']],
    ['downloads', 'ประวัติดาวน์โหลด', 'ทุกครั้งที่ดาวน์โหลด: เวลา เอกสาร และผู้ดาวน์โหลด', 'reports.read', ['xlsx', 'csv']],
    ['members', 'สมาชิกที่สมัครในช่วงนี้', 'ข้อมูลสมาชิกทุกช่อง (มีข้อมูลส่วนบุคคล ใช้อย่างระมัดระวัง) เลือก "ทั้งหมด" ด้านบนเพื่อได้สมาชิกทุกคน', 'members.manage', ['xlsx', 'csv']],
    ['messages', 'ข้อความติดต่อ', 'ข้อความจากหน้า "ติดต่อเรา" ในช่วงนี้', 'messages.read', ['xlsx', 'csv']],
    ['survey', 'แบบประเมินความพึงพอใจ', 'คะแนนรายข้อและความคิดเห็น', 'messages.read', ['xlsx', 'csv']],
  ].filter((x) => can(me, x[3]));
  $('#exports').innerHTML = EXPORTS.map(([key, title, text, , formats]) => `<li><span><strong>${esc(title)}</strong><span class="a-help">${esc(text)}</span></span>
    <span class="a-exports__btns">${formats.map((f) => `<button class="a-btn a-btn--outline a-btn--sm" type="button" data-export="${key}" data-format="${f}">${icon('download')} ${f === 'xlsx' ? 'Excel' : 'CSV'}</button>`).join('')}</span></li>`).join('');

  const query = () => (state.range ? { range: state.range } : { from: state.from, to: state.to });
  async function load() {
    history.replaceState(null, '', `admin/reports.html?${new URLSearchParams(query())}`);
    $$('#presets [data-range]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.range === state.range)));
    const d = (await api('reports/summary', { query: query() })).data;
    const r = d.range;
    $('#from').value = r.from; $('#to').value = r.to;
    const period = `${dayLabel(r.from, true)} – ${dayLabel(r.to, true)}`;
    $('#range-note').textContent = `${period} (${num(r.days)} วัน)${r.prev ? ` · เทียบกับ ${dayLabel(r.prev.from, true)} – ${dayLabel(r.prev.to, true)}` : ''}`;
    const values = (k) => d.series.map((s) => ({ label: dayLabel(s.period), long: dayLabel(s.period, true), value: s[k] }));
    const per = r.unit === 'month' ? 'รายเดือน' : 'รายวัน';
    $('#report').innerHTML = `
      <div class="a-stats">
        <a class="a-stat" href="admin/members.html" style="text-decoration:none"><div class="a-stat__label">สมาชิกทั้งหมด</div><div class="a-stat__value">${num(d.members.total)}</div>
          <div class="a-stat__note">ใช้งานได้ ${num(d.members.active)} · รอยืนยันอีเมล ${num(d.members.pending)} · ระงับ ${num(d.members.suspended)}</div></a>
        <div class="a-stat"><div class="a-stat__label">สมาชิกใหม่</div><div class="a-stat__value">${num(d.members.new)}</div><div class="a-stat__note">${change(d.members.new, d.members.new_prev, 'คน') || 'ในช่วงที่เลือก'}</div></div>
        <div class="a-stat"><div class="a-stat__label">ดาวน์โหลด</div><div class="a-stat__value">${num(d.downloads.in_range)}</div>
          <div class="a-stat__note">${change(d.downloads.in_range, d.downloads.prev, 'ครั้ง') || 'ในช่วงที่เลือก'}<br>โดยสมาชิก ${num(d.downloads.by_members)} (${num(d.downloads.people)} คน) · ทั่วไป ${num(d.downloads.by_guests)}</div></div>
        <div class="a-stat"><div class="a-stat__label">ดาวน์โหลดทั้งหมด</div><div class="a-stat__value">${num(d.downloads.all_time)}</div><div class="a-stat__note">ตั้งแต่เปิดระบบ</div></div>
      </div>
      <div class="a-grid2">
        <section class="a-card" aria-labelledby="h-dl"><h2 id="h-dl">ดาวน์โหลด${per}</h2><p class="a-help">รวม ${num(d.downloads.in_range)} ครั้ง</p><div id="c-dl"></div>
          ${tableOf(`ดาวน์โหลด${per}`, [r.unit === 'month' ? 'เดือน' : 'วันที่', 'ดาวน์โหลด (ครั้ง)'], d.series.map((s) => [dayLabel(s.period, true), s.downloads]))}</section>
        <section class="a-card" aria-labelledby="h-mem"><h2 id="h-mem">สมาชิกใหม่${per}</h2><p class="a-help">รวม ${num(d.members.new)} คน</p><div id="c-mem"></div>
          ${tableOf(`สมาชิกใหม่${per}`, [r.unit === 'month' ? 'เดือน' : 'วันที่', 'สมาชิกใหม่ (คน)'], d.series.map((s) => [dayLabel(s.period, true), s.new_members]))}</section>
      </div>
      <section class="a-card" aria-labelledby="h-top" style="margin-top:20px"><h2 id="h-top">เอกสารที่ดาวน์โหลดมากที่สุด</h2>
        ${d.top.length ? barList(d.top.map((t) => ({ value: t.downloads, html: `${t.item_id ? `<a href="content.html?id=${encodeURIComponent(t.item_id)}" target="_blank" rel="noopener">${esc(t.title)}</a>` : esc(t.title)}<span class="a-help">${esc({ book: 'หนังสือ / สิ่งพิมพ์', newsletter: 'จดหมายข่าว', other: 'เอกสารแนบ' }[t.kind])} · สมาชิก ${num(t.people)} คน</span>` })))
          : `<p class="a-empty">${icon('download')} ยังไม่มีการดาวน์โหลดในช่วงนี้</p>`}
      </section>
      <div class="a-grid2" style="margin-top:20px">
        <section class="a-card" aria-labelledby="h-kind"><h2 id="h-kind">ดาวน์โหลดตามประเภทไฟล์</h2>${barList(d.kinds.map((k) => ({ value: k.downloads, html: esc(k.label) })))}</section>
        <section class="a-card" aria-labelledby="h-occ"><h2 id="h-occ">สมาชิกตามอาชีพ</h2><p class="a-help">สมาชิกทั้งหมด ไม่ขึ้นกับช่วงเวลา</p>
          ${d.occupations.length ? barList(d.occupations.map((o) => ({ value: o.n, html: esc(o.occupation) }))) : `<p class="a-empty">${icon('users')} ยังไม่มีสมาชิก</p>`}</section>
      </div>
      <section class="a-card" aria-labelledby="h-msg" style="margin-top:20px"><h2 id="h-msg">ข้อความและแบบประเมิน</h2>
        <p style="margin:0">ข้อความติดต่อ <strong>${num(d.messages.contact)}</strong> ข้อความ · แบบประเมิน <strong>${num(d.messages.survey)}</strong> ชุด${d.messages.survey_average !== null ? ` · คะแนนเฉลี่ย <strong>${d.messages.survey_average.toFixed(2)}</strong> จาก 5` : ''}
          ${can(me, 'messages.read') ? ` · <a href="admin/messages.html">เปิดกล่องข้อความ</a>` : ''}</p></section>`;
    columnChart($('#c-dl'), { values: values('downloads'), unitWord: 'ครั้ง', name: `กราฟดาวน์โหลด${per}` });
    columnChart($('#c-mem'), { values: values('new_members'), unitWord: 'คน', name: `กราฟสมาชิกใหม่${per}` });
  }

  $('#presets').addEventListener('click', (e) => { const b = e.target.closest('[data-range]'); if (b) { state.range = b.dataset.range; load().catch(fail); } });
  $('#custom').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!$('#from').value || !$('#to').value) { toast('กรุณาเลือกวันที่ทั้งสองช่อง', { error: true }); return; }
    Object.assign(state, { range: '', from: $('#from').value, to: $('#to').value });
    load().catch(fail);
  });
  // files come through fetch, so a problem (no permission, session ended) shows as a message instead of a broken download
  $('#exports').addEventListener('click', (e) => {
    const b = e.target.closest('[data-export]');
    if (!b) return;
    busy(b, async () => {
      try {
        const res = await fetch(`api/v1/admin/reports/export?${new URLSearchParams({ ...query(), report: b.dataset.export, format: b.dataset.format })}`, { credentials: 'same-origin', cache: 'no-store' });
        if (!res.ok) { let m = `ส่งออกไม่สำเร็จ (${res.status})`; try { m = (await res.json()).error.message; } catch { /* not JSON */ } throw new Error(m); }
        const name = decodeURIComponent((/filename\*=UTF-8''([^;]+)/.exec(res.headers.get('content-disposition') || '') || [])[1] || `report.${b.dataset.format}`);
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(await res.blob()), download: name });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        toast(`ดาวน์โหลด ${name} แล้ว`);
      } catch (err) { fail(err); }
    });
  });
  await load();
});
