// The very first Super Admin. The server allows this only while there is none, and only from the server computer.
import { $, api, esc, icon, busy, showErrors, clearErrors } from '../admin.js';

let codeFile = 'server/data/setup-code.txt';
async function start() {
  try {
    const s = (await api('setup', { login: false })).data;
    if (!s.needed) { location.replace('admin/login.html'); return; }
    codeFile = s.code_file || codeFile;
  } catch (e) { draw(e.message); return; }
  draw();
}

function draw(problem = '') {
  document.body.innerHTML = `
  <main class="a-auth">
    <div class="a-auth__card">
      <div class="a-auth__brand">
        <img src="assets/img/ipps-emblem.gif" alt="" width="72" height="72">
        <h1>ตั้งค่าผู้ดูแลระบบคนแรก</h1>
        <p>บัญชีนี้เป็น "ผู้ดูแลระบบสูงสุด" ใช้เพิ่มผู้ดูแลคนอื่นได้ภายหลัง ทำได้ครั้งเดียว</p>
      </div>
      <div id="msg" aria-live="assertive">${problem ? `<p class="a-alert" role="alert">${esc(problem)}</p>` : ''}</div>
      <form id="f" novalidate>
        <div class="a-field"><label for="setup_code">รหัสตั้งค่า <span class="req" aria-hidden="true">*</span></label>
          <input class="a-input" id="setup_code" name="setup_code" required autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX" aria-describedby="code-help" style="font-family:monospace;letter-spacing:.1em">
          <p class="a-help" id="code-help">รหัสใช้ครั้งเดียว ดูได้ในหน้าต่างที่รันเซิร์ฟเวอร์ หรือในไฟล์ <code>${esc(codeFile)}</code> บนเครื่องเซิร์ฟเวอร์ (คนที่ไม่มีสิทธิ์เข้าเครื่องเซิร์ฟเวอร์จึงตั้งบัญชีนี้ไม่ได้)</p></div>
        <div class="a-row">
          <div class="a-field"><label for="first_name">ชื่อ <span class="req" aria-hidden="true">*</span></label>
            <input class="a-input" id="first_name" name="first_name" autocomplete="given-name" required></div>
          <div class="a-field"><label for="last_name">นามสกุล</label>
            <input class="a-input" id="last_name" name="last_name" autocomplete="family-name"></div>
        </div>
        <div class="a-field"><label for="email">อีเมล <span class="req" aria-hidden="true">*</span></label>
          <input class="a-input" id="email" name="email" type="email" autocomplete="username" required></div>
        <div class="a-field"><label for="password">รหัสผ่าน <span class="req" aria-hidden="true">*</span></label>
          <input class="a-input" id="password" name="password" type="password" autocomplete="new-password" required aria-describedby="pw-help">
          <p class="a-help" id="pw-help">อย่างน้อย 8 ตัว มีทั้งตัวอักษรและตัวเลข</p></div>
        <div class="a-field"><label for="password2">ยืนยันรหัสผ่าน <span class="req" aria-hidden="true">*</span></label>
          <input class="a-input" id="password2" name="password2" type="password" autocomplete="new-password" required></div>
        <button class="a-btn" type="submit" style="width:100%">${icon('user-plus')} สร้างบัญชีและเข้าสู่ระบบ</button>
      </form>
    </div>
  </main>`;
  const f = $('#f');
  f.setup_code.focus();
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors(f);
    if (f.password.value !== f.password2.value) { showErrors(f, { details: [{ field: 'password2', message: 'รหัสผ่านทั้งสองช่องไม่ตรงกัน' }] }); return; }
    busy(f.querySelector('button[type=submit]'), async () => {
      try {
        await api('setup', { method: 'POST', login: false, body: { setup_code: f.setup_code.value, first_name: f.first_name.value, last_name: f.last_name.value, email: f.email.value, password: f.password.value } });
        location.replace('admin/index.html');
      } catch (err) {
        if (!showErrors(f, err)) $('#msg').innerHTML = `<p class="a-alert" role="alert">${esc(err.message)}</p>`;
      }
    });
  });
}

document.title = 'ตั้งค่าผู้ดูแลระบบคนแรก | สถาบันนโยบายศึกษา';
start();
