// Members (REQ-AUTH-01…03, REQ-DL-01…03). Accounts, sessions, e-mail links and the download history live on the
// server (server/members.mjs); this file only talks to /api/v1/members… and /api/v1/download.
// Without the server (plain file hosting, npm run preview) there is no member system: downloads open directly and
// the member pages say that they need the server.
import { esc } from './core.js';
import { openModal } from './ui.js';

let me = null;          // the logged-in member (server shape, snake_case)
let online = false;     // the API answered
let locked = new Set(); // files that need a member login (sent to guests)

async function call(path, { method = 'GET', body } = {}) {
  let r;
  try {
    r = await fetch(`api/v1/${path}`, {
      method, cache: 'no-store', credentials: 'same-origin',
      headers: { 'X-Requested-With': 'fetch', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch { return { ok: false, status: 0, error: { message: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่' } }; }
  if (r.status === 204) return { ok: true, status: 204 };
  if (!(r.headers.get('content-type') || '').includes('application/json')) return { ok: false, status: r.status, error: { code: 'no_api', message: 'ระบบสมาชิกใช้งานได้เมื่อเปิดเว็บผ่านเซิร์ฟเวอร์ของเว็บไซต์' } };
  const j = await r.json();
  return r.ok ? { ok: true, status: r.status, data: j.data, meta: j.meta } : { ok: false, status: r.status, error: j.error || {} };
}

// every page waits for this before it shows member things (header button, download notes)
export const ready = (async () => {
  const r = await call('members/me');
  if (!r.ok) return;
  online = true;
  me = r.data;
  locked = new Set(r.meta?.locked || []);
})();
export const serverMode = () => online;

// the member as the pages use it (camelCase)
const toUser = (m) => m && { id: m.id, email: m.email, firstName: m.first_name, lastName: m.last_name, org: m.org, occupation: m.occupation,
  phone: m.phone, province: m.province, wantsNews: m.wants_news, createdAt: m.created_at, status: m.status };
export const currentUser = () => toUser(me);
// a file only members may download or read (the server checks it again)
export const isLocked = (url) => !me && locked.has(String(url || '').replace(/^\/+/, ''));

const fail = (r) => ({ ok: false, code: r.error?.code || '', error: r.error?.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่', errors: r.error?.details || [] });

export async function register(f) {
  const r = await call('members', { method: 'POST', body: {
    first_name: f.firstName, last_name: f.lastName, email: f.email, password: f.password, org: f.org, occupation: f.occupation,
    phone: f.phone, province: f.province, wants_news: !!f.wantsNews, redirect: f.redirect || '',
  } });
  return r.ok ? { ok: true, email: r.data.email, mail: r.data.mail, devLink: r.data.dev_link } : fail(r);
}
export async function verify(token) {
  const r = await call('members/verify', { method: 'POST', body: { token } });
  if (!r.ok) return fail(r);
  me = r.data;
  return { ok: true, user: toUser(me) };
}
export async function resendVerify(email, redirect = '') {
  const r = await call('members/verify/resend', { method: 'POST', body: { email, redirect } });
  return r.ok ? { ok: true, devLink: r.data.dev_link } : fail(r);
}
export async function login(email, password, remember) {
  const r = await call('members/login', { method: 'POST', body: { email, password, remember: !!remember } });
  if (!r.ok) return fail(r);
  me = r.data;
  return { ok: true, user: toUser(me) };
}
export async function logout() {
  await call('members/logout', { method: 'POST' });
  me = null;
  const r = await call('members/me'); // a guest again: which files need a login
  locked = new Set(r.meta?.locked || []);
}
export async function updateProfile(f) {
  const r = await call('members/me', { method: 'PATCH', body: { first_name: f.firstName, last_name: f.lastName, org: f.org, occupation: f.occupation, phone: f.phone, province: f.province, wants_news: !!f.wantsNews } });
  if (!r.ok) return fail(r);
  me = r.data;
  return { ok: true, user: toUser(me) };
}
export async function changePassword(oldPw, newPw) {
  const r = await call('members/me/password', { method: 'PATCH', body: { current_password: oldPw, new_password: newPw } });
  return r.ok ? { ok: true } : fail(r);
}
export async function forgotPassword(email) {
  const r = await call('members/password/forgot', { method: 'POST', body: { email } });
  return r.ok ? { ok: true, devLink: r.data.dev_link } : fail(r);
}
export async function checkReset(token) {
  const r = await call('members/password/check', { method: 'POST', body: { token } });
  return r.ok ? { ok: true, email: r.data.email } : fail(r);
}
export async function resetPassword(token, password) {
  const r = await call('members/password/reset', { method: 'POST', body: { token, password } });
  return r.ok ? { ok: true } : fail(r);
}
export async function myDownloads() {
  const r = await call('members/me/downloads');
  return r.ok ? r.data : [];
}

export function passwordIssues(pw) {
  const out = [];
  if (pw.length < 8) out.push('อย่างน้อย 8 ตัวอักษร');
  if (!/[A-Za-z]/.test(pw)) out.push('มีตัวอักษรภาษาอังกฤษ');
  if (!/\d/.test(pw)) out.push('มีตัวเลข');
  return out;
}
export function passwordLevel(pw) {
  let n = 0;
  if (pw.length >= 8) n++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) n++;
  if (/\d/.test(pw)) n++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) n++;
  return pw ? Math.max(1, n) : 0;
}

// Only allow redirects back into this site (no open redirect) — REQ-DL-02
export function safeRedirect(url, fallback = 'index.html') {
  if (!url) return fallback;
  try {
    const u = new URL(url, location.href);
    if (u.origin !== location.origin) return fallback;
    if (/\/(login|register|forgot-password)\.html$/.test(u.pathname)) return fallback;
    return u.pathname + u.search + u.hash;
  } catch { return fallback; }
}
const here = () => location.pathname + location.search + location.hash;

// REQ-DL-01: pop-up asking guests to log in or register
export function askToLogin(message = 'ไฟล์นี้สำหรับสมาชิก กรุณาเข้าสู่ระบบหรือสมัครสมาชิก (ฟรี) ก่อนดาวน์โหลด', back = here()) {
  const to = encodeURIComponent(back);
  openModal({
    title: 'กรุณาเข้าสู่ระบบ',
    iconName: 'lock',
    body: `<p class="center">${esc(message)}</p><p class="center muted" style="font-size:.92rem">เมื่อเข้าสู่ระบบแล้ว ระบบจะพากลับมาที่หน้านี้ให้ทำต่อได้ทันที</p>`,
    actions: [
      { label: 'เข้าสู่ระบบ', icon: 'log-in', href: `login.html?redirect=${to}`, cls: 'btn--primary' },
      { label: 'สมัครสมาชิก', icon: 'user-plus', href: `register.html?redirect=${to}`, cls: 'btn--outline' },
    ],
  });
}

// Every download button: <a href="uploads/…pdf" data-download data-id="item id">. Through the server the file is
// checked (members only), counted (REQ-DL-03) and saved under its title instead of the stored file name.
export function download({ url, id = '' }) {
  if (isLocked(url)) { askToLogin(); return false; }
  const a = document.createElement('a');
  if (online) {
    a.href = `api/v1/download?url=${encodeURIComponent(url)}${id ? `&item=${encodeURIComponent(id)}` : ''}`;
    if (/^https?:/i.test(url)) { a.target = '_blank'; a.rel = 'noopener'; } // a file that is still on the old site
  } else {
    a.href = url;
    a.download = decodeURIComponent(url.split('/').pop() || 'file');
  }
  document.body.append(a);
  a.click();
  a.remove();
  return true;
}
