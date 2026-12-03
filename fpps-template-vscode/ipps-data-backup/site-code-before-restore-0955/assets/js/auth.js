// Member system — FRONT-END PROTOTYPE ONLY (REQ-AUTH-01…03, REQ-DL-01…03).
// Accounts live in this browser's localStorage so the pages can be clicked through end-to-end.
// The real system must do all of this on the server: hashed passwords, real verification e-mails,
// sessions checked server-side and signed download links (NFR-SEC-02, NFR-SEC-03).
import { store, session, esc } from './core.js';
import { openModal } from './ui.js';
import { CONFIG } from './config.js';

const USERS = 'users';
const SESSION = 'session';

async function hash(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ipps-demo:' + text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return 'plain:' + btoa(unescape(encodeURIComponent(text)));
  }
}
const users = () => store.get(USERS, {});
const saveUsers = (u) => store.set(USERS, u);
const norm = (email) => String(email || '').trim().toLowerCase();

export function currentUser() {
  const s = store.get(SESSION) || session.get(SESSION);
  if (!s) return null;
  const u = users()[s.email];
  return u && u.verified ? u : null;
}

export async function register(form) {
  const email = norm(form.email);
  const all = users();
  if (all[email]) return { ok: false, field: 'email', error: 'อีเมลนี้สมัครสมาชิกไว้แล้ว' };
  all[email] = {
    email, firstName: form.firstName.trim(), lastName: form.lastName.trim(), org: form.org.trim(), occupation: form.occupation,
    phone: (form.phone || '').trim(), province: form.province || '', pass: await hash(form.password),
    verified: false, createdAt: new Date().toISOString(),
  };
  saveUsers(all);
  return { ok: true, email };
}

export function verify(email) {
  const all = users();
  const u = all[norm(email)];
  if (!u) return false;
  u.verified = true;
  saveUsers(all);
  return true;
}

export async function login(email, password, remember) {
  const u = users()[norm(email)];
  if (!u || u.pass !== (await hash(password))) return { ok: false, error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' };
  if (!u.verified) return { ok: false, code: 'unverified', error: 'บัญชียังไม่ได้ยืนยันอีเมล กรุณากดลิงก์ยืนยันในอีเมลที่ได้รับ' };
  const s = { email: u.email, at: Date.now() };
  if (remember) store.set(SESSION, s); else { store.del(SESSION); session.set(SESSION, s); }
  return { ok: true, user: u };
}

export function logout() { store.del(SESSION); session.del(SESSION); }

export function updateProfile(email, fields) {
  const all = users();
  const u = all[norm(email)];
  if (!u) return false;
  Object.assign(u, fields);
  saveUsers(all);
  return true;
}

export async function changePassword(email, oldPw, newPw) {
  const all = users();
  const u = all[norm(email)];
  if (!u || u.pass !== (await hash(oldPw))) return { ok: false, error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' };
  u.pass = await hash(newPw);
  saveUsers(all);
  return { ok: true };
}

export async function resetPassword(email, newPw) {
  const all = users();
  const u = all[norm(email)];
  if (!u) return false;
  u.pass = await hash(newPw);
  saveUsers(all);
  return true;
}
export const userExists = (email) => !!users()[norm(email)];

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
export function askToLogin(message = 'ไฟล์นี้สำหรับสมาชิก กรุณาเข้าสู่ระบบหรือสมัครสมาชิก (ฟรี) ก่อนดาวน์โหลด') {
  const back = encodeURIComponent(here());
  openModal({
    title: 'กรุณาเข้าสู่ระบบ',
    iconName: 'lock',
    body: `<p class="center">${esc(message)}</p><p class="center muted" style="font-size:.92rem">เมื่อเข้าสู่ระบบแล้ว ระบบจะพากลับมาที่หน้านี้ให้ดาวน์โหลดได้ทันที</p>`,
    actions: [
      { label: 'เข้าสู่ระบบ', icon: 'log-in', href: `login.html?redirect=${back}`, cls: 'btn--primary' },
      { label: 'สมัครสมาชิก', icon: 'user-plus', href: `register.html?redirect=${back}`, cls: 'btn--outline' },
    ],
  });
}

// REQ-DL-03: download history per member
export function logDownload(entry) {
  const u = currentUser();
  if (!u) return;
  const key = 'downloads:' + u.email;
  const list = store.get(key, []);
  list.unshift({ ...entry, at: new Date().toISOString() });
  store.set(key, list.slice(0, 500));
}
export const downloadsOf = (email) => store.get('downloads:' + norm(email), []);

// Click handler for every download button: <a href="file.pdf" data-download data-title="..." data-gated="true">
export function download({ url, title = '', id = '', gated = CONFIG.gatedDownloads }) {
  if (gated && !currentUser()) { askToLogin(); return false; }
  const a = document.createElement('a');
  a.href = url;
  a.download = decodeURIComponent(url.split('/').pop() || 'file');
  document.body.append(a);
  a.click();
  a.remove();
  logDownload({ url, title, id, file: a.download });
  return true;
}
