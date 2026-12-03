// Files visitors can download, and who may have them (REQ-FILE-02, NFR-SEC-03). The switch belongs to the file:
// a members-only file needs a member login to download AND to read as e-Book (the server checks every request).
import { boot, api, esc, icon, num, fmtSize, busy, toast, fail, confirmBox, pager, $, $$ } from '../admin.js';

const KIND = { book: 'หนังสือ / สิ่งพิมพ์', newsletter: 'จดหมายข่าว', other: 'เอกสารแนบในเรื่อง' };

boot({ title: 'ไฟล์ให้ดาวน์โหลด', perm: 'files.write' }, async ({ main }) => {
  const state = { q: '', kind: '', gated: '', page: 1 };
  main.innerHTML = `
    <div class="a-note" style="margin-bottom:16px;display:block">
      <p style="margin:0"><strong>เฉพาะสมาชิก</strong>: ต้องเข้าสู่ระบบก่อนดาวน์โหลด <em>และ</em>ก่อนอ่านแบบ e-Book (เซิร์ฟเวอร์ตรวจทุกครั้ง เปิดลิงก์ตรงก็ไม่ได้ไฟล์)</p>
      <p style="margin:4px 0 0"><strong>ทุกคน</strong>: ผู้เข้าชมทุกคนอ่านและดาวน์โหลดได้ ระบบยังนับจำนวนดาวน์โหลดให้</p>
    </div>
    <p id="summary" class="a-help" style="margin-bottom:12px"></p>
    <div class="a-toolbar">
      <div class="a-field a-field--grow"><label for="q">ค้นหา</label><input class="a-input" id="q" type="search" placeholder="ชื่อเรื่องหรือชื่อไฟล์"></div>
      <div class="a-field"><label for="kind">ประเภท</label><select class="a-select" id="kind"><option value="">ทุกประเภท</option>${Object.entries(KIND).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></div>
      <div class="a-field"><label for="gated">ใครดาวน์โหลดได้</label><select class="a-select" id="gated"><option value="">ทั้งหมด</option><option value="1">เฉพาะสมาชิก</option><option value="0">ทุกคน</option></select></div>
    </div>
    <div class="a-bulk" id="bulk" hidden>
      <span id="picked"></span>
      <button class="a-btn a-btn--outline a-btn--sm" type="button" data-bulk="1">${icon('lock')} ตั้งเป็นเฉพาะสมาชิก</button>
      <button class="a-btn a-btn--outline a-btn--sm" type="button" data-bulk="0">${icon('globe')} เปิดให้ทุกคน</button>
    </div>
    <div class="a-table-wrap"><table class="a-table"><caption class="sr-only">ไฟล์ให้ดาวน์โหลด เรียงตามจำนวนดาวน์โหลด</caption>
      <thead><tr><th scope="col"><input type="checkbox" id="all" aria-label="เลือกทุกไฟล์ในหน้านี้"></th><th scope="col">ไฟล์</th><th scope="col">ประเภท</th>
        <th scope="col" class="num">ดาวน์โหลด</th><th scope="col">ใครดาวน์โหลดได้</th></tr></thead>
      <tbody id="rows"></tbody></table></div>
    <div id="pager"></div>`;

  let rows = [];
  const picked = new Set();
  function drawBulk() {
    $('#bulk').hidden = !picked.size;
    $('#picked').textContent = `เลือกไว้ ${num(picked.size)} ไฟล์`;
    $('#all').checked = rows.length > 0 && rows.every((f) => picked.has(f.url));
  }
  let ticket = 0;
  async function load() {
    const mine = ++ticket;
    $('#rows').innerHTML = `<tr><td colspan="5">${'<div class="a-skel" style="margin:10px 0"></div>'.repeat(4)}</td></tr>`;
    const r = await api('files', { query: { ...state, per_page: 50 } });
    if (mine !== ticket) return;
    rows = r.data;
    $('#summary').textContent = `ไฟล์ทั้งหมด ${num(r.meta.gated + r.meta.open)} ไฟล์ · เฉพาะสมาชิก ${num(r.meta.gated)} · ทุกคน ${num(r.meta.open)}`;
    $('#rows').innerHTML = rows.length ? rows.map((f, i) => `<tr>
      <td><input type="checkbox" data-pick="${i}" aria-label="เลือก ${esc(f.title)}"${picked.has(f.url) ? ' checked' : ''}></td>
      <td><a class="a-title-link" href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.title)}</a>
        <span class="a-help">${f.info ? 'ปกและข้อมูลหนังสือ · ' : ''}${f.pages ? `${num(f.pages)} หน้า · ` : ''}${f.size ? `${fmtSize(f.size)} · ` : ''}${esc(f.url.split('/').pop())}
        ${f.items.length > 1 ? ` · อยู่ใน ${num(f.items.length)} เรื่อง` : ''}${f.items[0] ? ` · <a href="admin/item.html?id=${encodeURIComponent(f.items[0].id)}">แก้เรื่อง</a>` : ''}${f.issue ? ` · <a href="issue.html?id=${encodeURIComponent(f.issue)}" target="_blank" rel="noopener">ดูฉบับ</a>` : ''}</span></td>
      <td>${KIND[f.kind]}</td>
      <td class="num">${num(f.downloads)}</td>
      <td><label class="a-switch"><input type="checkbox" data-gate="${i}"${f.gated ? ' checked' : ''}> <span>${f.gated ? 'เฉพาะสมาชิก' : 'ทุกคน'}</span></label></td></tr>`).join('')
      : `<tr><td colspan="5" class="a-empty">${icon('search')} ไม่พบไฟล์ที่ตรงกับตัวกรอง</td></tr>`;
    $('#pager').replaceChildren(pager(r.meta, (p) => { state.page = p; load().catch(fail); }));
    drawBulk();
  }

  async function setGated(urls, gated) {
    await api('files', { method: 'PATCH', body: { urls, gated } });
    toast(`${gated ? 'ตั้งเป็นเฉพาะสมาชิก' : 'เปิดให้ทุกคน'}แล้ว ${num(urls.length)} ไฟล์`);
  }
  $('#rows').addEventListener('change', async (e) => {
    if (e.target.dataset.pick !== undefined) { const f = rows[e.target.dataset.pick]; if (e.target.checked) picked.add(f.url); else picked.delete(f.url); drawBulk(); return; }
    if (e.target.dataset.gate === undefined) return;
    const f = rows[e.target.dataset.gate];
    try { await setGated([f.url], e.target.checked); f.gated = e.target.checked; e.target.nextElementSibling.textContent = f.gated ? 'เฉพาะสมาชิก' : 'ทุกคน'; }
    catch (err) { fail(err); e.target.checked = !e.target.checked; }
  });
  $('#all').addEventListener('change', (e) => { rows.forEach((f) => (e.target.checked ? picked.add(f.url) : picked.delete(f.url))); $$('[data-pick]').forEach((c) => { c.checked = e.target.checked; }); drawBulk(); });
  $('#bulk').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-bulk]');
    if (!b) return;
    const gated = b.dataset.bulk === '1';
    if (!(await confirmBox({ title: gated ? `ตั้ง ${num(picked.size)} ไฟล์เป็นเฉพาะสมาชิก?` : `เปิด ${num(picked.size)} ไฟล์ให้ทุกคน?`,
      text: gated ? 'ผู้เข้าชมที่ไม่ได้เข้าสู่ระบบจะอ่านและดาวน์โหลดไฟล์เหล่านี้ไม่ได้' : 'ทุกคนจะอ่านและดาวน์โหลดไฟล์เหล่านี้ได้โดยไม่ต้องเข้าสู่ระบบ', ok: gated ? 'ตั้งเป็นเฉพาะสมาชิก' : 'เปิดให้ทุกคน' }))) return;
    try { await busy(b, () => setGated([...picked], gated)); picked.clear(); await load(); } catch (err) { fail(err); }
  });
  let t;
  $('#q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); state.page = 1; load().catch(fail); }, 300); });
  $('#kind').addEventListener('change', (e) => { state.kind = e.target.value; state.page = 1; load().catch(fail); });
  $('#gated').addEventListener('change', (e) => { state.gated = e.target.value; state.page = 1; load().catch(fail); });
  await load();
});
