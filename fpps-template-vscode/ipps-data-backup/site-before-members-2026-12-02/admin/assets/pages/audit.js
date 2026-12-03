// Who did what and when (every change in the back office is written to the audit log).
import { boot, api, esc, icon, thTime, pager, ACTION_TH, targetLink, $ } from '../admin.js';

boot({ title: 'บันทึกการใช้งาน', perm: 'audit.read' }, async ({ main }) => {
  main.innerHTML = `<div class="a-table-wrap"><table class="a-table"><caption class="sr-only">บันทึกการใช้งาน ล่าสุดก่อน</caption>
    <thead><tr><th scope="col">เวลา</th><th scope="col">ผู้ใช้</th><th scope="col">ทำอะไร</th><th scope="col">กับอะไร</th></tr></thead>
    <tbody id="rows"></tbody></table></div><div id="pager"></div>`;
  async function load(page = 1) {
    const r = await api('audit', { query: { page, per_page: 50 } });
    $('#rows').innerHTML = r.data.length ? r.data.map((a) => `<tr><td class="nowrap">${esc(thTime(a.at))}</td><td>${esc(a.email || '–')}</td>
      <td>${esc(ACTION_TH[a.action] || a.action)}</td><td>${targetLink(a.action, a.target)}</td></tr>`).join('')
      : `<tr><td colspan="4" class="a-empty">${icon('info')} ยังไม่มีบันทึก</td></tr>`;
    $('#pager').replaceChildren(pager(r.meta, (p) => { load(p); main.scrollIntoView(); }));
  }
  await load();
});
