// My account: who I am, what I may do, change my password.
import { boot, api, esc, icon, busy, toast, showErrors, clearErrors, fail, thTime, ROLE_TH, $ } from '../admin.js';

const PERM_TH = {
  'content.read': 'ดูเนื้อหาทั้งหมด รวมฉบับร่าง', 'content.write': 'เพิ่มและแก้ไขเนื้อหา', 'content.publish': 'เผยแพร่เนื้อหา', 'content.delete': 'ลบเนื้อหาและกู้คืนจากถังขยะ',
  'files.write': 'อัปโหลดรูปและไฟล์', 'pages.write': 'แก้ไขหน้าเกี่ยวกับเรา', 'videos.write': 'จัดการวิดีโอ', 'members.manage': 'จัดการสมาชิกเว็บไซต์',
  'messages.read': 'อ่านข้อความติดต่อ', 'admins.manage': 'จัดการบัญชีผู้ดูแลระบบ', 'reports.read': 'ดูรายงาน', 'audit.read': 'ดูบันทึกการใช้งาน',
};

boot({ title: 'บัญชีของฉัน' }, async ({ me, main }) => {
  const perms = me.permissions.filter((p) => p !== 'content.publish' || me.role === 'admin' || me.settings?.editorCanPublish);
  main.innerHTML = `<div class="a-row" style="gap:20px;align-items:start">
    <section class="a-card" aria-labelledby="h-me"><h2 id="h-me">${icon('user')} ข้อมูลบัญชี</h2>
      <dl class="a-dl"><dt>ชื่อ</dt><dd>${esc(`${me.first_name} ${me.last_name}`.trim())}</dd><dt>อีเมล</dt><dd>${esc(me.email)}</dd>
        <dt>สิทธิ์</dt><dd>${ROLE_TH[me.role] || esc(me.role)}</dd><dt>เข้าระบบล่าสุด</dt><dd>${esc(thTime(me.last_login_at)) || '–'}</dd></dl>
      <h3 style="font-size:1rem;margin-top:18px">ทำอะไรได้บ้าง</h3>
      <ul class="a-checks">${perms.map((p) => `<li>${icon('check')} ${esc(PERM_TH[p] || p)}</li>`).join('')}</ul></section>
    <section class="a-card" aria-labelledby="h-pw"><h2 id="h-pw">${icon('key')} เปลี่ยนรหัสผ่าน</h2>
      <form id="f" novalidate>
        <div class="a-field"><label for="current_password">รหัสผ่านปัจจุบัน</label><input class="a-input" id="current_password" name="current_password" type="password" autocomplete="current-password" required></div>
        <div class="a-field"><label for="new_password">รหัสผ่านใหม่</label><input class="a-input" id="new_password" name="new_password" type="password" autocomplete="new-password" required aria-describedby="pw-help">
          <p class="a-help" id="pw-help">อย่างน้อย 8 ตัว มีทั้งตัวอักษรและตัวเลข</p></div>
        <div class="a-field"><label for="new_password2">ยืนยันรหัสผ่านใหม่</label><input class="a-input" id="new_password2" name="new_password2" type="password" autocomplete="new-password" required></div>
        <button class="a-btn" type="submit">${icon('check')} เปลี่ยนรหัสผ่าน</button>
      </form></section></div>`;
  const f = $('#f');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors(f);
    if (f.new_password.value !== f.new_password2.value) { showErrors(f, { details: [{ field: 'new_password2', message: 'รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน' }] }); return; }
    busy(f.querySelector('[type=submit]'), async () => {
      try {
        await api('me/password', { method: 'PATCH', body: { current_password: f.current_password.value, new_password: f.new_password.value } });
        f.reset(); toast('เปลี่ยนรหัสผ่านแล้ว');
      } catch (err) { if (!showErrors(f, err)) fail(err); }
    });
  });
});
