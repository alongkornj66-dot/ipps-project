// Phase 2 of the back office, on the server:
//   members        register + confirm by e-mail, log in, forgot password, profile, own download history (REQ-AUTH-01…03)
//   downloads      every download goes through /api/v1/download: members-only files need a member session, each
//                  download is written to the database (REQ-DL-01…03, NFR-SEC-03)
//   messages       contact form and satisfaction survey → the inbox of the back office (REQ-ADM-01, REQ-CONT-01)
//   back office    members (REQ-MEM-01), inbox, files (REQ-FILE-02), e-mail settings and log
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ApiError, send, readJson, pageArgs, pageMeta, notFound, invalid, clientIp, isHttps } from './http.mjs';
import { hashPassword, verifyPassword, passwordProblems, startSession, sessionUser, endSession, endAllSessions, endOtherSessions, requireAdmin, requireMember } from './auth.mjs';
import { SITE_DIR, tx, now } from './db.mjs';
import * as C from './content.mjs';
import { sendMail, mailBody, mailReady, MAIL, EMAIL_RE, OUTBOX } from './mail.mjs';

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const str = (v) => String(v ?? '').trim();

// what the pages and the back office see of a member (never the password hash)
export const memberOut = (u) => ({
  id: u.id, email: u.email, first_name: u.first_name, last_name: u.last_name, org: u.org || '', occupation: u.occupation || '',
  phone: u.phone || '', province: u.province || '', wants_news: !!u.wants_news, role: u.role, status: u.status,
  created_at: u.created_at, verified_at: u.verified_at || null, last_login_at: u.last_login_at || null,
});

// profile fields (REQ-AUTH-01); returns { values, errors }
function profileFields(b, { partial = false } = {}) {
  const errors = [];
  const values = {};
  const field = (key, label, max, required, test) => {
    if (partial && b[key] === undefined) return;
    const v = str(b[key]);
    if (required && !v) errors.push({ field: key, message: `กรุณากรอก${label}` });
    else if (v.length > max) errors.push({ field: key, message: `${label}ยาวเกิน ${max} ตัวอักษร` });
    else if (v && test && !test(v)) errors.push({ field: key, message: `${label}ไม่ถูกต้อง` });
    else values[key] = v;
  };
  field('first_name', 'ชื่อ', 100, true);
  field('last_name', 'นามสกุล', 100, true);
  field('org', 'หน่วยงานหรือสถานศึกษา', 200, true);
  field('occupation', 'อาชีพ', 100, true);
  field('phone', 'เบอร์โทรศัพท์', 30, false, (v) => /^[0-9+\-\s().]{6,30}$/.test(v));
  field('province', 'จังหวัด', 100, false);
  if (!partial || b.wants_news !== undefined) values.wants_news = b.wants_news ? 1 : 0;
  return { values, errors };
}

// a path inside this site to come back to after confirming the e-mail (REQ-DL-02); nothing else is accepted
const safePath = (p) => { const v = str(p); return /^\/(?!\/)[^\s\\]{0,400}$/.test(v) && !/^\/(login|register|forgot-password)\.html/.test(v) ? v : ''; };

export function registerMemberRoutes({ on, getDb, limiter, changed, SETTINGS, setFileGated }) {
  const db = () => getDb();
  // the site's address in e-mails: IPPS_SITE_URL on the real server (required with --prod), else this request's host
  const siteUrl = (req) => SETTINGS.siteUrl || `${isHttps(req) ? 'https' : 'http'}://${req.headers.host}`;
  // while developing without a mail server the reply also carries the link, so the flow can be tried on one computer
  const devLink = (link) => (!SETTINGS.prod && !mailReady() ? { dev_link: link } : {});
  const ip = (req) => clientIp(req);

  /* ── one-time links ── */
  function makeToken(userId, kind, hours) {
    const token = crypto.randomBytes(32).toString('base64url');
    db().prepare('update user_tokens set used_at = ? where user_id = ? and kind = ? and used_at is null').run(now(), userId, kind); // older links stop working
    db().prepare('insert into user_tokens (token_hash, user_id, kind, expires_at) values (?, ?, ?, ?)').run(sha(token), userId, kind, new Date(Date.now() + hours * 3600e3).toISOString());
    return token;
  }
  function findToken(token, kind) {
    const row = db().prepare('select * from user_tokens where token_hash = ? and kind = ?').get(sha(token || ''), kind);
    if (!row || row.used_at || row.expires_at < now()) return null;
    return row;
  }
  const badLink = (what) => new ApiError(400, 'invalid_token', `ลิงก์${what}ไม่ถูกต้อง หมดอายุ หรือใช้ไปแล้ว กรุณาขอลิงก์ใหม่`);

  async function sendVerify(req, u, back = '') {
    const token = makeToken(u.id, 'verify', 24);
    const link = `${siteUrl(req)}/login.html?verify=${token}${back ? `&redirect=${encodeURIComponent(back)}` : ''}`;
    const r = await sendMail(db(), {
      to: u.email, kind: 'verify', subject: 'ยืนยันอีเมลเพื่อเปิดใช้บัญชีสมาชิก สถาบันนโยบายศึกษา',
      ...mailBody({ hello: `เรียน คุณ${u.first_name}`, lines: ['ขอบคุณที่สมัครสมาชิกเว็บไซต์สถาบันนโยบายศึกษา', 'กรุณากดปุ่มด้านล่างภายใน 24 ชั่วโมง เพื่อยืนยันอีเมลและเปิดใช้บัญชี'], button: 'ยืนยันอีเมล', url: link,
        after: ['ถ้าท่านไม่ได้สมัครสมาชิก ไม่ต้องทำอะไร บัญชีจะไม่ถูกเปิดใช้'] }),
    });
    return { mail: r.status, ...devLink(link) };
  }

  /* ── members: register, confirm, log in ─────────────────────────────────── */
  on('POST', '/api/v1/members', async ({ req, res }) => {
    limiter.check(`register:${ip(req)}`, 10, 60 * 60e3);
    const b = await readJson(req, 64 * 1024);
    const email = str(b.email).toLowerCase();
    const { values, errors } = profileFields(b);
    if (!EMAIL_RE.test(email) || email.length > 200) errors.push({ field: 'email', message: 'อีเมลไม่ถูกต้อง' });
    const p = passwordProblems(b.password);
    if (p.length) errors.push({ field: 'password', message: `รหัสผ่านต้อง${p.join(' ')}` });
    if (errors.length) throw invalid(errors);
    const old = db().prepare('select * from users where email = ?').get(email);
    if (old && !(old.role === 'member' && old.status === 'pending')) throw new ApiError(409, 'email_taken', 'อีเมลนี้สมัครสมาชิกไว้แล้ว กรุณาเข้าสู่ระบบ หรือกด "ลืมรหัสผ่าน"');
    const hash = await hashPassword(b.password);
    let id;
    // an address that registered but never confirmed can register again (only its owner can confirm it)
    if (old) {
      db().prepare(`update users set pass_hash = ?, ${Object.keys(values).map((k) => `${k} = ?`).join(', ')} where id = ?`).run(hash, ...Object.values(values), old.id);
      id = old.id;
    } else {
      const cols = ['email', 'pass_hash', 'role', 'status', ...Object.keys(values)];
      id = db().prepare(`insert into users (${cols.join(', ')}) values (${cols.map(() => '?').join(', ')})`).run(email, hash, 'member', 'pending', ...Object.values(values)).lastInsertRowid;
    }
    const u = db().prepare('select * from users where id = ?').get(id);
    C.audit(db(), u.id, 'member.register', `member:${u.id}`);
    const mail = await sendVerify(req, u, safePath(b.redirect));
    send(res, 201, { data: { email, ...mail } });
  });

  on('POST', '/api/v1/members/verify', async ({ req, res }) => {
    limiter.check(`verify:${ip(req)}`, 30, 15 * 60e3);
    const b = await readJson(req, 4096);
    const t = findToken(b.token, 'verify');
    const u = t && db().prepare("select * from users where id = ? and status <> 'suspended'").get(t.user_id);
    if (!u) throw badLink('ยืนยันอีเมล');
    tx(db(), () => {
      db().prepare('update user_tokens set used_at = ? where token_hash = ?').run(now(), t.token_hash);
      db().prepare("update users set status = 'active', verified_at = coalesce(verified_at, ?) where id = ?").run(now(), u.id);
      C.audit(db(), u.id, 'member.verify', `member:${u.id}`);
    });
    startSession(db(), req, res, u, 'member', { persistent: false });
    send(res, 200, { data: memberOut(db().prepare('select * from users where id = ?').get(u.id)) });
  });

  on('POST', '/api/v1/members/verify/resend', async ({ req, res }) => {
    const b = await readJson(req, 4096);
    const email = str(b.email).toLowerCase();
    limiter.check(`resend:${ip(req)}`, 5, 15 * 60e3);
    limiter.check(`resend:${email}`, 3, 60 * 60e3);
    const u = db().prepare("select * from users where email = ? and role = 'member' and status = 'pending'").get(email);
    // the same answer whether or not the address has an account
    const mail = u ? await sendVerify(req, u, safePath(b.redirect)) : {};
    send(res, 202, { data: { sent: true, ...(mail.dev_link ? { dev_link: mail.dev_link } : {}) } });
  });

  on('POST', '/api/v1/members/login', async ({ req, res }) => {
    const b = await readJson(req, 4096);
    const email = str(b.email).toLowerCase();
    limiter.check(`mip:${ip(req)}`, 50, 15 * 60e3);
    limiter.check(`mlogin:${ip(req)}:${email}`, 10, 15 * 60e3);
    const u = db().prepare('select * from users where email = ?').get(email);
    if (!u || !(await verifyPassword(b.password, u.pass_hash))) throw new ApiError(401, 'wrong_login', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    if (u.status === 'pending') throw new ApiError(403, 'unverified', 'บัญชียังไม่ได้ยืนยันอีเมล กรุณากดลิงก์ยืนยันในอีเมลที่ได้รับ');
    if (u.status !== 'active') throw new ApiError(403, 'suspended', 'บัญชีนี้ถูกระงับ กรุณาติดต่อสถาบันนโยบายศึกษา');
    limiter.reset(`mlogin:${ip(req)}:${email}`);
    startSession(db(), req, res, u, 'member', { persistent: !!b.remember });
    send(res, 200, { data: memberOut(u) });
  });
  on('POST', '/api/v1/members/logout', ({ req, res }) => { endSession(db(), req, res, 'member'); send(res, 204); });

  // who is logged in; a guest gets data: null (not an error, every page asks this) and the list of members-only
  // files, so the page can show the log-in pop-up before a download or an e-Book (REQ-DL-01)
  on('GET', '/api/v1/members/me', ({ req, res }) => {
    const u = sessionUser(db(), req, 'member');
    if (u) { send(res, 200, { data: memberOut(u) }); return; }
    send(res, 200, { data: null, meta: { locked: db().prepare('select url from files where gated = 1').all().map((r) => r.url) } });
  });
  on('PATCH', '/api/v1/members/me', async ({ req, res }) => {
    const u = requireMember(db(), req);
    const { values, errors } = profileFields(await readJson(req, 64 * 1024), { partial: true });
    if (errors.length) throw invalid(errors);
    if (Object.keys(values).length) db().prepare(`update users set ${Object.keys(values).map((k) => `${k} = ?`).join(', ')} where id = ?`).run(...Object.values(values), u.id);
    send(res, 200, { data: memberOut(db().prepare('select * from users where id = ?').get(u.id)) });
  });
  on('PATCH', '/api/v1/members/me/password', async ({ req, res }) => {
    const u = requireMember(db(), req);
    limiter.check(`mpw:${u.id}`, 10, 15 * 60e3);
    const b = await readJson(req, 4096);
    if (!(await verifyPassword(b.current_password, u.pass_hash))) throw invalid([{ field: 'current_password', message: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' }]);
    const p = passwordProblems(b.new_password);
    if (p.length) throw invalid([{ field: 'new_password', message: `รหัสผ่านต้อง${p.join(' ')}` }]);
    db().prepare('update users set pass_hash = ? where id = ?').run(await hashPassword(b.new_password), u.id);
    endOtherSessions(db(), req, u.id, 'member');
    send(res, 204);
  });
  on('GET', '/api/v1/members/me/downloads', ({ req, res }) => {
    const u = requireMember(db(), req);
    send(res, 200, { data: db().prepare('select at, url, item_id, title from downloads where user_id = ? order by id desc limit 500').all(u.id).map((r) => ({ ...r })) });
  });

  /* ── forgot password (REQ-AUTH-02) ── */
  on('POST', '/api/v1/members/password/forgot', async ({ req, res }) => {
    const b = await readJson(req, 4096);
    const email = str(b.email).toLowerCase();
    limiter.check(`forgot:${ip(req)}`, 10, 15 * 60e3);
    limiter.check(`forgot:${email}`, 3, 60 * 60e3);
    const u = db().prepare("select * from users where email = ? and status in ('active', 'pending')").get(email);
    let extra = {};
    if (u) {
      const link = `${siteUrl(req)}/forgot-password.html?token=${makeToken(u.id, 'reset', 1)}`;
      await sendMail(db(), {
        to: u.email, kind: 'reset', subject: 'ตั้งรหัสผ่านใหม่ เว็บไซต์สถาบันนโยบายศึกษา',
        ...mailBody({ hello: `เรียน คุณ${u.first_name || u.email}`, lines: ['มีคำขอตั้งรหัสผ่านใหม่สำหรับบัญชีของท่าน', 'กดปุ่มด้านล่างภายใน 1 ชั่วโมงเพื่อตั้งรหัสผ่านใหม่'], button: 'ตั้งรหัสผ่านใหม่', url: link,
          after: ['ถ้าท่านไม่ได้ขอ ไม่ต้องทำอะไร รหัสผ่านเดิมยังใช้ได้'] }),
      });
      extra = devLink(link);
    }
    send(res, 202, { data: { sent: true, ...extra } }); // same answer whether or not the address has an account
  });
  on('POST', '/api/v1/members/password/check', async ({ req, res }) => {
    limiter.check(`pwcheck:${ip(req)}`, 30, 15 * 60e3);
    const t = findToken((await readJson(req, 4096)).token, 'reset');
    const u = t && db().prepare('select email from users where id = ?').get(t.user_id);
    if (!u) throw badLink('ตั้งรหัสผ่านใหม่');
    send(res, 200, { data: { email: u.email } });
  });
  on('POST', '/api/v1/members/password/reset', async ({ req, res }) => {
    limiter.check(`pwreset:${ip(req)}`, 20, 15 * 60e3);
    const b = await readJson(req, 4096);
    const t = findToken(b.token, 'reset');
    const u = t && db().prepare("select * from users where id = ? and status <> 'suspended'").get(t.user_id);
    if (!u) throw badLink('ตั้งรหัสผ่านใหม่');
    const p = passwordProblems(b.password);
    if (p.length) throw invalid([{ field: 'password', message: `รหัสผ่านต้อง${p.join(' ')}` }]);
    const hash = await hashPassword(b.password);
    tx(db(), () => {
      db().prepare('update user_tokens set used_at = ? where token_hash = ?').run(now(), t.token_hash);
      // the link came to this e-mail, so an unconfirmed account is confirmed too
      db().prepare("update users set pass_hash = ?, status = 'active', verified_at = coalesce(verified_at, ?) where id = ?").run(hash, now(), u.id);
      endAllSessions(db(), u.id);
      C.audit(db(), u.id, 'member.reset', `member:${u.id}`);
    });
    send(res, 204);
  });

  /* ── downloads (REQ-DL-01…03, NFR-SEC-03) ───────────────────────────────── */
  const TYPES = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', doc: 'application/msword', ppt: 'application/vnd.ms-powerpoint', xls: 'application/vnd.ms-excel', mp3: 'audio/mpeg', zip: 'application/zip' };
  // the title saved in the history and the name the downloaded file gets
  function describe(url, itemId) {
    const q = 'select a.name, a.info, i.title, i.id from attachments a join items i on i.id = a.item_id where a.url = ?';
    const a = (itemId && db().prepare(`${q} and a.item_id = ?`).get(url, itemId)) || db().prepare(`${q} order by i.status = 'published' desc, i.seq limit 1`).get(url);
    if (a) return { title: a.info ? `${a.title} (${a.name})` : a.title, item: a.id };
    const issue = db().prepare("select data from issues where json_extract(data, '$.pdf') = ?").get(url);
    if (issue) return { title: `จดหมายข่าว ${JSON.parse(issue.data).title || ''}`.trim(), item: null };
    return { title: path.basename(url), item: null };
  }
  const fileName = (title, url) => `${title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'file'}${path.extname(url).toLowerCase()}`;

  on('GET', '/api/v1/download', ({ req, res, url }) => {
    limiter.check(`dl:${ip(req)}`, 300, 10 * 60e3);
    const fileUrl = url.searchParams.get('url') || '';
    const itemId = url.searchParams.get('item') || '';
    const f = db().prepare('select * from files where url = ?').get(fileUrl);
    const external = !f && db().prepare('select url from attachments where url = ? and local = 0 limit 1').get(fileUrl);
    if (!f && !external) throw notFound('ไม่พบไฟล์นี้');
    const member = sessionUser(db(), req, 'member');
    const staff = sessionUser(db(), req, 'admin');
    const d = describe(fileUrl, itemId);
    if (f?.gated && !member && !staff) {
      // the page shows the log-in pop-up first (REQ-DL-01); a direct visit goes to the log-in page and comes back (REQ-DL-02)
      const back = d.item ? `/content.html?id=${encodeURIComponent(d.item)}` : '/';
      res.writeHead(302, { Location: `${SETTINGS.siteUrl}/login.html?redirect=${encodeURIComponent(back)}`, 'Cache-Control': 'no-store' });
      res.end();
      return;
    }
    // staff checking a file are not counted in the reports
    if (member || !staff) db().prepare('insert into downloads (user_id, url, item_id, title, ip) values (?, ?, ?, ?, ?)').run(member?.id ?? null, fileUrl, d.item, d.title, ip(req));
    if (external) { res.writeHead(302, { Location: external.url, 'Cache-Control': 'no-store' }); res.end(); return; }
    const file = path.join(SITE_DIR, fileUrl);
    if (!file.startsWith(path.join(SITE_DIR, 'uploads') + path.sep) || !fs.existsSync(file)) throw notFound('ไฟล์นี้หายจากเซิร์ฟเวอร์ กรุณาแจ้งสถาบัน');
    const ext = path.extname(file).slice(1).toLowerCase();
    const name = fileName(d.title, fileUrl);
    res.writeHead(200, {
      'Content-Type': TYPES[ext] || 'application/octet-stream', 'Content-Length': fs.statSync(file).size,
      'Content-Disposition': `attachment; filename="${name.replace(/[^\x20-\x7e]/g, '_').replace(/"/g, '')}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });

  /* ── contact form and survey → inbox (REQ-ADM-01, REQ-CONT-01) ─────────── */
  async function recaptchaOk(token, req) {
    const secret = process.env.RECAPTCHA_SECRET;
    if (!secret) return true; // not switched on (the site key in config.js and this secret go together)
    try {
      const r = await fetch('https://www.google.com/recaptcha/api/siteverify', { method: 'POST', body: new URLSearchParams({ secret, response: str(token), remoteip: ip(req) }), signal: AbortSignal.timeout(8000) });
      return !!(await r.json()).success;
    } catch { return false; }
  }
  on('POST', '/api/v1/messages', async ({ req, res }) => {
    const b = await readJson(req, 64 * 1024);
    const kind = b.kind === 'survey' ? 'survey' : 'contact';
    limiter.check(`msg:${kind}:${ip(req)}`, kind === 'contact' ? 5 : 10, kind === 'contact' ? 10 * 60e3 : 60 * 60e3);
    if (str(b.website)) { send(res, 201, { data: { ok: true } }); return; } // a field people never see: only robots fill it
    const member = sessionUser(db(), req, 'member');
    const errors = [];
    let row;
    if (kind === 'contact') {
      const name = str(b.name), email = str(b.email).toLowerCase(), phone = str(b.phone), subject = str(b.subject), body = str(b.body);
      if (name.length < 2 || name.length > 100) errors.push({ field: 'name', message: 'กรุณากรอกชื่อ' });
      if (!EMAIL_RE.test(email) || email.length > 200) errors.push({ field: 'email', message: 'อีเมลไม่ถูกต้อง' });
      if (phone.length > 30) errors.push({ field: 'phone', message: 'เบอร์โทรศัพท์ยาวเกินไป' });
      if (!subject || subject.length > 100) errors.push({ field: 'subject', message: 'กรุณาเลือกเรื่องที่ติดต่อ' });
      if (body.length < 10 || body.length > 5000) errors.push({ field: 'body', message: 'ข้อความต้องมี 10–5,000 ตัวอักษร' });
      if (errors.length) throw invalid(errors);
      if (!(await recaptchaOk(b.recaptcha, req))) throw new ApiError(422, 'recaptcha', 'ยืนยันว่าไม่ใช่โปรแกรมอัตโนมัติไม่สำเร็จ กรุณาลองอีกครั้ง');
      row = { kind, name, email, phone, subject, body, data: '{}' };
    } else {
      const answers = Array.isArray(b.answers) ? b.answers.slice(0, 20).map((a) => ({ q: str(a.q).slice(0, 200), score: Number(a.score) })) : [];
      if (!answers.length || answers.some((a) => !a.q || !(a.score >= 1 && a.score <= 5))) throw invalid([{ field: 'answers', message: 'กรุณาให้คะแนนทุกข้อ (1–5)' }]);
      row = { kind, name: '', email: '', phone: '', subject: str(b.who).slice(0, 100), body: str(b.comment).slice(0, 2000), data: JSON.stringify({ answers }) };
    }
    const id = db().prepare('insert into messages (kind, name, email, phone, subject, body, data, user_id, ip) values (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(row.kind, row.name, row.email, row.phone, row.subject, row.body, row.data, member?.id ?? null, ip(req)).lastInsertRowid;
    // optional: tell the institute's staff by e-mail (IPPS_NOTIFY_EMAIL)
    const notify = process.env.IPPS_NOTIFY_EMAIL;
    if (kind === 'contact' && notify && EMAIL_RE.test(notify)) {
      sendMail(db(), { to: notify, kind: 'notify', subject: `ข้อความใหม่จากเว็บไซต์: ${row.subject}`,
        ...mailBody({ hello: 'มีข้อความใหม่จากหน้า "ติดต่อเรา"', lines: [`จาก: ${row.name} <${row.email}>`, `เรื่อง: ${row.subject}`, row.body], button: 'เปิดกล่องข้อความ', url: `${siteUrl(req)}/admin/messages.html?id=${id}` }) }).catch(() => {});
    }
    send(res, 201, { data: { ok: true } });
  });

  /* ── back office: members (REQ-MEM-01) ──────────────────────────────────── */
  const memberRow = (id) => db().prepare("select * from users where id = ? and role = 'member'").get(Number(id));
  on('GET', '/api/v1/admin/members', ({ req, res, url }) => {
    requireAdmin(db(), req, 'members.manage');
    const q = str(url.searchParams.get('q')).toLowerCase();
    const status = url.searchParams.get('status') || '';
    const where = ["u.role = 'member'"], args = [];
    if (['pending', 'active', 'suspended'].includes(status)) { where.push('u.status = ?'); args.push(status); }
    for (const w of q.split(/\s+/).filter(Boolean)) {
      where.push('(lower(u.email) like ? or lower(u.first_name) like ? or lower(u.last_name) like ? or lower(u.org) like ?)');
      args.push(`%${w}%`, `%${w}%`, `%${w}%`, `%${w}%`);
    }
    const pg = pageArgs(url, { perPage: 25, maxPerPage: 200 });
    const total = db().prepare(`select count(*) n from users u where ${where.join(' and ')}`).get(...args).n;
    const rows = db().prepare(`select u.*, (select count(*) from downloads d where d.user_id = u.id) downloads from users u where ${where.join(' and ')}
      order by u.created_at desc, u.id desc limit ? offset ?`).all(...args, pg.per, pg.offset);
    const counts = Object.fromEntries(db().prepare("select status, count(*) n from users where role = 'member' group by status").all().map((r) => [r.status, r.n]));
    send(res, 200, { data: rows.map((r) => ({ ...memberOut(r), downloads: r.downloads })), meta: { ...pageMeta(total, pg), counts } });
  });
  on('GET', '/api/v1/admin/members/:id', ({ req, res, params }) => {
    requireAdmin(db(), req, 'members.manage');
    const u = memberRow(params.id);
    if (!u) throw notFound('ไม่พบสมาชิกนี้');
    const downloads = db().prepare('select at, url, item_id, title from downloads where user_id = ? order by id desc limit 300').all(u.id).map((r) => ({ ...r }));
    const total = db().prepare('select count(*) n from downloads where user_id = ?').get(u.id).n;
    send(res, 200, { data: { ...memberOut(u), downloads, downloads_total: total } });
  });
  on('PATCH', '/api/v1/admin/members/:id', async ({ req, res, params }) => {
    const me = requireAdmin(db(), req, 'members.manage');
    const u = memberRow(params.id);
    if (!u) throw notFound('ไม่พบสมาชิกนี้');
    const b = await readJson(req, 4096);
    if (!['active', 'suspended'].includes(b.status)) throw invalid([{ field: 'status', message: 'สถานะต้องเป็น active หรือ suspended' }]);
    tx(db(), () => {
      // "active" for an unconfirmed account = confirmed by an administrator
      db().prepare('update users set status = ?, verified_at = case when ? = \'active\' then coalesce(verified_at, ?) else verified_at end where id = ?').run(b.status, b.status, now(), u.id);
      if (b.status === 'suspended') endAllSessions(db(), u.id);
      C.audit(db(), me.id, b.status === 'suspended' ? 'member.suspend' : 'member.activate', `member:${u.id}`);
    });
    send(res, 200, { data: memberOut(memberRow(u.id)) });
  });
  on('DELETE', '/api/v1/admin/members/:id', ({ req, res, params }) => {
    const me = requireAdmin(db(), req, 'members.manage');
    const u = memberRow(params.id);
    if (!u) throw notFound('ไม่พบสมาชิกนี้');
    tx(db(), () => {
      db().prepare('delete from users where id = ?').run(u.id); // sessions and links go with it; downloads stay without a name
      C.audit(db(), me.id, 'member.delete', `member:${u.id}`);
    });
    send(res, 204);
  });
  on('POST', '/api/v1/admin/members/:id/resend', async ({ req, res, params }) => {
    const me = requireAdmin(db(), req, 'members.manage');
    const u = memberRow(params.id);
    if (!u || u.status !== 'pending') throw new ApiError(409, 'not_pending', 'บัญชีนี้ยืนยันอีเมลแล้ว หรือถูกระงับ');
    const r = await sendVerify(req, u);
    C.audit(db(), me.id, 'member.resend', `member:${u.id}`);
    send(res, 200, { data: { mail: r.mail } });
  });

  /* ── back office: inbox (REQ-ADM-01) ───────────────────────────────────── */
  const messageOut = (m) => ({ id: m.id, kind: m.kind, at: m.at, name: m.name, email: m.email, phone: m.phone, subject: m.subject, body: m.body, data: JSON.parse(m.data || '{}'), status: m.status, member_id: m.user_id });
  on('GET', '/api/v1/admin/messages', ({ req, res, url }) => {
    requireAdmin(db(), req, 'messages.read');
    const kind = url.searchParams.get('kind') === 'survey' ? 'survey' : 'contact';
    const status = url.searchParams.get('status') || '';
    const q = str(url.searchParams.get('q')).toLowerCase();
    const where = ['kind = ?'], args = [kind];
    if (['new', 'read', 'done'].includes(status)) { where.push('status = ?'); args.push(status); }
    for (const w of q.split(/\s+/).filter(Boolean)) { where.push('(lower(name) like ? or lower(email) like ? or lower(subject) like ? or lower(body) like ?)'); args.push(`%${w}%`, `%${w}%`, `%${w}%`, `%${w}%`); }
    const pg = pageArgs(url, { perPage: 25, maxPerPage: 200 });
    const total = db().prepare(`select count(*) n from messages where ${where.join(' and ')}`).get(...args).n;
    const rows = db().prepare(`select * from messages where ${where.join(' and ')} order by id desc limit ? offset ?`).all(...args, pg.per, pg.offset);
    const unread = Object.fromEntries(db().prepare("select kind, count(*) n from messages where status = 'new' group by kind").all().map((r) => [r.kind, r.n]));
    let survey;
    if (kind === 'survey') { // average score per question (all answers)
      const sums = new Map();
      for (const r of db().prepare("select data from messages where kind = 'survey'").all()) {
        for (const a of JSON.parse(r.data || '{}').answers || []) { const s = sums.get(a.q) || { q: a.q, total: 0, n: 0 }; s.total += a.score; s.n++; sums.set(a.q, s); }
      }
      survey = [...sums.values()].map((s) => ({ q: s.q, average: +(s.total / s.n).toFixed(2), answers: s.n }));
    }
    send(res, 200, { data: rows.map(messageOut), meta: { ...pageMeta(total, pg), unread, ...(survey ? { survey } : {}) } });
  });
  on('GET', '/api/v1/admin/messages/:id', ({ req, res, params }) => {
    requireAdmin(db(), req, 'messages.read');
    const m = db().prepare('select * from messages where id = ?').get(Number(params.id));
    if (!m) throw notFound('ไม่พบข้อความนี้');
    if (m.status === 'new') db().prepare("update messages set status = 'read' where id = ?").run(m.id);
    send(res, 200, { data: messageOut({ ...m, status: m.status === 'new' ? 'read' : m.status }) });
  });
  on('PATCH', '/api/v1/admin/messages/:id', async ({ req, res, params }) => {
    const me = requireAdmin(db(), req, 'messages.read');
    const b = await readJson(req, 4096);
    if (!['new', 'read', 'done'].includes(b.status)) throw invalid([{ field: 'status', message: 'สถานะต้องเป็น new, read หรือ done' }]);
    const r = db().prepare('update messages set status = ? where id = ?').run(b.status, Number(params.id));
    if (!r.changes) throw notFound('ไม่พบข้อความนี้');
    C.audit(db(), me.id, 'message.status', `message:${params.id}`, b.status);
    send(res, 200, { data: messageOut(db().prepare('select * from messages where id = ?').get(Number(params.id))) });
  });
  on('DELETE', '/api/v1/admin/messages/:id', ({ req, res, params }) => {
    const me = requireAdmin(db(), req, 'messages.read');
    const r = db().prepare('delete from messages where id = ?').run(Number(params.id));
    if (!r.changes) throw notFound('ไม่พบข้อความนี้');
    C.audit(db(), me.id, 'message.delete', `message:${params.id}`);
    send(res, 204);
  });
  // numbers for the menu badges
  on('GET', '/api/v1/admin/badges', ({ req, res }) => {
    const me = requireAdmin(db(), req);
    const out = {};
    if (me.role === 'admin') {
      out.messages = db().prepare("select count(*) n from messages where status = 'new' and kind = 'contact'").get().n;
      out.pending_members = db().prepare("select count(*) n from users where role = 'member' and status = 'pending'").get().n;
    }
    send(res, 200, { data: out });
  });

  /* ── back office: files and who may download them (REQ-FILE-02) ─────────── */
  on('GET', '/api/v1/admin/files', ({ req, res, url }) => {
    requireAdmin(db(), req, 'files.write');
    const q = str(url.searchParams.get('q')).toLowerCase();
    const gated = url.searchParams.get('gated');
    const kind = url.searchParams.get('kind') || '';
    const used = new Map();
    for (const r of db().prepare(`select a.url, a.info, i.id, i.title, i.section from attachments a join items i on i.id = a.item_id order by i.seq`).all()) {
      const u = used.get(r.url) || { items: [], info: false, section: r.section };
      u.items.push({ id: r.id, title: r.title });
      u.info ||= !!r.info;
      used.set(r.url, u);
    }
    const issues = new Map(db().prepare("select id, data from issues where coalesce(json_extract(data, '$.pdf'), '') <> ''").all().map((r) => { const d = JSON.parse(r.data); return [d.pdf, { id: r.id, title: d.title }]; }));
    const counts = new Map(db().prepare('select url, count(*) n from downloads group by url').all().map((r) => [r.url, r.n]));
    const sizes = new Map(db().prepare('select url, max(size) size, max(pages) pages from attachments group by url').all().map((r) => [r.url, r]));
    let rows = db().prepare('select * from files order by url').all().map((f) => {
      const u = used.get(f.url);
      const is = issues.get(f.url);
      const k = is ? 'newsletter' : u?.section === 'publications' || u?.section === 'english' ? 'book' : 'other';
      return { url: f.url, gated: !!f.gated, kind: k, info: !!u?.info, title: is ? `จดหมายข่าว ${is.title}` : u?.items[0]?.title || path.basename(f.url),
        items: u?.items || [], issue: is?.id || null, downloads: counts.get(f.url) || 0, size: sizes.get(f.url)?.size ?? null, pages: sizes.get(f.url)?.pages ?? null, updated_at: f.updated_at };
    });
    if (gated === '1' || gated === '0') rows = rows.filter((r) => r.gated === (gated === '1'));
    if (['newsletter', 'book', 'other'].includes(kind)) rows = rows.filter((r) => r.kind === kind);
    for (const w of q.split(/\s+/).filter(Boolean)) rows = rows.filter((r) => `${r.title} ${r.url}`.toLowerCase().includes(w));
    rows.sort((a, b) => b.downloads - a.downloads || a.title.localeCompare(b.title, 'th'));
    const pg = pageArgs(url, { perPage: 50, maxPerPage: 500 });
    const all = db().prepare('select gated, count(*) n from files group by gated').all();
    send(res, 200, { data: rows.slice(pg.offset, pg.offset + pg.per), meta: { ...pageMeta(rows.length, pg), gated: all.find((r) => r.gated === 1)?.n || 0, open: all.find((r) => r.gated === 0)?.n || 0 } });
  });
  on('PATCH', '/api/v1/admin/files', async ({ req, res }) => {
    const me = requireAdmin(db(), req, 'files.write');
    const b = await readJson(req, 256 * 1024);
    const urls = Array.isArray(b.urls) ? [...new Set(b.urls.map(String))].slice(0, 1000) : [];
    if (!urls.length || typeof b.gated !== 'boolean') throw invalid([{ field: 'urls', message: 'เลือกไฟล์อย่างน้อย 1 ไฟล์ และบอกว่าเฉพาะสมาชิกหรือไม่' }]);
    let n = 0;
    tx(db(), () => {
      for (const u of urls) if (db().prepare('select 1 from files where url = ?').get(u)) { setFileGated(u, b.gated, me.id); n++; }
      C.audit(db(), me.id, b.gated ? 'files.lock' : 'files.open', `${n} files`, urls.slice(0, 20).join(' '));
    });
    changed();
    send(res, 200, { data: { updated: n } });
  });

  /* ── back office: e-mail settings and log ───────────────────────────────── */
  on('GET', '/api/v1/admin/emails', ({ req, res, url }) => {
    requireAdmin(db(), req, 'admins.manage');
    const pg = pageArgs(url, { perPage: 50, maxPerPage: 200 });
    const total = db().prepare('select count(*) n from emails').get().n;
    const rows = db().prepare('select * from emails order by id desc limit ? offset ?').all(pg.per, pg.offset).map((r) => ({ ...r }));
    send(res, 200, { data: rows, meta: { ...pageMeta(total, pg), settings: {
      configured: mailReady(), host: MAIL.host, port: MAIL.port, secure: MAIL.secure, user: MAIL.user ? `${MAIL.user.slice(0, 2)}…` : '', from: MAIL.from,
      outbox: path.relative(SITE_DIR, OUTBOX).split(path.sep).join('/'), site_url: SETTINGS.siteUrl, notify: process.env.IPPS_NOTIFY_EMAIL || '',
    } } });
  });
  on('POST', '/api/v1/admin/emails/test', async ({ req, res }) => {
    const me = requireAdmin(db(), req, 'admins.manage');
    limiter.check(`mailtest:${me.id}`, 5, 10 * 60e3);
    const to = str((await readJson(req, 4096)).to).toLowerCase();
    if (!EMAIL_RE.test(to)) throw invalid([{ field: 'to', message: 'อีเมลไม่ถูกต้อง' }]);
    const r = await sendMail(db(), { to, kind: 'test', subject: 'ทดสอบการส่งอีเมล เว็บไซต์สถาบันนโยบายศึกษา',
      ...mailBody({ hello: 'อีเมลทดสอบ', lines: ['ถ้าได้รับอีเมลนี้ แปลว่าเว็บไซต์ส่งอีเมลได้แล้ว (ยืนยันการสมัครสมาชิกและตั้งรหัสผ่านใหม่จะส่งได้)'] }) });
    C.audit(db(), me.id, 'email.test', to, r.status);
    send(res, 200, { data: r.file ? { status: r.status, file: path.relative(SITE_DIR, r.file).split(path.sep).join('/') } : r });
  });
}
