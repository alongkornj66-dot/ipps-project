// Deleted content: every deleted item keeps its last version and can be put back.
import { boot, api, esc, icon, busy, toast, fail, thTime, $ } from '../admin.js';

boot({ title: 'ถังขยะ', perm: 'content.delete' }, async ({ main }) => {
  const tax = (await api('categories')).data;
  const catTh = Object.fromEntries(tax.cats.map((c) => [c.slug, c.th]));
  main.innerHTML = `<p class="a-help" style="margin-bottom:14px">เรื่องที่ลบแล้วอยู่ที่นี่ กด "กู้คืน" แล้วเรื่องจะกลับไปอยู่หมวดเดิม พร้อมสถานะและไฟล์แนบเดิม</p>
    <div class="a-table-wrap"><table class="a-table"><caption class="sr-only">เรื่องที่ลบแล้ว</caption>
      <thead><tr><th scope="col">ชื่อเรื่อง</th><th scope="col">หมวด</th><th scope="col">ลบเมื่อ</th><th scope="col"><span class="sr-only">การทำงาน</span></th></tr></thead>
      <tbody id="rows"></tbody></table></div>`;
  async function load() {
    const list = (await api('trash')).data;
    $('#rows').innerHTML = list.length ? list.map((t) => `<tr><td>${esc(t.title)}</td><td>${esc(catTh[t.cat] || t.cat)}</td><td class="nowrap">${esc(thTime(t.deleted_at))}</td>
      <td><button class="a-btn a-btn--outline a-btn--sm" type="button" data-id="${esc(t.id)}">${icon('history')} กู้คืน</button></td></tr>`).join('')
      : `<tr><td colspan="4" class="a-empty">${icon('check-circle')} ถังขยะว่าง</td></tr>`;
  }
  $('#rows').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-id]');
    if (!btn) return;
    try {
      const r = await busy(btn, () => api(`trash/${encodeURIComponent(btn.dataset.id)}/restore`, { method: 'POST' }));
      if (!r) return;
      toast(`กู้คืน "${r.data.title}" แล้ว`);
      await load();
    } catch (err) { fail(err); }
  });
  await load();
});
