// Member pages: login.html, register.html, forgot-password.html, profile.html (the work is done by the server, see auth.js)
// REQ-AUTH-01 register + e-mail verification (login.html?verify=…), REQ-AUTH-02 login + forgot password
// (forgot-password.html?token=…), REQ-AUTH-03 profile & download history, REQ-DL-02 back to the page the visitor came from.
import { renderMember } from '../shell.js';
import { $, $$, esc, icon, params, thDate } from '../core.js';
import { openModal, toast } from '../ui.js';
import { validate, setError, liveClear, passwordToggles, strengthMeter } from '../forms.js';
import {
  ready, serverMode, currentUser, login, register, verify, resendVerify, updateProfile, changePassword, forgotPassword,
  checkReset, resetPassword, myDownloads, passwordIssues, safeRedirect,
} from '../auth.js';

const page = document.body.dataset.page;
const redirect = params().get('redirect');
const back = safeRedirect(redirect, 'index.html');
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim());
const note = (type, html) => `<div class="notice ${type === 'warn' ? 'notice--warn' : ''}" role="${type === 'warn' ? 'alert' : 'status'}" style="margin-bottom:16px">${icon(type === 'warn' ? 'alert' : type === 'ok' ? 'check-circle' : 'info')}<p>${html}</p></div>`;
// only while the site runs without a mail server (development): the link that is in the e-mail
const devBox = (link) => (link ? `<div class="notice" style="margin:16px 0;text-align:left">${icon('info')}<p><strong>โหมดทดสอบ:</strong> ยังไม่ได้ตั้งค่าเซิร์ฟเวอร์อีเมล ระบบจึงเก็บอีเมลไว้ในเครื่อง (server/data/outbox) กดปุ่มนี้แทนการกดลิงก์ในอีเมล<br><a class="btn btn--sm btn--outline" style="margin-top:8px" href="${esc(link)}" data-dev-link>${icon('mail')} เปิดลิงก์ในอีเมล</a></p></div>` : '');
// the server names fields differently from the forms
const FIELD = { first_name: 'firstName', last_name: 'lastName', current_password: 'old', new_password: 'password' };
function showServerErrors(form, r, fallbackBox) {
  let shown = false;
  for (const d of r.errors || []) { const name = FIELD[d.field] || d.field; if (form.elements[name]) { setError(form, name, d.message); shown = true; } }
  if (!shown && fallbackBox) fallbackBox.innerHTML = note('warn', esc(r.error));
  form.querySelector('.field--invalid input, .field--invalid select')?.focus();
}
const noServer = (box) => { box.innerHTML = note('warn', 'ระบบสมาชิกใช้งานได้เมื่อเปิดเว็บผ่านเซิร์ฟเวอร์ของเว็บไซต์ (npm run dev หรือ npm start)'); };
passwordToggles();
await ready;

/* ── Login (also the landing page of the e-mail confirmation link) ──────── */
if (page === 'login') {
  const form = $('[data-login-form]');
  const msg = $('[data-login-msg]');
  const card = form.closest('.auth-card') || form.parentElement;
  liveClear(form);
  if (redirect) $('[data-register-link]').href = `register.html?redirect=${encodeURIComponent(redirect)}`;
  const token = params().get('verify');
  if (!serverMode()) noServer(msg);
  else if (token) {
    msg.innerHTML = note('info', 'กำลังยืนยันอีเมล…');
    const r = await verify(token);
    history.replaceState(null, '', `login.html${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`); // the link is used up
    if (r.ok) {
      renderMember();
      card.innerHTML = `<div class="auth-step">
        <div class="modal__icon modal__icon--ok">${icon('check-circle')}</div>
        <h1 tabindex="-1">ยืนยันอีเมลเรียบร้อย</h1>
        <p>ยินดีต้อนรับ คุณ${esc(r.user.firstName)} สู่สมาชิกสถาบันนโยบายศึกษา ท่านดาวน์โหลดเอกสารและอ่าน e-Book ได้แล้ว</p>
        <a class="btn btn--primary btn--lg" href="${esc(back)}">${redirect ? 'กลับไปหน้าที่ดูอยู่' : 'ไปหน้าแรก'} ${icon('arrow-right')}</a>
        <p class="auth-alt"><a href="profile.html">ดูโปรไฟล์สมาชิก</a></p></div>`;
      $('h1', card).focus();
      if (redirect) setTimeout(() => location.replace(back), 2500); // REQ-DL-02
    } else msg.innerHTML = note('warn', `${esc(r.error)} ถ้าบัญชียังไม่ได้ยืนยัน ให้เข้าสู่ระบบด้านล่าง แล้วกด "ส่งอีเมลยืนยันอีกครั้ง"`);
  } else if (currentUser()) location.replace(back);
  else if (redirect) msg.innerHTML = note('info', 'กรุณาเข้าสู่ระบบก่อน เมื่อเข้าสู่ระบบแล้วระบบจะพากลับไปยังหน้าเดิมโดยอัตโนมัติ');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!serverMode()) return;
    if (!validate(form, { email: emailOk, password: (v) => v.length > 0 })) return;
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    const email = form.elements.email.value.trim();
    const r = await login(email, form.elements.password.value, form.elements.remember?.checked);
    btn.disabled = false;
    if (!r.ok) {
      msg.innerHTML = note('warn', esc(r.error) + (r.code === 'unverified' ? ' <button class="btn btn--sm btn--outline" type="button" data-resend>ส่งอีเมลยืนยันอีกครั้ง</button>' : ''));
      $('[data-resend]', msg)?.addEventListener('click', async () => {
        const s = await resendVerify(email, redirect ? back : '');
        openModal({ title: 'ส่งอีเมลยืนยันอีกครั้งแล้ว', iconName: 'mail', body: `<p class="center">กรุณาตรวจสอบกล่องอีเมล <strong>${esc(email)}</strong> (และโฟลเดอร์จดหมายขยะ) แล้วกดลิงก์ยืนยันภายใน 24 ชั่วโมง</p>${devBox(s.devLink)}`, actions: [{ label: 'ปิด', cls: 'btn--outline' }] });
      });
      if (r.code !== 'unverified') { form.elements.password.value = ''; form.elements.password.focus(); }
      return;
    }
    renderMember();
    toast(`ยินดีต้อนรับ คุณ${r.user.firstName}`);
    setTimeout(() => location.replace(back), 500); // REQ-DL-02
  });
}

/* ── Register ───────────────────────────────────────────────────────────── */
if (page === 'register') {
  const form = $('[data-register-form]');
  const card = $('[data-register]');
  if (redirect) $('[data-login-link]').href = `login.html?redirect=${encodeURIComponent(redirect)}`;
  liveClear(form);
  strengthMeter(form.elements.password, $('[data-pw-meter]'), $('[data-pw-label]'));
  if (!serverMode()) { const box = document.createElement('div'); form.before(box); noServer(box); }
  else if (currentUser()) location.replace(back);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!serverMode()) return;
    const f = form.elements;
    const ok = validate(form, {
      firstName: (v) => v.trim().length > 0,
      lastName: (v) => v.trim().length > 0,
      email: emailOk,
      password: (v) => passwordIssues(v).length === 0,
      password2: (v) => v.length > 0 && v === f.password.value,
      org: (v) => v.trim().length > 0,
      occupation: (v) => !!v,
    });
    if (!ok) return;
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    const email = f.email.value.trim();
    const r = await register({ firstName: f.firstName.value, lastName: f.lastName.value, email, password: f.password.value, org: f.org.value, occupation: f.occupation.value,
      phone: f.phone.value, province: f.province.value, wantsNews: f.news?.checked, redirect: redirect ? back : '' });
    btn.disabled = false;
    if (!r.ok) { showServerErrors(form, r.code === 'email_taken' ? { errors: [{ field: 'email', message: r.error }] } : r, (() => { let b = $('[data-reg-msg]'); if (!b) { b = document.createElement('div'); b.dataset.regMsg = ''; form.before(b); } return b; })()); return; }
    const drawSent = (devLink, failed) => {
      card.innerHTML = `<div class="auth-step">
        <div class="modal__icon">${icon('mail')}</div>
        <h1 tabindex="-1">ตรวจสอบอีเมลของท่าน</h1>
        ${failed ? note('warn', 'ส่งอีเมลยืนยันไม่สำเร็จ กรุณากด "ส่งอีกครั้ง" หรือติดต่อสถาบัน') : ''}
        <p>เราได้ส่งลิงก์ยืนยันตัวตนไปที่ <strong>${esc(email)}</strong><br>กรุณากดลิงก์ในอีเมลภายใน 24 ชั่วโมงเพื่อเปิดใช้งานบัญชี แล้วระบบจะพากลับมาที่หน้าเดิม</p>
        ${devBox(devLink)}
        <p class="auth-alt">ไม่ได้รับอีเมล? ตรวจสอบโฟลเดอร์จดหมายขยะ หรือ <button class="btn btn--ghost btn--sm" type="button" data-resend>ส่งอีกครั้ง</button></p>
      </div>`;
      $('h1', card).focus();
      $('[data-resend]', card).addEventListener('click', async () => { const s = await resendVerify(email, redirect ? back : ''); toast('ส่งอีเมลยืนยันอีกครั้งแล้ว'); drawSent(s.devLink, !s.ok); });
    };
    drawSent(r.devLink, r.mail === 'failed');
  });
}

/* ── Forgot password (also the landing page of the e-mail link) ─────────── */
if (page === 'forgot') {
  const card = $('[data-forgot-card]');
  const token = params().get('token');
  const pwForm = (email) => {
    card.innerHTML = `<h1>ตั้งรหัสผ่านใหม่</h1><p class="lead">${esc(email)}</p><div data-reset-msg></div>
      <form class="form" data-reset-form novalidate>
        <div class="field"><label class="field__label" for="n-pw">รหัสผ่านใหม่</label><div class="pw-wrap"><input class="field__input" id="n-pw" name="password" type="password" autocomplete="new-password" required></div><div class="pw-meter" data-pw-meter aria-hidden="true"><span></span><span></span><span></span><span></span></div><span class="field__help" data-pw-label>อย่างน้อย 8 ตัวอักษร มีตัวอักษรภาษาอังกฤษและตัวเลข</span><span class="field__error">รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร มีตัวอักษรภาษาอังกฤษและตัวเลข</span></div>
        <div class="field"><label class="field__label" for="n-pw2">ยืนยันรหัสผ่านใหม่</label><div class="pw-wrap"><input class="field__input" id="n-pw2" name="password2" type="password" autocomplete="new-password" required></div><span class="field__error">รหัสผ่านทั้งสองช่องไม่ตรงกัน</span></div>
        <button class="btn btn--primary btn--lg btn--block" type="submit">บันทึกรหัสผ่านใหม่</button></form>`;
    const rf = $('[data-reset-form]', card);
    passwordToggles(card);
    liveClear(rf);
    strengthMeter(rf.elements.password, $('[data-pw-meter]', card), $('[data-pw-label]', card));
    rf.elements.password.focus();
    rf.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (!validate(rf, { password: (v) => passwordIssues(v).length === 0, password2: (v) => v.length > 0 && v === rf.elements.password.value })) return;
      const r = await resetPassword(token, rf.elements.password.value);
      if (!r.ok) { showServerErrors(rf, r, $('[data-reset-msg]', card)); return; }
      card.innerHTML = `<div class="auth-step"><div class="modal__icon modal__icon--ok">${icon('check-circle')}</div><h1 tabindex="-1">ตั้งรหัสผ่านใหม่เรียบร้อย</h1><p>กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่ (ทุกอุปกรณ์ที่เคยเข้าสู่ระบบไว้ถูกออกจากระบบแล้ว)</p><a class="btn btn--primary btn--lg" href="login.html">${icon('log-in')} เข้าสู่ระบบ</a></div>`;
      $('h1', card).focus();
    });
  };
  const askForm = () => {
    const form = $('[data-forgot-form]');
    if (!form) return;
    liveClear(form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!serverMode()) return;
      if (!validate(form, { email: emailOk })) return;
      const email = form.elements.email.value.trim();
      const r = await forgotPassword(email);
      if (!r.ok) { card.insertAdjacentHTML('afterbegin', note('warn', esc(r.error))); return; }
      // the same answer whether or not the account exists, so the page cannot be used to find members' e-mails
      card.innerHTML = `<div class="auth-step"><div class="modal__icon">${icon('mail')}</div><h1 tabindex="-1">ตรวจสอบอีเมลของท่าน</h1>
        <p>หากมีบัญชีที่ใช้อีเมล <strong>${esc(email)}</strong> ระบบได้ส่งลิงก์ตั้งรหัสผ่านใหม่ไปแล้ว ลิงก์ใช้ได้ 1 ชั่วโมง</p>
        ${devBox(r.devLink)}<p class="auth-alt"><a href="login.html">กลับไปหน้าเข้าสู่ระบบ</a></p></div>`;
      $('h1', card).focus();
    });
  };
  if (!serverMode()) { const box = document.createElement('div'); card.prepend(box); noServer(box); }
  else if (token) {
    const c = await checkReset(token);
    if (c.ok) pwForm(c.email);
    else { card.insertAdjacentHTML('afterbegin', note('warn', esc(c.error))); history.replaceState(null, '', 'forgot-password.html'); }
  }
  askForm();
}

/* ── Profile ────────────────────────────────────────────────────────────── */
if (page === 'profile') {
  const u = currentUser();
  if (!u) location.replace(`login.html?redirect=${encodeURIComponent('profile.html')}`);
  else {
    $('[data-hello]').textContent = `สวัสดี คุณ${u.firstName}`;
    const tabs = $$('[data-tab]');
    const show = (name) => {
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === name)));
      $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== name; });
      if (name === 'downloads') renderDownloads();
    };
    tabs.forEach((t) => t.addEventListener('click', () => { show(t.dataset.tab); history.replaceState(null, '', `#${t.dataset.tab}`); }));
    $('[data-profile-tabs]').addEventListener('keydown', (e) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0 || !['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const n = tabs[(i + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1) + tabs.length) % tabs.length];
      n.focus(); n.click();
    });

    const occ = ['นักเรียน / นักศึกษา', 'ครู / อาจารย์', 'นักวิชาการ / นักวิจัย', 'ข้าราชการ / เจ้าหน้าที่รัฐ', 'พนักงานบริษัท', 'ภาคประชาสังคม / องค์กรพัฒนาเอกชน', 'สื่อมวลชน', 'อื่น ๆ'];
    if (u.occupation && !occ.includes(u.occupation)) occ.push(u.occupation);
    $('[data-panel="info"]').innerHTML = `<h2 style="font-size:1.4rem">ข้อมูลส่วนตัว</h2><div data-info-msg></div>
      <form class="form" data-info-form novalidate>
        <div class="form-row">
          <div class="field"><label class="field__label" for="p-first">ชื่อ</label><input class="field__input" id="p-first" name="firstName" value="${esc(u.firstName)}" required><span class="field__error">กรุณากรอกชื่อ</span></div>
          <div class="field"><label class="field__label" for="p-last">นามสกุล</label><input class="field__input" id="p-last" name="lastName" value="${esc(u.lastName)}" required><span class="field__error">กรุณากรอกนามสกุล</span></div>
        </div>
        <div class="field"><label class="field__label" for="p-email">อีเมล</label><input class="field__input" id="p-email" value="${esc(u.email)}" readonly aria-describedby="p-email-help"><span class="field__help" id="p-email-help">หากต้องการเปลี่ยนอีเมล กรุณาติดต่อเจ้าหน้าที่</span></div>
        <div class="form-row">
          <div class="field"><label class="field__label" for="p-org">หน่วยงาน / สถานศึกษา</label><input class="field__input" id="p-org" name="org" value="${esc(u.org)}" required><span class="field__error">กรุณากรอกหน่วยงานหรือสถานศึกษา</span></div>
          <div class="field"><label class="field__label" for="p-occ">อาชีพ</label><select class="field__input" id="p-occ" name="occupation">${occ.map((o) => `<option ${o === u.occupation ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select><span class="field__error">กรุณาเลือกอาชีพ</span></div>
        </div>
        <div class="form-row">
          <div class="field"><label class="field__label" for="p-phone">เบอร์โทรศัพท์</label><input class="field__input" id="p-phone" name="phone" type="tel" value="${esc(u.phone || '')}"><span class="field__error">เบอร์โทรศัพท์ไม่ถูกต้อง</span></div>
          <div class="field"><label class="field__label" for="p-prov">จังหวัด</label><input class="field__input" id="p-prov" name="province" value="${esc(u.province || '')}"><span class="field__error">ชื่อจังหวัดยาวเกินไป</span></div>
        </div>
        <label class="check"><input type="checkbox" name="news" ${u.wantsNews ? 'checked' : ''}> <span>รับข่าวสารจากสถาบันฯ ทางอีเมล</span></label>
        <p class="muted" style="font-size:.9rem;margin:0">สมัครสมาชิกเมื่อ ${thDate(u.createdAt)}</p>
        <div><button class="btn btn--primary" type="submit">${icon('check')} บันทึกข้อมูล</button></div>
      </form>`;
    const inf = $('[data-info-form]');
    liveClear(inf);
    inf.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validate(inf, { firstName: (v) => v.trim(), lastName: (v) => v.trim(), org: (v) => v.trim() })) return;
      const f = inf.elements;
      const r = await updateProfile({ firstName: f.firstName.value.trim(), lastName: f.lastName.value.trim(), org: f.org.value.trim(), occupation: f.occupation.value, phone: f.phone.value.trim(), province: f.province.value.trim(), wantsNews: f.news.checked });
      if (!r.ok) { showServerErrors(inf, r, $('[data-info-msg]')); return; }
      renderMember();
      $('[data-hello]').textContent = `สวัสดี คุณ${r.user.firstName}`;
      toast('บันทึกข้อมูลเรียบร้อย');
    });

    $('[data-panel="password"]').innerHTML = `<h2 style="font-size:1.4rem">เปลี่ยนรหัสผ่าน</h2><div data-pw-msg></div>
      <form class="form" data-pw-form novalidate style="max-width:460px">
        <div class="field"><label class="field__label" for="c-old">รหัสผ่านปัจจุบัน</label><div class="pw-wrap"><input class="field__input" id="c-old" name="old" type="password" autocomplete="current-password" required></div><span class="field__error">กรุณากรอกรหัสผ่านปัจจุบัน</span></div>
        <div class="field"><label class="field__label" for="c-new">รหัสผ่านใหม่</label><div class="pw-wrap"><input class="field__input" id="c-new" name="password" type="password" autocomplete="new-password" required></div><div class="pw-meter" data-pw-meter aria-hidden="true"><span></span><span></span><span></span><span></span></div><span class="field__help" data-pw-label>อย่างน้อย 8 ตัวอักษร มีตัวอักษรภาษาอังกฤษและตัวเลข</span><span class="field__error">รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร มีตัวอักษรภาษาอังกฤษและตัวเลข</span></div>
        <div class="field"><label class="field__label" for="c-new2">ยืนยันรหัสผ่านใหม่</label><div class="pw-wrap"><input class="field__input" id="c-new2" name="password2" type="password" autocomplete="new-password" required></div><span class="field__error">รหัสผ่านทั้งสองช่องไม่ตรงกัน</span></div>
        <p class="muted" style="font-size:.9rem;margin:0">เมื่อเปลี่ยนแล้ว อุปกรณ์อื่นที่เข้าสู่ระบบไว้จะถูกออกจากระบบ</p>
        <div><button class="btn btn--primary" type="submit">${icon('key')} เปลี่ยนรหัสผ่าน</button></div>
      </form>`;
    const pf = $('[data-pw-form]');
    passwordToggles(pf);
    liveClear(pf);
    strengthMeter(pf.elements.password, $('[data-pw-meter]', pf), $('[data-pw-label]', pf));
    pf.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validate(pf, { old: (v) => v.length > 0, password: (v) => passwordIssues(v).length === 0, password2: (v) => v.length > 0 && v === pf.elements.password.value })) return;
      const r = await changePassword(pf.elements.old.value, pf.elements.password.value);
      if (!r.ok) { showServerErrors(pf, r, $('[data-pw-msg]')); return; }
      pf.reset();
      $('[data-pw-meter]', pf).dataset.level = '0';
      toast('เปลี่ยนรหัสผ่านเรียบร้อย');
    });

    async function renderDownloads() {
      const panel = $('[data-panel="downloads"]');
      panel.innerHTML = '<h2 style="font-size:1.4rem">ประวัติการดาวน์โหลด</h2><p class="muted">กำลังโหลด…</p>';
      const list = await myDownloads();
      panel.innerHTML = `<h2 style="font-size:1.4rem">ประวัติการดาวน์โหลด</h2>
        ${list.length ? `<div class="table-wrap"><table class="table"><caption class="sr-only">ประวัติการดาวน์โหลดของท่าน</caption>
          <thead><tr><th scope="col">วันที่</th><th scope="col">เอกสาร</th><th scope="col"><span class="sr-only">ดาวน์โหลดอีกครั้ง</span></th></tr></thead>
          <tbody>${list.map((d) => `<tr><td style="white-space:nowrap">${thDate(d.at)}<br><small class="muted">${new Date(d.at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น.</small></td>
            <td>${d.item_id ? `<a href="content.html?id=${esc(d.item_id)}">${esc(d.title)}</a>` : esc(d.title)}</td>
            <td><a class="btn btn--outline btn--sm" href="${esc(d.url)}" data-download data-id="${esc(d.item_id || '')}">${icon('download')} อีกครั้ง</a></td></tr>`).join('')}</tbody></table></div>`
          : `<div class="empty">${icon('download')}<p>ยังไม่มีประวัติการดาวน์โหลด</p><a class="btn btn--primary" href="publications.html">ดูสิ่งพิมพ์</a></div>`}`;
    }
    show(location.hash === '#downloads' ? 'downloads' : location.hash === '#password' ? 'password' : 'info');
  }
}
