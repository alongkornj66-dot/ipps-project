// Member pages (prototype): login.html, register.html, forgot-password.html, profile.html
// REQ-AUTH-01 register + e-mail verification, REQ-AUTH-02 login + forgot password, REQ-AUTH-03 profile & download history,
// REQ-DL-02 return to the page the visitor came from.
import { renderMember } from '../shell.js';
import { $, $$, esc, icon, params, thDate } from '../core.js';
import { openModal, toast } from '../ui.js';
import { validate, setError, liveClear, passwordToggles, strengthMeter } from '../forms.js';
import {
  currentUser, login, register, verify, updateProfile, changePassword, resetPassword, userExists,
  passwordIssues, safeRedirect, downloadsOf,
} from '../auth.js';

const page = document.body.dataset.page;
const redirect = params().get('redirect');
const back = safeRedirect(redirect, 'index.html');
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim());
const note = (type, html) => `<div class="notice ${type === 'warn' ? 'notice--warn' : ''}" role="${type === 'warn' ? 'alert' : 'status'}" style="margin-bottom:16px">${icon(type === 'warn' ? 'alert' : type === 'ok' ? 'check-circle' : 'info')}<p>${html}</p></div>`;
const PROTO = '<div class="notice" style="margin:16px 0;text-align:left">' + icon('info') + '<p><strong>ต้นแบบ:</strong> ระบบจริงจะส่งอีเมลจริง ปุ่มด้านล่างใช้จำลองการกดลิงก์ในอีเมลเพื่อทดสอบขั้นตอน</p></div>';
passwordToggles();

function verifyDialog(email) {
  openModal({
    title: 'ส่งอีเมลยืนยันอีกครั้งแล้ว', iconName: 'mail',
    body: `<p class="center">กรุณาตรวจสอบกล่องอีเมล <strong>${esc(email)}</strong> แล้วกดลิงก์ยืนยัน</p>${PROTO}`,
    actions: [{ label: 'จำลองการกดลิงก์ยืนยัน', onClick: () => { verify(email); toast('ยืนยันอีเมลเรียบร้อย กรุณาเข้าสู่ระบบ'); $('[data-login-msg]') && ($('[data-login-msg]').innerHTML = note('ok', 'ยืนยันอีเมลเรียบร้อยแล้ว กรุณาเข้าสู่ระบบอีกครั้ง')); } }, { label: 'ปิด', cls: 'btn--outline' }],
  });
}

/* ── Login ──────────────────────────────────────────────────────────────── */
if (page === 'login') {
  if (currentUser()) location.replace(back);
  const form = $('[data-login-form]');
  const msg = $('[data-login-msg]');
  liveClear(form);
  if (redirect) {
    $('[data-register-link]').href = `register.html?redirect=${encodeURIComponent(redirect)}`;
    msg.innerHTML = note('info', 'กรุณาเข้าสู่ระบบก่อนดาวน์โหลด เมื่อเข้าสู่ระบบแล้วระบบจะพากลับไปยังหน้าเดิมโดยอัตโนมัติ');
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate(form, { email: emailOk, password: (v) => v.length > 0 })) return;
    const r = await login(form.elements.email.value, form.elements.password.value, form.elements.remember.checked);
    if (!r.ok) {
      msg.innerHTML = note('warn', esc(r.error) + (r.code === 'unverified' ? ' <button class="btn btn--sm btn--outline" type="button" data-resend>ส่งอีเมลยืนยันอีกครั้ง</button>' : ''));
      $('[data-resend]', msg)?.addEventListener('click', () => verifyDialog(form.elements.email.value.trim()));
      return;
    }
    renderMember();
    toast(`ยินดีต้อนรับ คุณ${r.user.firstName}`);
    setTimeout(() => location.replace(back), 500); // REQ-DL-02
  });
}

/* ── Register ───────────────────────────────────────────────────────────── */
if (page === 'register') {
  if (currentUser()) location.replace(back);
  const form = $('[data-register-form]');
  if (redirect) $('[data-login-link]').href = `login.html?redirect=${encodeURIComponent(redirect)}`;
  liveClear(form);
  strengthMeter(form.elements.password, $('[data-pw-meter]'), $('[data-pw-label]'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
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
    const email = f.email.value.trim();
    const password = f.password.value;
    const r = await register({ firstName: f.firstName.value, lastName: f.lastName.value, email, password, org: f.org.value, occupation: f.occupation.value, phone: f.phone.value, province: f.province.value });
    if (!r.ok) { setError(form, r.field, r.error); return; }
    const card = $('[data-register]');
    card.innerHTML = `<div class="auth-step">
        <div class="modal__icon">${icon('mail')}</div>
        <h1>ตรวจสอบอีเมลของท่าน</h1>
        <p>เราได้ส่งลิงก์ยืนยันตัวตนไปที่ <strong>${esc(email)}</strong><br>กรุณากดลิงก์ในอีเมลภายใน 24 ชั่วโมงเพื่อเปิดใช้งานบัญชี</p>
        ${PROTO}
        <button class="btn btn--primary btn--lg" type="button" data-sim-verify>${icon('check-circle')} จำลองการกดลิงก์ยืนยันในอีเมล</button>
        <p class="auth-alt">ไม่ได้รับอีเมล? ตรวจสอบโฟลเดอร์จดหมายขยะ หรือ <button class="btn btn--ghost btn--sm" type="button" data-resend>ส่งอีกครั้ง</button></p>
      </div>`;
    card.querySelector('h1').setAttribute('tabindex', '-1');
    card.querySelector('h1').focus();
    $('[data-resend]', card).addEventListener('click', () => toast('ส่งอีเมลยืนยันอีกครั้งแล้ว'));
    $('[data-sim-verify]', card).addEventListener('click', async () => {
      verify(email);
      await login(email, password, false);
      renderMember();
      card.innerHTML = `<div class="auth-step">
          <div class="modal__icon modal__icon--ok">${icon('check-circle')}</div>
          <h1>ยืนยันอีเมลเรียบร้อย</h1>
          <p>ยินดีต้อนรับสู่สมาชิกสถาบันนโยบายศึกษา ท่านดาวน์โหลดเอกสารและสื่อการศึกษาได้แล้ว</p>
          <a class="btn btn--primary btn--lg" href="${esc(back)}">${redirect ? 'กลับไปหน้าที่ดูอยู่' : 'ไปหน้าแรก'} ${icon('arrow-right')}</a>
          <p class="auth-alt"><a href="profile.html">ดูโปรไฟล์สมาชิก</a></p>
        </div>`;
      if (redirect) setTimeout(() => location.replace(back), 2500);
    });
  });
}

/* ── Forgot password ────────────────────────────────────────────────────── */
if (page === 'forgot') {
  const card = $('[data-forgot-card]');
  const form = $('[data-forgot-form]');
  liveClear(form);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate(form, { email: emailOk })) return;
    const email = form.elements.email.value.trim();
    // Same answer whether or not the account exists, so the page cannot be used to find members' e-mails
    card.innerHTML = `<div class="auth-step"><div class="modal__icon">${icon('mail')}</div><h1>ตรวจสอบอีเมลของท่าน</h1>
      <p>หากมีบัญชีที่ใช้อีเมล <strong>${esc(email)}</strong> ระบบได้ส่งลิงก์ตั้งรหัสผ่านใหม่ไปแล้ว ลิงก์ใช้ได้ 1 ชั่วโมง</p>
      ${PROTO}${userExists(email) ? `<button class="btn btn--primary btn--lg" type="button" data-sim-reset>${icon('key')} จำลองการกดลิงก์ในอีเมล</button>` : '<p class="muted">(ต้นแบบ: ไม่พบบัญชีนี้ในเบราว์เซอร์เครื่องนี้)</p>'}
      <p class="auth-alt"><a href="login.html">กลับไปหน้าเข้าสู่ระบบ</a></p></div>`;
    $('[data-sim-reset]', card)?.addEventListener('click', () => {
      card.innerHTML = `<h1>ตั้งรหัสผ่านใหม่</h1><p class="lead">${esc(email)}</p>
        <form class="form" data-reset-form novalidate>
          <div class="field"><label class="field__label" for="n-pw">รหัสผ่านใหม่</label><div class="pw-wrap"><input class="field__input" id="n-pw" name="password" type="password" autocomplete="new-password" required></div><div class="pw-meter" data-pw-meter aria-hidden="true"><span></span><span></span><span></span><span></span></div><span class="field__help" data-pw-label>อย่างน้อย 8 ตัวอักษร มีตัวอักษรภาษาอังกฤษและตัวเลข</span><span class="field__error">รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร มีตัวอักษรภาษาอังกฤษและตัวเลข</span></div>
          <div class="field"><label class="field__label" for="n-pw2">ยืนยันรหัสผ่านใหม่</label><div class="pw-wrap"><input class="field__input" id="n-pw2" name="password2" type="password" autocomplete="new-password" required></div><span class="field__error">รหัสผ่านทั้งสองช่องไม่ตรงกัน</span></div>
          <button class="btn btn--primary btn--lg btn--block" type="submit">บันทึกรหัสผ่านใหม่</button></form>`;
      const rf = $('[data-reset-form]', card);
      passwordToggles(card);
      liveClear(rf);
      strengthMeter(rf.elements.password, $('[data-pw-meter]', card), $('[data-pw-label]', card));
      rf.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (!validate(rf, { password: (v) => passwordIssues(v).length === 0, password2: (v) => v.length > 0 && v === rf.elements.password.value })) return;
        await resetPassword(email, rf.elements.password.value);
        card.innerHTML = `<div class="auth-step"><div class="modal__icon modal__icon--ok">${icon('check-circle')}</div><h1>ตั้งรหัสผ่านใหม่เรียบร้อย</h1><p>กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่</p><a class="btn btn--primary btn--lg" href="login.html">${icon('log-in')} เข้าสู่ระบบ</a></div>`;
      });
    });
  });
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
    $('[data-panel="info"]').innerHTML = `<h2 style="font-size:1.4rem">ข้อมูลส่วนตัว</h2>
      <form class="form" data-info-form novalidate>
        <div class="form-row">
          <div class="field"><label class="field__label" for="p-first">ชื่อ</label><input class="field__input" id="p-first" name="firstName" value="${esc(u.firstName)}" required><span class="field__error">กรุณากรอกชื่อ</span></div>
          <div class="field"><label class="field__label" for="p-last">นามสกุล</label><input class="field__input" id="p-last" name="lastName" value="${esc(u.lastName)}" required><span class="field__error">กรุณากรอกนามสกุล</span></div>
        </div>
        <div class="field"><label class="field__label" for="p-email">อีเมล</label><input class="field__input" id="p-email" value="${esc(u.email)}" readonly aria-describedby="p-email-help"><span class="field__help" id="p-email-help">หากต้องการเปลี่ยนอีเมล กรุณาติดต่อเจ้าหน้าที่</span></div>
        <div class="form-row">
          <div class="field"><label class="field__label" for="p-org">หน่วยงาน / สถานศึกษา</label><input class="field__input" id="p-org" name="org" value="${esc(u.org)}" required><span class="field__error">กรุณากรอกหน่วยงานหรือสถานศึกษา</span></div>
          <div class="field"><label class="field__label" for="p-occ">อาชีพ</label><select class="field__input" id="p-occ" name="occupation">${occ.map((o) => `<option ${o === u.occupation ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>
        </div>
        <div class="form-row">
          <div class="field"><label class="field__label" for="p-phone">เบอร์โทรศัพท์</label><input class="field__input" id="p-phone" name="phone" type="tel" value="${esc(u.phone || '')}"></div>
          <div class="field"><label class="field__label" for="p-prov">จังหวัด</label><input class="field__input" id="p-prov" name="province" value="${esc(u.province || '')}"></div>
        </div>
        <p class="muted" style="font-size:.9rem;margin:0">สมัครสมาชิกเมื่อ ${thDate(u.createdAt)}</p>
        <div><button class="btn btn--primary" type="submit">${icon('check')} บันทึกข้อมูล</button></div>
      </form>`;
    const inf = $('[data-info-form]');
    liveClear(inf);
    inf.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validate(inf, { firstName: (v) => v.trim(), lastName: (v) => v.trim(), org: (v) => v.trim() })) return;
      const f = inf.elements;
      updateProfile(u.email, { firstName: f.firstName.value.trim(), lastName: f.lastName.value.trim(), org: f.org.value.trim(), occupation: f.occupation.value, phone: f.phone.value.trim(), province: f.province.value.trim() });
      renderMember();
      $('[data-hello]').textContent = `สวัสดี คุณ${f.firstName.value.trim()}`;
      toast('บันทึกข้อมูลเรียบร้อย');
    });

    $('[data-panel="password"]').innerHTML = `<h2 style="font-size:1.4rem">เปลี่ยนรหัสผ่าน</h2>
      <form class="form" data-pw-form novalidate style="max-width:460px">
        <div class="field"><label class="field__label" for="c-old">รหัสผ่านปัจจุบัน</label><div class="pw-wrap"><input class="field__input" id="c-old" name="old" type="password" autocomplete="current-password" required></div><span class="field__error">กรุณากรอกรหัสผ่านปัจจุบัน</span></div>
        <div class="field"><label class="field__label" for="c-new">รหัสผ่านใหม่</label><div class="pw-wrap"><input class="field__input" id="c-new" name="password" type="password" autocomplete="new-password" required></div><div class="pw-meter" data-pw-meter aria-hidden="true"><span></span><span></span><span></span><span></span></div><span class="field__help" data-pw-label>อย่างน้อย 8 ตัวอักษร มีตัวอักษรภาษาอังกฤษและตัวเลข</span><span class="field__error">รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร มีตัวอักษรภาษาอังกฤษและตัวเลข</span></div>
        <div class="field"><label class="field__label" for="c-new2">ยืนยันรหัสผ่านใหม่</label><div class="pw-wrap"><input class="field__input" id="c-new2" name="password2" type="password" autocomplete="new-password" required></div><span class="field__error">รหัสผ่านทั้งสองช่องไม่ตรงกัน</span></div>
        <div><button class="btn btn--primary" type="submit">${icon('key')} เปลี่ยนรหัสผ่าน</button></div>
      </form>`;
    const pf = $('[data-pw-form]');
    passwordToggles(pf);
    liveClear(pf);
    strengthMeter(pf.elements.password, $('[data-pw-meter]', pf), $('[data-pw-label]', pf));
    pf.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validate(pf, { old: (v) => v.length > 0, password: (v) => passwordIssues(v).length === 0, password2: (v) => v.length > 0 && v === pf.elements.password.value })) return;
      const r = await changePassword(u.email, pf.elements.old.value, pf.elements.password.value);
      if (!r.ok) { setError(pf, 'old', r.error); return; }
      pf.reset();
      $('[data-pw-meter]', pf).dataset.level = '0';
      toast('เปลี่ยนรหัสผ่านเรียบร้อย');
    });

    function renderDownloads() {
      const list = downloadsOf(u.email);
      $('[data-panel="downloads"]').innerHTML = `<h2 style="font-size:1.4rem">ประวัติการดาวน์โหลด</h2>
        ${list.length ? `<div class="table-wrap"><table class="table"><caption class="sr-only">ประวัติการดาวน์โหลดของท่าน</caption>
          <thead><tr><th scope="col">วันที่</th><th scope="col">เอกสาร</th><th scope="col">ไฟล์</th><th scope="col"><span class="sr-only">ดาวน์โหลดอีกครั้ง</span></th></tr></thead>
          <tbody>${list.map((d) => `<tr><td style="white-space:nowrap">${thDate(d.at)}<br><small class="muted">${new Date(d.at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น.</small></td>
            <td>${d.id && d.id.startsWith('n') ? `<a href="content.html?id=${esc(d.id)}">${esc(d.title || d.file)}</a>` : esc(d.title || d.file)}</td>
            <td><small>${esc(d.file)}</small></td>
            <td><a class="btn btn--outline btn--sm" href="${esc(d.url)}" data-download data-title="${esc(d.title)}" data-id="${esc(d.id)}">${icon('download')} อีกครั้ง</a></td></tr>`).join('')}</tbody></table></div>`
          : `<div class="empty">${icon('download')}<p>ยังไม่มีประวัติการดาวน์โหลด</p><a class="btn btn--primary" href="publications.html">ดูสิ่งพิมพ์</a></div>`}`;
    }
    show(location.hash === '#downloads' ? 'downloads' : location.hash === '#password' ? 'password' : 'info');
  }
}
