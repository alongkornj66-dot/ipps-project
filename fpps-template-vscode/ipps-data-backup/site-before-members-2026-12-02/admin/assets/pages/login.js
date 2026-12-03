// Log in to the back office. Goes to the first-account page while no Super Admin exists yet.
import { $, api, esc, icon, busy, params } from '../admin.js';

const next = () => {
  const n = params().get('next') || '';
  return /^[a-z-]+\.html(\?[^#]*)?$/.test(n) && !n.startsWith('login') ? n : 'index.html'; // only pages of the back office
};

async function start() {
  try {
    if ((await api('setup', { login: false })).data.needed) { location.replace('admin/setup.html'); return; }
    await api('me', { login: false }); // already logged in
    location.replace(`admin/${next()}`);
    return;
  } catch (e) {
    if (e.code === 'no_api') { draw(e.message); return; }
  }
  draw();
}

function draw(problem = '') {
  document.body.innerHTML = `
  <main class="a-auth">
    <div class="a-auth__card">
      <div class="a-auth__brand">
        <img src="assets/img/ipps-emblem.gif" alt="" width="72" height="72">
        <h1>เข้าสู่ระบบหลังบ้าน</h1>
        <p>สถาบันนโยบายศึกษา · สำหรับผู้ดูแลและผู้แก้ไขเนื้อหา</p>
      </div>
      <div id="msg" aria-live="assertive">${problem ? `<p class="a-alert" role="alert">${esc(problem)}</p>` : ''}</div>
      <form id="f" novalidate>
        <div class="a-field"><label for="email">อีเมล</label>
          <input class="a-input" id="email" name="email" type="email" autocomplete="username" required inputmode="email"></div>
        <div class="a-field"><label for="password">รหัสผ่าน</label>
          <input class="a-input" id="password" name="password" type="password" autocomplete="current-password" required></div>
        <button class="a-btn" type="submit" style="width:100%">${icon('log-in')} เข้าสู่ระบบ</button>
      </form>
      <p class="a-help" style="margin-top:18px;text-align:center">ลืมรหัสผ่าน: ติดต่อผู้ดูแลระบบสูงสุดเพื่อตั้งรหัสใหม่</p>
      <p style="margin:12px 0 0;text-align:center"><a href="index.html">${icon('chevron-left')} กลับหน้าเว็บไซต์</a></p>
    </div>
  </main>`;
  const f = $('#f');
  $('#email').focus();
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = f.email.value.trim();
    const password = f.password.value;
    const msg = $('#msg');
    if (!email || !password) { msg.innerHTML = `<p class="a-alert" role="alert">กรุณากรอกอีเมลและรหัสผ่าน</p>`; (email ? f.password : f.email).focus(); return; }
    busy(f.querySelector('button'), async () => {
      try {
        await api('auth/login', { method: 'POST', body: { email, password }, login: false });
        location.replace(`admin/${next()}`);
      } catch (err) {
        msg.innerHTML = `<p class="a-alert" role="alert">${esc(err.message)}</p>`;
        f.password.value = '';
        f.password.focus();
      }
    });
  });
}

document.title = 'เข้าสู่ระบบหลังบ้าน | สถาบันนโยบายศึกษา';
start();
