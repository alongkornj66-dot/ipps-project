// contact.html — REQ-CONT-01: contact details, map, message form with spam protection
import '../shell.js';
import { CONFIG } from '../config.js';
import { $, esc, icon } from '../core.js';
import { openModal } from '../ui.js';
import { validate, setError } from '../forms.js';

const c = CONFIG.contact;
$('[data-contact-list]').innerHTML = `
  <li><span class="ic-wrap">${icon('map-pin')}</span><span><strong>${esc(c.nameTh)}</strong>${esc(c.addressTh)}</span></li>
  <li lang="en"><span class="ic-wrap">${icon('globe')}</span><span><strong>${esc(c.nameEn)}</strong>${esc(c.addressEn)}</span></li>
  <li><span class="ic-wrap">${icon('phone')}</span><span><strong>โทรศัพท์</strong><a href="tel:${esc(c.phoneHref)}">${esc(c.phone)}</a></span></li>
  <li><span class="ic-wrap">${icon('mail')}</span><span><strong>อีเมล</strong>${c.emails.map((m) => `<a href="mailto:${esc(m)}">${esc(m)}</a>`).join('<br>')}</span></li>`;

// Map (Google Maps)
$('[data-contact-map]').innerHTML = `<iframe src="https://www.google.com/maps?q=${encodeURIComponent(c.mapQuery)}&output=embed" title="แผนที่ไปสถาบันนโยบายศึกษา" loading="lazy"></iframe>`;

// reCAPTCHA: real widget when a site key is configured, otherwise a visible placeholder for developers
const cap = $('[data-captcha]');
if (CONFIG.recaptchaSiteKey) {
  cap.innerHTML = `<div class="g-recaptcha" data-sitekey="${esc(CONFIG.recaptchaSiteKey)}"></div>`;
  const s = document.createElement('script');
  s.src = 'https://www.google.com/recaptcha/api.js?hl=th';
  s.async = true;
  document.head.append(s);
} else {
  cap.innerHTML = `<div class="captcha-box">${icon('lock')}<span>พื้นที่สำหรับ reCAPTCHA ป้องกันข้อความขยะ — ใส่ <code>recaptchaSiteKey</code> ใน assets/js/config.js เมื่อขึ้นระบบจริง</span></div>`;
}

const form = $('[data-contact-form]');
const msg = form.elements.message;
msg.addEventListener('input', () => { $('[data-msg-count]').textContent = msg.value.length; });
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ok = validate(form, {
    name: (v) => v.trim().length >= 2,
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
    topic: (v) => !!v,
    message: (v) => v.trim().length >= 10,
  });
  if (!ok) return;
  if (CONFIG.recaptchaSiteKey && window.grecaptcha && !window.grecaptcha.getResponse()) {
    openModal({ title: 'กรุณายืนยันตัวตน', iconName: 'alert', body: '<p class="center">กรุณาทำเครื่องหมาย "ฉันไม่ใช่โปรแกรมอัตโนมัติ" ก่อนส่งข้อความ</p>', actions: [{ label: 'ตกลง' }] });
    return;
  }
  // REQ-ADM-01: the message goes to the inbox of the back office
  const btn = form.querySelector('[type=submit]');
  btn.disabled = true;
  const r = await sendMessage({
    kind: 'contact', name: form.elements.name.value.trim(), email: form.elements.email.value.trim(), phone: form.elements.phone.value.trim(),
    subject: form.elements.topic.value, body: msg.value.trim(), website: form.elements.website?.value || '',
    recaptcha: window.grecaptcha?.getResponse?.() || '',
  });
  btn.disabled = false;
  if (!r.ok) {
    for (const d of r.errors) setError(form, { body: 'message', subject: 'topic' }[d.field] || d.field, d.message);
    window.grecaptcha?.reset?.();
    if (!r.errors.length) openModal({ title: 'ส่งข้อความไม่สำเร็จ', iconName: 'alert', body: `<p class="center">${esc(r.error)}</p><p class="center muted">หรือติดต่อทางอีเมล ${c.emails.map((m) => `<a href="mailto:${esc(m)}">${esc(m)}</a>`).join(' ')}</p>`, actions: [{ label: 'ตกลง' }] });
    return;
  }
  form.reset();
  window.grecaptcha?.reset?.();
  $('[data-msg-count]').textContent = '0';
  openModal({ title: 'ส่งข้อความเรียบร้อย', iconName: 'check-circle', iconType: 'ok', body: '<p class="center">ขอบคุณที่ติดต่อสถาบันนโยบายศึกษา เจ้าหน้าที่จะติดต่อกลับทางอีเมลโดยเร็ว</p>', actions: [{ label: 'กลับหน้าแรก', href: 'index.html' }, { label: 'ปิด', cls: 'btn--outline' }] });
});

// to the server; without the server (plain file hosting) there is nowhere to send it
async function sendMessage(body) {
  try {
    const res = await fetch('api/v1/messages', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' }, body: JSON.stringify(body) });
    if (!(res.headers.get('content-type') || '').includes('json')) return { ok: false, errors: [], error: 'ส่งข้อความผ่านเว็บไม่ได้ในขณะนี้ กรุณาติดต่อทางอีเมลหรือโทรศัพท์' };
    const j = await res.json();
    return res.ok ? { ok: true } : { ok: false, errors: j.error?.details || [], error: j.error?.message || 'ส่งข้อความไม่สำเร็จ' };
  } catch { return { ok: false, errors: [], error: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่อีกครั้ง' }; }
}
