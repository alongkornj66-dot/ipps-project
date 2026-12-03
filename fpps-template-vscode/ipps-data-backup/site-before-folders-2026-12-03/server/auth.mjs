// Passwords, sessions and permissions (NFR-SEC-02, NFR-SEC-03, REQ-ADM-02).
// Passwords: scrypt with a random salt per user. Sessions: a random token in an HttpOnly cookie; the database keeps
// only its SHA-256 hash, so a copy of the database cannot be used to log in.
import crypto from 'node:crypto';
import { ApiError, cookies, cookie, isHttps, clientIp } from './http.mjs';

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };
const scrypt = (pw, salt, { N, r, p, keylen }) => new Promise((ok, fail) => crypto.scrypt(pw, salt, keylen, { N, r, p, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? fail(e) : ok(k))));

export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(String(pw), salt, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(pw, stored) {
  const [kind, N, r, p, salt, hash] = String(stored || '').split('$');
  if (kind !== 'scrypt') return false;
  const want = Buffer.from(hash, 'base64');
  const got = await scrypt(String(pw), Buffer.from(salt, 'base64'), { N: Number(N), r: Number(r), p: Number(p), keylen: want.length });
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

// same rule the registration page shows
export function passwordProblems(pw) {
  const out = [];
  if (String(pw || '').length < 8) out.push('อย่างน้อย 8 ตัวอักษร');
  if (!/[A-Za-z]/.test(pw)) out.push('มีตัวอักษรภาษาอังกฤษ');
  if (!/\d/.test(pw)) out.push('มีตัวเลข');
  return out;
}

export const COOKIE = { admin: 'ipps_admin', member: 'ipps_member' };
const LIFE = { admin: 12 * 3600, member: 30 * 24 * 3600 }; // seconds
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

// persistent: false = the cookie ends when the browser closes ("จดจำการเข้าสู่ระบบ" not ticked); the server
// still ends the session after one day
export function startSession(db, req, res, user, kind, { days, persistent = true } = {}) {
  const token = crypto.randomBytes(32).toString('base64url');
  const life = persistent ? (days ? days * 24 * 3600 : LIFE[kind]) : Math.min(LIFE[kind], 24 * 3600);
  const expires = new Date(Date.now() + life * 1000).toISOString();
  db.prepare('insert into sessions (token_hash, user_id, kind, expires_at, ip, ua) values (?, ?, ?, ?, ?, ?)')
    .run(sha(token), user.id, kind, expires, clientIp(req), String(req.headers['user-agent'] || '').slice(0, 300));
  db.prepare('update users set last_login_at = ? where id = ?').run(new Date().toISOString(), user.id);
  res.setHeader('Set-Cookie', cookie(COOKIE[kind], token, { maxAge: persistent ? life : null, secure: isHttps(req) }));
  if (Math.random() < 0.05) db.prepare('delete from sessions where expires_at < ?').run(new Date().toISOString()); // tidy now and then
}

export function sessionUser(db, req, kind) {
  const token = cookies(req)[COOKIE[kind]];
  if (!token) return null;
  const row = db.prepare(`select u.* from sessions s join users u on u.id = s.user_id
    where s.token_hash = ? and s.kind = ? and s.expires_at > ?`).get(sha(token), kind, new Date().toISOString());
  if (!row || row.status !== 'active') return null;
  if (kind === 'admin' && !['admin', 'editor'].includes(row.role)) return null;
  return row;
}

export function endSession(db, req, res, kind) {
  const token = cookies(req)[COOKIE[kind]];
  if (token) db.prepare('delete from sessions where token_hash = ?').run(sha(token));
  res.setHeader('Set-Cookie', cookie(COOKIE[kind], '', { maxAge: 0, secure: isHttps(req) }));
}

export const endAllSessions = (db, userId) => db.prepare('delete from sessions where user_id = ?').run(userId);
// after a password change: every other device is logged out, this one stays in
export function endOtherSessions(db, req, userId, kind) {
  const token = cookies(req)[COOKIE[kind]] || '';
  db.prepare('delete from sessions where user_id = ? and token_hash <> ?').run(userId, sha(token));
}

// REQ-ADM-02: Super Admin (admin) manages everything; Editor (editor) adds and edits content only.
// Whether editors may also publish is still to be confirmed with the client (config: editorCanPublish).
export const PERMISSIONS = {
  admin: ['content.read', 'content.write', 'content.publish', 'content.delete', 'files.write', 'pages.write', 'videos.write',
    'members.manage', 'messages.read', 'admins.manage', 'reports.read', 'audit.read'],
  editor: ['content.read', 'content.write', 'content.publish', 'files.write'],
};
export const can = (user, perm) => !!user && (PERMISSIONS[user.role] || []).includes(perm);

// a member (or staff member) logged in on the public site
export function requireMember(db, req) {
  const user = sessionUser(db, req, 'member');
  if (!user) throw new ApiError(401, 'not_logged_in', 'กรุณาเข้าสู่ระบบสมาชิก');
  return user;
}

export function requireAdmin(db, req, perm) {
  const user = sessionUser(db, req, 'admin');
  if (!user) throw new ApiError(401, 'not_logged_in', 'กรุณาเข้าสู่ระบบผู้ดูแล');
  if (perm && !can(user, perm)) throw new ApiError(403, 'forbidden', 'บัญชีนี้ไม่มีสิทธิ์ทำรายการนี้');
  return user;
}

export const publicUser = (u) => ({ id: u.id, email: u.email, first_name: u.first_name, last_name: u.last_name, role: u.role, status: u.status, created_at: u.created_at, last_login_at: u.last_login_at, permissions: PERMISSIONS[u.role] || [] });
