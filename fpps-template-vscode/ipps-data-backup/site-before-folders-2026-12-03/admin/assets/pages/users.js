// Staff accounts (REQ-ADM-02), Super Admin only: add, change role, suspend / allow again, set a new password.
// Website members (people who register on the site) are managed in phase 2 (REQ-MEM-01).
import { boot, api, esc, icon, busy, toast, fail, confirmBox, askBox, showErrors, clearErrors, thTime, ROLE_TH, $ } from '../admin.js';

boot({ title: 'ผู้ดูแลระบบ', perm: 'admins.manage' }, async ({ me, main }) => {
  main.innerHTML = `
    <div class="a-note" style="margin-bottom:18px;display:block">
      <p style="margin:0"><strong>${ROLE_TH.admin}</strong>: จัดการได้ทุกอย่าง รวมถึงลบเนื้อหา แก้หน้าเกี่ยวกับเรา วิดีโอ และบัญชีผู้ดูแล</p>
      <p style="margin:4px 0 0"><strong>${ROLE_TH.editor}</strong>: เพิ่มและแก้ไขเนื้อหา อัปโหลดไฟล์ (ลบเนื้อหาไม่ได้)</p>
    </div>
    <div class="a-table-wrap" style="margin-bottom:22px"><table class="a-table"><caption class="sr-only">บัญชีผู้ดูแลระบบ</caption>
      <thead><tr><th scope="col">ชื่อ</th><th scope="col">อีเมล</th><th scope="col">สิทธิ์</th><th scope="col">สถานะ</th><th scope="col">เข้าระบบล่าสุด</th><th scope="col"><span class="sr-only">การทำงาน</span></th></tr></thead>
      <tbody id="rows"></tbody></table></div>
    <section class="a-card" aria-labelledby="h-add" style="max-width:720px"><h2 id="h-add">${icon('user-plus')} เพิ่มผู้ดูแลระบบ</h2>
      <form id="f" novalidate>
        <div class="a-row">
          <div class="a-field"><label for="first_name">ชื่อ <span class="req" aria-hidden="true">*</span></label><input class="a-input" id="first_name" name="first_name" required autocomplete="off"></div>
          <div class="a-field"><label for="last_name">นามสกุล</label><input class="a-input" id="last_name" name="last_name" autocomplete="off"></div>
        </div>
        <div class="a-row">
          <div class="a-field"><label for="email">อีเมล <span class="req" aria-hidden="true">*</span></label><input class="a-input" id="email" name="email" type="email" required autocomplete="off"></div>
          <div class="a-field"><label for="role">สิทธิ์</label><select class="a-select" id="role" name="role"><option value="editor">${ROLE_TH.editor}</option><option value="admin">${ROLE_TH.admin}</option></select></div>
        </div>
        <div class="a-field"><label for="password">รหัสผ่านเริ่มต้น <span class="req" aria-hidden="true">*</span></label>
          <input class="a-input" id="password" name="password" type="text" required autocomplete="off" aria-describedby="pw-help">
          <p class="a-help" id="pw-help">อย่างน้อย 8 ตัว มีทั้งตัวอักษรและตัวเลข · แจ้งให้เจ้าของบัญชีเปลี่ยนเองหลังเข้าสู่ระบบครั้งแรก (เมนู "บัญชีของฉัน")</p></div>
        <button class="a-btn" type="submit">${icon('user-plus')} เพิ่มบัญชี</button>
      </form></section>`;

  let users = [];
  async function load() {
    users = (await api('users')).data;
    $('#rows').innerHTML = users.map((u) => `<tr data-id="${u.id}">
      <td>${esc(`${u.first_name} ${u.last_name}`.trim())}${u.id === me.id ? ' <span class="a-help" style="display:inline">(คุณ)</span>' : ''}</td>
      <td>${esc(u.email)}</td>
      <td><label class="sr-only" for="role-${u.id}">สิทธิ์ของ ${esc(u.email)}</label>
        <select class="a-select" id="role-${u.id}" data-role style="min-height:38px;padding:4px 8px">${['editor', 'admin'].map((r) => `<option value="${r}"${u.role === r ? ' selected' : ''}>${ROLE_TH[r]}</option>`).join('')}</select></td>
      <td>${u.status === 'active' ? '<span class="a-chip a-chip--published">ใช้งานได้</span>' : '<span class="a-chip a-chip--suspended">ระงับ</span>'}</td>
      <td class="nowrap">${u.last_login_at ? esc(thTime(u.last_login_at)) : '<span class="a-help">ยังไม่เคย</span>'}</td>
      <td class="nowrap">
        <button class="a-btn a-btn--outline a-btn--sm" type="button" data-pw>${icon('key')} ตั้งรหัสใหม่</button>
        ${u.id === me.id ? '' : u.status === 'active' ? `<button class="a-btn a-btn--danger a-btn--sm" type="button" data-status="suspended">${icon('lock')} ระงับ</button>`
          : `<button class="a-btn a-btn--outline a-btn--sm" type="button" data-status="active">${icon('check')} เปิดใช้งาน</button>`}</td></tr>`).join('');
  }

  const patch = async (u, body, btn, done) => {
    try { await busy(btn, () => api(`users/${u.id}`, { method: 'PATCH', body })); toast(done); } catch (e) { fail(e); }
    await load();
  };
  $('#rows').addEventListener('change', (e) => {
    if (!e.target.matches('[data-role]')) return;
    const u = users.find((x) => String(x.id) === e.target.closest('tr').dataset.id);
    patch(u, { role: e.target.value }, null, `เปลี่ยนสิทธิ์ของ ${u.email} แล้ว (ต้องเข้าสู่ระบบใหม่)`);
  });
  $('#rows').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const u = users.find((x) => String(x.id) === btn.closest('tr').dataset.id);
    if (btn.dataset.status === 'suspended') {
      if (await confirmBox({ title: `ระงับบัญชี ${u.email}?`, text: 'เจ้าของบัญชีจะถูกออกจากระบบทันทีและเข้าใหม่ไม่ได้ จนกว่าจะเปิดใช้งานอีกครั้ง', ok: 'ระงับ', danger: true })) patch(u, { status: 'suspended' }, btn, 'ระงับบัญชีแล้ว');
    } else if (btn.dataset.status === 'active') patch(u, { status: 'active' }, btn, 'เปิดใช้งานบัญชีแล้ว');
    else if (btn.matches('[data-pw]')) {
      const pw = await askBox({ title: 'ตั้งรหัสผ่านใหม่', text: `บัญชี ${u.email} · เจ้าของบัญชีจะถูกออกจากระบบ และต้องเข้าด้วยรหัสใหม่`, label: 'รหัสผ่านใหม่', type: 'text', ok: 'ตั้งรหัสใหม่', help: 'อย่างน้อย 8 ตัว มีทั้งตัวอักษรและตัวเลข' });
      if (pw) patch(u, { password: pw }, btn, 'ตั้งรหัสผ่านใหม่แล้ว แจ้งเจ้าของบัญชีได้เลย');
    }
  });

  const f = $('#f');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors(f);
    busy(f.querySelector('[type=submit]'), async () => {
      try {
        const body = Object.fromEntries(new FormData(f));
        await api('users', { method: 'POST', body });
        toast(`เพิ่มบัญชี ${body.email} แล้ว`);
        f.reset(); await load();
      } catch (err) { if (!showErrors(f, err)) fail(err); }
    });
  });
  await load();
});
