// The site's own API, version 1 (all under /api/v1). Public reads return the same shapes as the old JSON files;
// /api/v1/admin/... is the back office (REQ-CMS, REQ-FILE, REQ-ADM). Every admin call checks the session and the
// permission on the server. Text in replies is Thai because the pages show it to people.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { openDb, SITE_DIR, DB_FILE, tx, now } from './db.mjs';
import * as C from './content.mjs';
import { ApiError, send, sendError, readJson, checkSameOrigin, RateLimiter, pageArgs, pageMeta, notFound, invalid, clientIp } from './http.mjs';
import { hashPassword, verifyPassword, passwordProblems, startSession, sessionUser, endSession, endAllSessions, requireAdmin, publicUser, can } from './auth.mjs';
import { saveUpload, imageSize, cleanHtml } from './files.mjs';
import { registerMemberRoutes } from './members.mjs';
import { registerReportRoutes } from './reports.mjs';

export const SETTINGS = {
  editorCanPublish: process.env.IPPS_EDITOR_CAN_PUBLISH !== '0', // still to be confirmed with the client
  siteUrl: (process.env.IPPS_SITE_URL || '').replace(/\/+$/, ''), // address of the site in e-mails (required with --prod)
  prod: false,
};
let db;
const limiter = new RateLimiter();
let version = Date.now(); // changes whenever content changes (ETag of public replies)
let lockedFiles = null;  // files that need a member login (from the files table), rebuilt after changes
const changed = () => { version = Date.now(); lockedFiles = null; };

// The first Super Admin needs a one-time code that only someone with access to the server can read (printed when
// the server starts and kept in server/data/setup-code.txt). Behind nginx/IIS every request comes from the server
// itself, so "only from this computer" would not protect the setup page.
let setupCode = null;
const SETUP_FILE = path.join(path.dirname(DB_FILE), 'setup-code.txt');
function prepareSetupCode() {
  if (adminCount() > 0) { setupCode = null; fs.promises.rm(SETUP_FILE, { force: true }).catch(() => {}); return; }
  setupCode = Array.from(crypto.randomBytes(8), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('').replace(/(.{4})/, '$1-');
  fs.writeFileSync(SETUP_FILE, `รหัสตั้งค่าผู้ดูแลระบบคนแรก (ใช้ครั้งเดียว): ${setupCode}\nsetup code for the first administrator: ${setupCode}\n`);
  console.log(`\n  ยังไม่มีผู้ดูแลระบบ: เปิด /admin/ แล้วใส่รหัสตั้งค่า ${setupCode}\n  (no administrator yet: open /admin/ and enter the setup code above; also in ${path.relative(SITE_DIR, SETUP_FILE)})`);
}

export function initApi({ prod = false } = {}) {
  SETTINGS.prod = prod;
  db = openDb();
  if (!db.prepare('select count(*) n from items').get().n) {
    const dir = path.join(SITE_DIR, 'data');
    const r = C.importJson(db, dir, { readJson: (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) });
    console.log(`  database: imported ${r.items} items from data/*.json (REQ-MIG-01)`);
  }
  C.ensureFiles(db);
  prepareSetupCode();
  return db;
}

// Static files under uploads/ that need a member login (NFR-SEC-03): server.mjs asks this before sending a file.
// 'open' = anyone, 'member' = members only and this request is logged in, 'denied' = members only, not logged in.
export function fileAccess(req, rel) {
  if (!db) return 'open';
  lockedFiles ||= new Set(db.prepare('select url from files where gated = 1').all().map((r) => r.url));
  if (!lockedFiles.has(rel.replace(/^\/+/, ''))) return 'open';
  return sessionUser(db, req, 'member') || sessionUser(db, req, 'admin') ? 'member' : 'denied';
}

/* ── routing ─────────────────────────────────────────────────────────────── */
const routes = [];
const on = (method, pattern, handler) => routes.push({ method, pattern, re: new RegExp(`^${pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`), handler });

export async function handleApi(req, res, url) {
  if (!url.pathname.startsWith('/api/')) return false;
  const p = url.pathname.replace(/\/+$/, '') || '/';
  try {
    const hits = routes.filter((r) => r.re.test(p));
    if (!hits.length) throw notFound('ไม่พบ API นี้');
    const r = hits.find((x) => x.method === req.method || (req.method === 'HEAD' && x.method === 'GET'));
    if (!r) { res.setHeader('Allow', [...new Set(hits.map((x) => x.method))].join(', ')); throw new ApiError(405, 'method_not_allowed', 'ใช้วิธีนี้กับ API นี้ไม่ได้'); }
    if (!['GET', 'HEAD'].includes(req.method)) checkSameOrigin(req);
    const params = Object.fromEntries(Object.entries(r.re.exec(p).groups || {}).map(([k, v]) => [k, decodeURIComponent(v)]));
    await r.handler({ req, res, url, params });
  } catch (e) { sendError(res, e); }
  return true;
}

// public replies: cached by the browser until the content changes
function sendPublic(req, res, body) {
  const tag = `W/"${version}"`;
  if (req.headers['if-none-match'] === tag) { res.writeHead(304, { ETag: tag, 'Cache-Control': 'no-cache' }); res.end(); return; }
  send(res, 200, body, { ETag: tag, 'Cache-Control': 'no-cache' });
}

/* ── public: what the pages read ─────────────────────────────────────────── */
on('GET', '/api/v1', ({ res }) => send(res, 200, { data: {
  name: 'IPPS website API', version: 1,
  public: ['GET /api/v1/items?q=&cat=&section=&year=&page=&per_page=', 'GET /api/v1/items/:id', 'GET /api/v1/taxonomy', 'GET /api/v1/issues', 'GET /api/v1/links', 'GET /api/v1/videos', 'GET /api/v1/pages/:slug'],
  admin: 'GET /api/v1/admin (needs an administrator session)',
} }));

on('GET', '/api/v1/items', ({ req, res, url }) => {
  const q = (k) => url.searchParams.get(k) || '';
  const all = C.listEntries(db, { q: q('q'), cat: q('cat'), section: q('section'), year: q('year') }).map((x) => x.entry);
  if (!url.searchParams.has('page')) return sendPublic(req, res, { data: all, meta: { total: all.length } }); // the whole list (what the pages use)
  const pg = pageArgs(url, { perPage: 20, maxPerPage: 100 });
  sendPublic(req, res, { data: all.slice(pg.offset, pg.offset + pg.per), meta: pageMeta(all.length, pg) });
});

on('GET', '/api/v1/items/:id', ({ req, res, url, params }) => {
  const it = C.getItem(db, params.id);
  const staff = sessionUser(db, req, 'admin');
  const preview = url.searchParams.get('preview') === '1' && can(staff, 'content.read');
  if (!it || (it.row.status !== 'published' && !preview)) throw notFound('ไม่พบเนื้อหาที่ต้องการ');
  const detail = C.toDetail(it.row, it.atts.map((a) => C.attachmentOut(a)));
  if (preview) return send(res, 200, { data: { ...detail, status: it.row.status } });
  sendPublic(req, res, { data: detail });
});

on('GET', '/api/v1/taxonomy', ({ req, res }) => sendPublic(req, res, { data: C.taxonomy(db) }));
on('GET', '/api/v1/issues', ({ req, res }) => {
  const locked = new Set(db.prepare('select url from files where gated = 1').all().map((r) => r.url));
  // pdfGated: the newsletter's PDF needs a member login (to read as e-Book and to download)
  sendPublic(req, res, { data: db.prepare('select data from issues order by seq').all().map((r) => { const x = JSON.parse(r.data); return x.pdf ? { ...x, pdfGated: locked.has(x.pdf) } : x; }) });
});
on('GET', '/api/v1/links', ({ req, res }) => sendPublic(req, res, { data: db.prepare('select title, url, host from links order by sort, id').all().map((r) => ({ ...r })) }));
on('GET', '/api/v1/videos', ({ req, res }) => sendPublic(req, res, { data: db.prepare('select * from videos order by sort, id').all().map(videoOut) }));
on('GET', '/api/v1/pages/:slug', ({ req, res, params }) => {
  const p = db.prepare('select title, html from pages where slug = ?').get(params.slug);
  if (!p) throw notFound('ไม่พบหน้านี้');
  sendPublic(req, res, { data: { title: p.title, html: p.html } });
});
const videoOut = (v) => ({ id: v.youtube_id, title: v.title, thumb: v.thumb, ...(v.file ? { file: v.file } : {}) });

/* ── administrators: first account, log in / out ─────────────────────────── */
const adminCount = () => db.prepare("select count(*) n from users where role = 'admin' and status = 'active'").get().n;

on('GET', '/api/v1/admin/setup', ({ res }) => send(res, 200, { data: { needed: adminCount() === 0, code_file: path.relative(SITE_DIR, SETUP_FILE).split(path.sep).join('/') } }));
on('POST', '/api/v1/admin/setup', async ({ req, res }) => {
  // the first Super Admin: only while there is none, and only with the one-time code from the server
  if (adminCount() > 0) throw new ApiError(409, 'already_set_up', 'ตั้งค่าผู้ดูแลระบบคนแรกไปแล้ว');
  limiter.check(`setup:${clientIp(req)}`, 10, 15 * 60e3);
  const b = await readJson(req);
  const given = String(b.setup_code || '').trim().toUpperCase().replace(/\s/g, '');
  const want = String(setupCode || '');
  if (!want || given.length !== want.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(want))) {
    throw invalid([{ field: 'setup_code', message: 'รหัสตั้งค่าไม่ถูกต้อง ดูรหัสในหน้าต่างที่รันเซิร์ฟเวอร์ หรือไฟล์ server/data/setup-code.txt' }]);
  }
  const user = await createStaff(b, 'admin', null);
  prepareSetupCode(); // the code is used up
  startSession(db, req, res, user, 'admin');
  send(res, 201, { data: publicUser(user) });
});

on('POST', '/api/v1/admin/auth/login', async ({ req, res }) => {
  const b = await readJson(req);
  const email = String(b.email || '').trim().toLowerCase();
  // behind nginx/IIS the visitor's address comes from X-Forwarded-For (IPPS_TRUST_PROXY=1), see clientIp()
  limiter.check(`ip:${clientIp(req)}`, 50, 15 * 60e3);
  limiter.check(`login:${clientIp(req)}:${email}`, 10, 15 * 60e3);
  const u = db.prepare("select * from users where email = ? and role in ('admin', 'editor')").get(email);
  if (!u || !(await verifyPassword(b.password, u.pass_hash))) throw new ApiError(401, 'wrong_login', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  if (u.status !== 'active') throw new ApiError(403, 'suspended', 'บัญชีนี้ถูกระงับ กรุณาติดต่อผู้ดูแลระบบสูงสุด');
  limiter.reset(`login:${clientIp(req)}:${email}`);
  startSession(db, req, res, u, 'admin');
  C.audit(db, u.id, 'admin.login', u.email);
  send(res, 200, { data: publicUser(u) });
});
on('POST', '/api/v1/admin/auth/logout', ({ req, res }) => { endSession(db, req, res, 'admin'); send(res, 204); });
on('GET', '/api/v1/admin/me', ({ req, res }) => send(res, 200, { data: { ...publicUser(requireAdmin(db, req)), settings: SETTINGS } }));
on('PATCH', '/api/v1/admin/me/password', async ({ req, res }) => {
  const u = requireAdmin(db, req);
  const b = await readJson(req);
  if (!(await verifyPassword(b.current_password, u.pass_hash))) throw invalid([{ field: 'current_password', message: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' }]);
  const p = passwordProblems(b.new_password);
  if (p.length) throw invalid([{ field: 'new_password', message: `รหัสผ่านต้อง${p.join(' ')}` }]);
  db.prepare('update users set pass_hash = ? where id = ?').run(await hashPassword(b.new_password), u.id);
  C.audit(db, u.id, 'admin.password', u.email);
  send(res, 204);
});

/* ── staff accounts (Super Admin only) ────────────────────────────────────── */
async function createStaff(b, role, byId) {
  const email = String(b.email || '').trim().toLowerCase();
  const errors = [];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push({ field: 'email', message: 'อีเมลไม่ถูกต้อง' });
  if (!String(b.first_name || '').trim()) errors.push({ field: 'first_name', message: 'กรุณากรอกชื่อ' });
  const p = passwordProblems(b.password);
  if (p.length) errors.push({ field: 'password', message: `รหัสผ่านต้อง${p.join(' ')}` });
  if (!['admin', 'editor'].includes(role)) errors.push({ field: 'role', message: 'สิทธิ์ต้องเป็น admin หรือ editor' });
  if (errors.length) throw invalid(errors);
  if (db.prepare('select 1 from users where email = ?').get(email)) throw new ApiError(409, 'email_taken', 'อีเมลนี้มีบัญชีอยู่แล้ว');
  const id = db.prepare('insert into users (email, pass_hash, first_name, last_name, role) values (?, ?, ?, ?, ?)')
    .run(email, await hashPassword(b.password), String(b.first_name).trim(), String(b.last_name || '').trim(), role).lastInsertRowid;
  C.audit(db, byId, 'admin.create', email, role);
  return db.prepare('select * from users where id = ?').get(id);
}

on('GET', '/api/v1/admin/users', ({ req, res }) => {
  requireAdmin(db, req, 'admins.manage');
  send(res, 200, { data: db.prepare("select * from users where role in ('admin', 'editor') order by role, email").all().map(publicUser) });
});
on('POST', '/api/v1/admin/users', async ({ req, res }) => {
  const me = requireAdmin(db, req, 'admins.manage');
  const b = await readJson(req);
  const u = await createStaff(b, b.role, me.id);
  send(res, 201, { data: publicUser(u) }, { Location: `/api/v1/admin/users/${u.id}` });
});
on('PATCH', '/api/v1/admin/users/:id', async ({ req, res, params }) => {
  const me = requireAdmin(db, req, 'admins.manage');
  const u = db.prepare("select * from users where id = ? and role in ('admin', 'editor')").get(Number(params.id));
  if (!u) throw notFound('ไม่พบผู้ดูแลระบบนี้');
  const b = await readJson(req);
  const role = b.role ?? u.role, status = b.status ?? u.status;
  if (!['admin', 'editor'].includes(role) || !['active', 'suspended'].includes(status)) throw invalid([{ field: 'role', message: 'ค่าไม่ถูกต้อง' }]);
  // there must always be one active Super Admin, and nobody locks themselves out
  if (u.role === 'admin' && u.status === 'active' && (role !== 'admin' || status !== 'active') && adminCount() <= 1) throw new ApiError(409, 'last_admin', 'ต้องมีผู้ดูแลระบบสูงสุดที่ใช้งานได้อย่างน้อย 1 คน');
  if (u.id === me.id && status !== 'active') throw new ApiError(409, 'self', 'ระงับบัญชีของตัวเองไม่ได้');
  const fields = { role, status, first_name: String(b.first_name ?? u.first_name).trim(), last_name: String(b.last_name ?? u.last_name).trim() };
  if (b.password) {
    const p = passwordProblems(b.password);
    if (p.length) throw invalid([{ field: 'password', message: `รหัสผ่านต้อง${p.join(' ')}` }]);
    fields.pass_hash = await hashPassword(b.password);
  }
  db.prepare(`update users set ${Object.keys(fields).map((k) => `${k} = ?`).join(', ')} where id = ?`).run(...Object.values(fields), u.id);
  if (status !== 'active' || b.password || role !== u.role) endAllSessions(db, u.id);
  C.audit(db, me.id, 'admin.update', u.email, JSON.stringify({ role, status, password: !!b.password }));
  send(res, 200, { data: publicUser(db.prepare('select * from users where id = ?').get(u.id)) });
});

/* ── content (REQ-CMS-01/02) ──────────────────────────────────────────────── */
on('GET', '/api/v1/admin/categories', ({ req, res }) => {
  requireAdmin(db, req, 'content.read');
  const n = new Map(db.prepare('select cat, status, count(*) n from items group by cat, status').all().map((r) => [`${r.cat}|${r.status}`, r.n]));
  const sections = db.prepare('select * from sections order by sort').all().map((s) => ({ slug: s.slug, th: s.th, en: s.en }));
  const cats = db.prepare('select * from categories order by sort').all().map((c) => ({ slug: c.slug, section: c.section, th: c.th, en: c.en, published: n.get(`${c.slug}|published`) || 0, drafts: n.get(`${c.slug}|draft`) || 0 }));
  send(res, 200, { data: { sections, cats } });
});

on('GET', '/api/v1/admin/items', ({ req, res, url }) => {
  requireAdmin(db, req, 'content.read');
  const q = (k) => url.searchParams.get(k) || '';
  const status = ['published', 'draft'].includes(q('status')) ? q('status') : 'all';
  let rows = C.listEntries(db, { q: q('q'), cat: q('cat'), section: q('section'), year: q('year'), status });
  const sort = q('sort');
  if (sort === '-updated_at') rows = rows.sort((a, b) => (b.row.updated_at > a.row.updated_at ? 1 : -1));
  const pg = pageArgs(url, { perPage: 25, maxPerPage: 100 });
  const cats = Object.fromEntries(db.prepare('select slug, th from categories').all().map((c) => [c.slug, c.th]));
  const groupSize = new Map(db.prepare('select g, count(*) n from items where g is not null group by g').all().map((r) => [r.g, r.n]));
  send(res, 200, {
    data: rows.slice(pg.offset, pg.offset + pg.per).map(({ row, entry }) => ({
      id: row.id, title: row.title, cat: row.cat, cat_th: cats[row.cat] || row.cat, section: row.section, date: row.date, status: row.status,
      thumb: entry.thumb || entry.page || '', ar: entry.ar || null, files: entry.files, updated_at: row.updated_at, copies: row.g ? groupSize.get(row.g) : 1,
    })),
    meta: pageMeta(rows.length, pg),
  });
});

function adminItem(id) {
  const it = C.getItem(db, id);
  if (!it) throw notFound('ไม่พบเนื้อหานี้');
  const d = C.toDetail(it.row, it.atts.map((a) => C.attachmentOut(a, true)));
  const extra = JSON.parse(it.row.extra || '{}');
  const copies = it.row.g ? db.prepare('select id, cat from items where g = ? order by r').all(it.row.g).map((x) => ({ ...x })) : [];
  const revisions = db.prepare('select count(*) n from item_revisions where item_id = ?').get(id).n;
  return { ...d, status: it.row.status, ar: extra.ar ?? null, page: extra.page || '', created_at: it.row.created_at, updated_at: it.row.updated_at, copies, revisions };
}
on('GET', '/api/v1/admin/items/:id', ({ req, res, params }) => { requireAdmin(db, req, 'content.read'); send(res, 200, { data: adminItem(params.id) }); });

// check and tidy what the editor sent; returns the columns to write
function itemFields(b, current, user) {
  const errors = [];
  const out = {};
  const str = (k, max, required) => {
    if (b[k] === undefined) return;
    const v = String(b[k] ?? '').trim();
    if (required && !v) errors.push({ field: k, message: 'กรุณากรอกข้อมูลนี้' });
    else if (v.length > max) errors.push({ field: k, message: `ยาวเกิน ${max} ตัวอักษร` });
    else out[k] = v;
  };
  str('title', 300, true); str('author', 200); str('excerpt', 1000);
  if (b.date !== undefined) {
    const v = String(b.date || '').trim();
    if (v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v)))) errors.push({ field: 'date', message: 'วันที่ต้องเป็นรูปแบบ ปปปป-ดด-วว (ค.ศ.)' });
    else out.date = v;
  }
  if (b.cat !== undefined) {
    const c = db.prepare('select * from categories where slug = ?').get(String(b.cat));
    if (!c) errors.push({ field: 'cat', message: 'ไม่พบหมวดนี้' }); else { out.cat = c.slug; out.section = c.section; }
  }
  if (b.status !== undefined) {
    if (!['published', 'draft'].includes(b.status)) errors.push({ field: 'status', message: 'สถานะต้องเป็น published หรือ draft' });
    else if (b.status === 'published' && current?.status !== 'published' && !(can(user, 'content.publish') && (user.role === 'admin' || SETTINGS.editorCanPublish))) throw new ApiError(403, 'forbidden', 'บัญชีนี้เผยแพร่เนื้อหาไม่ได้ บันทึกเป็นฉบับร่างแล้วให้ผู้ดูแลระบบสูงสุดเผยแพร่');
    else out.status = b.status;
  }
  if (b.html !== undefined) {
    const html = cleanHtml(b.html);
    if (html.length > 3 * 1024 * 1024) errors.push({ field: 'html', message: 'เนื้อหายาวเกินไป' }); else out.html = html;
  }
  if (b.thumb !== undefined) {
    const v = String(b.thumb || '').trim();
    if (v && !/^(uploads\/[^?#]+|https:\/\/[^\s]+)$/.test(v)) errors.push({ field: 'thumb', message: 'รูปต้องเป็นไฟล์ที่อัปโหลด หรือที่อยู่ https' }); else out.thumb = v;
  }
  if (errors.length) throw invalid(errors);
  // no excerpt given: the start of the text (the lists show it under the title)
  const wantsExcerpt = out.excerpt === '' || (out.excerpt === undefined && !current?.excerpt && out.html !== undefined);
  if (wantsExcerpt) out.excerpt = String(out.html ?? current?.html ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220);
  return out;
}

// writes the fields to one row; keeps extra/detail in step (picture shape, word count …)
function writeItem(id, f, userId, current) {
  const extra = JSON.parse(current?.extra || '{}');
  const detail = JSON.parse(current?.detail || '{}');
  if (f.thumb !== undefined && f.thumb !== (current?.thumb || '')) {
    delete extra.orig; delete extra.thumbBig; // they belonged to the old picture
    if (f.thumb) {
      if (extra.arBefore === undefined && !current?.thumb) extra.arBefore = extra.ar ?? null;
      const size = f.thumb.startsWith('uploads/') ? imageSize(path.join(SITE_DIR, f.thumb)) : null;
      if (size?.w && size?.h) extra.ar = +(size.w / size.h).toFixed(3);
    } else if (extra.arBefore !== undefined) { if (extra.arBefore == null) delete extra.ar; else extra.ar = extra.arBefore; delete extra.arBefore; }
  }
  if (f.html !== undefined) detail.words = C.wordsOf(f.html);
  const cols = { ...f, extra: JSON.stringify(extra), detail: JSON.stringify(detail), updated_at: now(), updated_by: userId };
  if (f.date !== undefined && f.date !== current?.date) cols.seq = C.seqForDate(db, f.date, id);
  db.prepare(`update items set ${Object.keys(cols).map((k) => `${k} = ?`).join(', ')} where id = ?`).run(...Object.values(cols), id);
}

on('POST', '/api/v1/admin/items', async ({ req, res }) => {
  const user = requireAdmin(db, req, 'content.write');
  const b = await readJson(req);
  if (b.cat === undefined) throw invalid([{ field: 'cat', message: 'กรุณาเลือกหมวด' }]);
  const f = itemFields({ status: 'draft', ...b }, null, user);
  let id = `n${Math.floor(Date.now() / 1000)}`;
  while (db.prepare('select 1 from items where id = ?').get(id)) id = `n${Number(id.slice(1)) + 1}`;
  tx(db, () => {
    db.prepare(`insert into items (id, section, cat, title, status, seq, extra, detail, created_by, updated_by)
      values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(id, f.section, f.cat, f.title, f.status || 'draft', C.seqForDate(db, f.date || ''), JSON.stringify({ video: '' }),
      JSON.stringify({ oldKey: 'cms', images: [], videos: [], oldUrl: '', issues: [] }), user.id, user.id);
    const row = db.prepare('select * from items where id = ?').get(id);
    writeItem(id, f, user.id, row);
    C.audit(db, user.id, 'item.create', id, f.title);
  });
  changed();
  send(res, 201, { data: adminItem(id) }, { Location: `/api/v1/admin/items/${id}` });
});

on('PATCH', '/api/v1/admin/items/:id', async ({ req, res, params }) => {
  const user = requireAdmin(db, req, 'content.write');
  const current = db.prepare('select * from items where id = ?').get(params.id);
  if (!current) throw notFound('ไม่พบเนื้อหานี้');
  const b = await readJson(req);
  if (b.updated_at && b.updated_at !== current.updated_at) throw new ApiError(409, 'edited_elsewhere', 'มีคนบันทึกเรื่องนี้ไปก่อนหน้า กรุณาเปิดใหม่เพื่อดูฉบับล่าสุดก่อนแก้ไข');
  const f = itemFields(b, current, user);
  // the same article in other categories gets the same text (unless the editor turned that off)
  const shared = ['title', 'author', 'date', 'excerpt', 'thumb', 'html', 'status'];
  const siblings = current.g && b.apply_to_copies !== false ? db.prepare('select * from items where g = ? and id <> ?').all(current.g, current.id) : [];
  tx(db, () => {
    C.saveRevision(db, current.id, user.id);
    writeItem(current.id, f, user.id, current);
    const common = Object.fromEntries(Object.entries(f).filter(([k]) => shared.includes(k)));
    for (const s of siblings) if (Object.keys(common).length) { C.saveRevision(db, s.id, user.id); writeItem(s.id, common, user.id, s); }
    C.audit(db, user.id, 'item.update', current.id, Object.keys(f).join(','));
  });
  changed();
  send(res, 200, { data: adminItem(current.id) });
});

on('DELETE', '/api/v1/admin/items/:id', ({ req, res, params }) => {
  const user = requireAdmin(db, req, 'content.delete');
  const current = db.prepare('select * from items where id = ?').get(params.id);
  if (!current) throw notFound('ไม่พบเนื้อหานี้');
  tx(db, () => {
    C.saveRevision(db, current.id, user.id); // the last version stays restorable from the bin
    db.prepare('delete from items where id = ?').run(current.id);
    C.audit(db, user.id, 'item.delete', current.id, current.title);
  });
  changed();
  send(res, 204);
});

on('GET', '/api/v1/admin/items/:id/revisions', ({ req, res, params }) => {
  requireAdmin(db, req, 'content.read');
  const rows = db.prepare(`select r.id, r.saved_at, r.snapshot, u.first_name, u.email from item_revisions r left join users u on u.id = r.saved_by
    where r.item_id = ? order by r.id desc limit 50`).all(params.id);
  send(res, 200, { data: rows.map((r) => { const s = JSON.parse(r.snapshot); return { id: r.id, saved_at: r.saved_at, saved_by: r.first_name || r.email || 'นำเข้าจากเว็บเดิม', title: s.title, status: s.status, words: C.wordsOf(s.html) }; }) });
});

function restoreSnapshot(s, userId) {
  const { attachments = [], ...row } = s;
  const cols = ['id', 'section', 'cat', 'title', 'author', 'date', 'excerpt', 'thumb', 'html', 'status', 'seq', 'g', 'r', 'extra', 'detail', 'created_at', 'created_by'];
  if (!db.prepare('select 1 from categories where slug = ?').get(row.cat)) throw new ApiError(409, 'category_gone', 'หมวดเดิมของเรื่องนี้ไม่มีแล้ว');
  if (db.prepare('select 1 from items where id = ?').get(row.id)) { C.saveRevision(db, row.id, userId); db.prepare('delete from items where id = ?').run(row.id); }
  db.prepare(`insert into items (${cols.join(', ')}, updated_at, updated_by) values (${cols.map(() => '?').join(', ')}, ?, ?)`).run(...cols.map((k) => row[k] ?? null), now(), userId);
  for (const a of attachments) db.prepare('insert into attachments (item_id, sort, name, url, type, local, pages, size, info, gated) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(row.id, a.sort, a.name, a.url, a.type, a.local, a.pages, a.size, a.info, a.gated);
  C.ensureFiles(db); // a file that came back gets its row (an existing row keeps its current switch)
}
on('POST', '/api/v1/admin/items/:id/revisions/:rev/restore', ({ req, res, params }) => {
  const user = requireAdmin(db, req, 'content.write');
  const r = db.prepare('select * from item_revisions where id = ? and item_id = ?').get(Number(params.rev), params.id);
  if (!r) throw notFound('ไม่พบฉบับที่เลือก');
  tx(db, () => { restoreSnapshot(JSON.parse(r.snapshot), user.id); C.audit(db, user.id, 'item.restore', params.id, `revision ${r.id}`); });
  changed();
  send(res, 200, { data: adminItem(params.id) });
});

on('GET', '/api/v1/admin/trash', ({ req, res }) => {
  requireAdmin(db, req, 'content.delete');
  const rows = db.prepare(`select r.* from item_revisions r join (select item_id, max(id) id from item_revisions group by item_id) last on last.id = r.id
    where r.item_id not in (select id from items) order by r.id desc limit 200`).all();
  send(res, 200, { data: rows.map((r) => { const s = JSON.parse(r.snapshot); return { id: s.id, title: s.title, cat: s.cat, deleted_at: r.saved_at, revision: r.id }; }) });
});
on('POST', '/api/v1/admin/trash/:id/restore', ({ req, res, params }) => {
  const user = requireAdmin(db, req, 'content.delete');
  if (db.prepare('select 1 from items where id = ?').get(params.id)) throw new ApiError(409, 'exists', 'เรื่องนี้ไม่ได้อยู่ในถังขยะ');
  const r = db.prepare('select * from item_revisions where item_id = ? order by id desc limit 1').get(params.id);
  if (!r) throw notFound('ไม่พบเรื่องนี้ในถังขยะ');
  tx(db, () => { restoreSnapshot(JSON.parse(r.snapshot), user.id); C.audit(db, user.id, 'item.undelete', params.id); });
  changed();
  send(res, 200, { data: adminItem(params.id) });
});

/* ── files (REQ-FILE-01/02) ──────────────────────────────────────────────── */
on('POST', '/api/v1/admin/uploads', async ({ req, res, url }) => {
  const user = requireAdmin(db, req, 'files.write');
  const kind = url.searchParams.get('kind') || '';
  const name = url.searchParams.get('name') || '';
  limiter.check(`upload:${user.id}`, 120, 10 * 60e3);
  const f = await saveUpload(req, kind, name);
  db.prepare('insert into uploads (path, original_name, mime, size, kind, uploaded_by) values (?, ?, ?, ?, ?, ?)').run(f.path, name.slice(0, 300), f.mime, f.size, kind, user.id);
  const size = kind === 'image' ? imageSize(path.join(SITE_DIR, f.path)) : null;
  C.audit(db, user.id, 'upload', f.path, name);
  send(res, 201, { data: { url: f.path, mime: f.mime, size: f.size, name, ...(size ? { width: size.w, height: size.h } : {}) } });
});

// changes to one item's files also go to its copies in other categories (they always share their files)
function syncCopiesFiles(itemId) {
  const it = db.prepare('select g from items where id = ?').get(itemId);
  if (!it?.g) return;
  const atts = db.prepare('select * from attachments where item_id = ? order by sort, id').all(itemId);
  for (const s of db.prepare('select id from items where g = ? and id <> ?').all(it.g, itemId)) {
    db.prepare('delete from attachments where item_id = ?').run(s.id);
    for (const a of atts) db.prepare('insert into attachments (item_id, sort, name, url, type, local, pages, size, info, gated) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(s.id, a.sort, a.name, a.url, a.type, a.local, a.pages, a.size, a.info, a.gated);
  }
}
const touch = (itemId, userId) => db.prepare('update items set updated_at = ?, updated_by = ? where id = ?').run(now(), userId, itemId);
// REQ-FILE-02: "members only" belongs to the file, wherever it is attached (the files table is what the server checks)
export function setFileGated(url, gated, userId) {
  db.prepare(`insert into files (url, gated, updated_at, updated_by) values (?, ?, ?, ?)
    on conflict(url) do update set gated = excluded.gated, updated_at = excluded.updated_at, updated_by = excluded.updated_by`).run(url, gated ? 1 : 0, now(), userId ?? null);
  db.prepare('update attachments set gated = ? where url = ?').run(gated ? 1 : 0, url);
}

on('POST', '/api/v1/admin/items/:id/attachments', async ({ req, res, params }) => {
  const user = requireAdmin(db, req, 'files.write');
  if (!db.prepare('select 1 from items where id = ?').get(params.id)) throw notFound('ไม่พบเนื้อหานี้');
  const b = await readJson(req);
  const url = String(b.url || '');
  const up = db.prepare('select * from uploads where path = ?').get(url);
  if (!up || up.kind !== 'document') throw invalid([{ field: 'url', message: 'อัปโหลดไฟล์เอกสารก่อน แล้วจึงแนบ' }]);
  const name = String(b.name || up.original_name || 'เอกสาร').trim().slice(0, 200);
  const sort = (db.prepare('select max(sort) m from attachments where item_id = ?').get(params.id).m ?? -1) + 1;
  tx(db, () => {
    C.saveRevision(db, params.id, user.id);
    db.prepare('insert into attachments (item_id, sort, name, url, type, local, size, info, gated) values (?, ?, ?, ?, ?, 1, ?, ?, ?)')
      .run(params.id, sort, name, url, path.extname(url).slice(1).toLowerCase(), up.size, b.info ? 1 : 0, b.gated === false ? 0 : 1);
    setFileGated(url, b.gated !== false, user.id);
    touch(params.id, user.id); syncCopiesFiles(params.id);
    C.audit(db, user.id, 'attachment.add', params.id, url);
  });
  changed();
  send(res, 201, { data: adminItem(params.id) });
});

// new order of an item's files: {ids: [attachment ids in the order to show]} (one revision for the whole move)
on('PUT', '/api/v1/admin/items/:id/attachments/order', async ({ req, res, params }) => {
  const user = requireAdmin(db, req, 'files.write');
  if (!db.prepare('select 1 from items where id = ?').get(params.id)) throw notFound('ไม่พบเนื้อหานี้');
  const b = await readJson(req);
  const have = db.prepare('select id from attachments where item_id = ?').all(params.id).map((a) => a.id).sort((x, y) => x - y);
  const ids = Array.isArray(b.ids) ? b.ids.map(Number) : [];
  if (ids.length !== have.length || [...ids].sort((x, y) => x - y).some((v, i) => v !== have[i])) throw invalid([{ field: 'ids', message: 'ต้องระบุไฟล์ทุกไฟล์ของเรื่องนี้ ไฟล์ละครั้ง' }]);
  tx(db, () => {
    C.saveRevision(db, params.id, user.id);
    ids.forEach((aid, pos) => db.prepare('update attachments set sort = ? where id = ?').run(pos, aid));
    touch(params.id, user.id); syncCopiesFiles(params.id);
    C.audit(db, user.id, 'attachment.order', params.id, ids.join(','));
  });
  changed();
  send(res, 200, { data: adminItem(params.id) });
});

on('PATCH', '/api/v1/admin/attachments/:aid', async ({ req, res, params }) => {
  const user = requireAdmin(db, req, 'files.write');
  const a = db.prepare('select * from attachments where id = ?').get(Number(params.aid));
  if (!a) throw notFound('ไม่พบไฟล์นี้');
  const b = await readJson(req);
  const f = {};
  if (b.name !== undefined) { const v = String(b.name).trim(); if (!v || v.length > 200) throw invalid([{ field: 'name', message: 'ชื่อไฟล์ต้องมี 1–200 ตัวอักษร' }]); f.name = v; }
  if (b.gated !== undefined) f.gated = b.gated ? 1 : 0;                 // REQ-FILE-02: members only, per file
  if (b.sort !== undefined) f.sort = Number(b.sort) || 0;
  if (!Object.keys(f).length) throw invalid([{ field: 'name', message: 'ไม่มีข้อมูลที่จะแก้' }]);
  tx(db, () => {
    C.saveRevision(db, a.item_id, user.id);
    db.prepare(`update attachments set ${Object.keys(f).map((k) => `${k} = ?`).join(', ')} where id = ?`).run(...Object.values(f), a.id);
    if (f.gated !== undefined && a.local) setFileGated(a.url, f.gated, user.id); // every article with this file
    touch(a.item_id, user.id); syncCopiesFiles(a.item_id);
    C.audit(db, user.id, 'attachment.update', a.item_id, JSON.stringify(f));
  });
  changed();
  send(res, 200, { data: adminItem(a.item_id) });
});

on('DELETE', '/api/v1/admin/attachments/:aid', ({ req, res, params }) => {
  const user = requireAdmin(db, req, 'files.write');
  const a = db.prepare('select * from attachments where id = ?').get(Number(params.aid));
  if (!a) throw notFound('ไม่พบไฟล์นี้');
  tx(db, () => {
    C.saveRevision(db, a.item_id, user.id); // the file itself stays on disk, so the old version can be restored
    db.prepare('delete from attachments where id = ?').run(a.id);
    touch(a.item_id, user.id); syncCopiesFiles(a.item_id);
    C.audit(db, user.id, 'attachment.delete', a.item_id, a.url);
  });
  changed();
  send(res, 200, { data: adminItem(a.item_id) });
});

/* ── pages, videos ───────────────────────────────────────────────────────── */
on('GET', '/api/v1/admin/pages/:slug', ({ req, res, params }) => {
  requireAdmin(db, req, 'pages.write');
  const p = db.prepare('select * from pages where slug = ?').get(params.slug);
  if (!p) throw notFound('ไม่พบหน้านี้');
  send(res, 200, { data: { ...p } });
});
on('PUT', '/api/v1/admin/pages/:slug', async ({ req, res, params }) => {
  const user = requireAdmin(db, req, 'pages.write');
  if (!db.prepare('select 1 from pages where slug = ?').get(params.slug)) throw notFound('ไม่พบหน้านี้');
  const b = await readJson(req);
  const title = String(b.title ?? '').trim().slice(0, 300);
  const html = cleanHtml(b.html);
  db.prepare('update pages set title = ?, html = ?, updated_at = ?, updated_by = ? where slug = ?').run(title, html, now(), user.id, params.slug);
  C.audit(db, user.id, 'page.update', params.slug);
  changed();
  send(res, 200, { data: { ...db.prepare('select * from pages where slug = ?').get(params.slug) } });
});

function videoFields(b) {
  const errors = [];
  const title = String(b.title ?? '').trim();
  const yt = String(b.youtube_id ?? '').trim();
  const file = String(b.file ?? '').trim();
  if (!title) errors.push({ field: 'title', message: 'กรุณากรอกชื่อวิดีโอ' });
  if (yt && !/^[\w-]{6,20}$/.test(yt)) errors.push({ field: 'youtube_id', message: 'รหัสคลิป YouTube ไม่ถูกต้อง' });
  if (file && !/^uploads\/[^?#]+\.(mp4|webm)$/i.test(file)) errors.push({ field: 'file', message: 'ไฟล์วิดีโอต้องเป็น .mp4 หรือ .webm ที่อัปโหลดแล้ว' });
  if (!yt && !file) errors.push({ field: 'youtube_id', message: 'ใส่รหัสคลิป YouTube หรืออัปโหลดไฟล์อย่างใดอย่างหนึ่ง' });
  if (errors.length) throw invalid(errors);
  return { title, youtube_id: yt, file, thumb: String(b.thumb ?? '').trim() || (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : '') };
}
const videoAdminOut = (v) => ({ id: v.id, title: v.title, youtube_id: v.youtube_id, thumb: v.thumb, file: v.file, sort: v.sort });
on('GET', '/api/v1/admin/videos', ({ req, res }) => { requireAdmin(db, req, 'videos.write'); send(res, 200, { data: db.prepare('select * from videos order by sort, id').all().map(videoAdminOut) }); });
on('POST', '/api/v1/admin/videos', async ({ req, res }) => {
  const user = requireAdmin(db, req, 'videos.write');
  const f = videoFields(await readJson(req));
  const sort = (db.prepare('select max(sort) m from videos').get().m ?? -1) + 1;
  const id = db.prepare('insert into videos (sort, youtube_id, title, thumb, file) values (?, ?, ?, ?, ?)').run(sort, f.youtube_id, f.title, f.thumb, f.file).lastInsertRowid;
  C.audit(db, user.id, 'video.create', String(id), f.title);
  changed();
  send(res, 201, { data: videoAdminOut(db.prepare('select * from videos where id = ?').get(id)) });
});
on('PATCH', '/api/v1/admin/videos/:id', async ({ req, res, params }) => {
  const user = requireAdmin(db, req, 'videos.write');
  const v = db.prepare('select * from videos where id = ?').get(Number(params.id));
  if (!v) throw notFound('ไม่พบวิดีโอนี้');
  const b = await readJson(req);
  const f = videoFields({ ...videoAdminOut(v), ...b, thumb: b.thumb ?? (b.youtube_id && b.youtube_id !== v.youtube_id ? '' : v.thumb) });
  const sort = b.sort !== undefined ? Number(b.sort) || 0 : v.sort;
  db.prepare('update videos set title = ?, youtube_id = ?, file = ?, thumb = ?, sort = ? where id = ?').run(f.title, f.youtube_id, f.file, f.thumb, sort, v.id);
  C.audit(db, user.id, 'video.update', String(v.id), f.title);
  changed();
  send(res, 200, { data: videoAdminOut(db.prepare('select * from videos where id = ?').get(v.id)) });
});
on('DELETE', '/api/v1/admin/videos/:id', ({ req, res, params }) => {
  const user = requireAdmin(db, req, 'videos.write');
  const v = db.prepare('select * from videos where id = ?').get(Number(params.id));
  if (!v) throw notFound('ไม่พบวิดีโอนี้');
  db.prepare('delete from videos where id = ?').run(v.id);
  C.audit(db, user.id, 'video.delete', String(v.id), v.title);
  changed();
  send(res, 204);
});

/* ── overview (the full dashboard comes with the reports) ─────────────────── */
on('GET', '/api/v1/admin/overview', ({ req, res }) => {
  const user = requireAdmin(db, req, 'content.read');
  const byStatus = Object.fromEntries(db.prepare('select status, count(*) n from items group by status').all().map((r) => [r.status, r.n]));
  const bySection = db.prepare(`select s.slug, s.th, count(i.id) n from sections s left join items i on i.section = s.slug and i.status = 'published' group by s.slug order by s.sort`).all().map((r) => ({ ...r }));
  const recent = db.prepare(`select a.at, a.action, a.target, a.detail, u.first_name, u.email from audit_log a left join users u on u.id = a.user_id
    where a.action like 'item.%' or a.action like 'attachment.%' or a.action like 'page.%' or a.action like 'video.%' order by a.id desc limit 12`).all().map((r) => ({ ...r }));
  const titles = new Map();
  for (const r of recent) if (!titles.has(r.target)) titles.set(r.target, db.prepare('select title from items where id = ?').get(r.target)?.title || '');
  send(res, 200, { data: {
    items: { published: byStatus.published || 0, drafts: byStatus.draft || 0 }, sections: bySection,
    files: db.prepare('select count(*) n from files').get().n, members_only_files: db.prepare('select count(*) n from files where gated = 1').get().n,
    staff: db.prepare("select count(*) n from users where role in ('admin', 'editor') and status = 'active'").get().n,
    recent: recent.map((r) => ({ ...r, title: titles.get(r.target) || '' })), you: publicUser(user),
    // members and downloads in the last 30 days, for those who may see the reports (the full dashboard: รายงาน)
    ...(can(user, 'reports.read') ? { people: {
      members: db.prepare("select count(*) n from users where role = 'member'").get().n,
      new_members_30: db.prepare("select count(*) n from users where role = 'member' and created_at >= ?").get(new Date(Date.now() - 30 * 86400e3).toISOString()).n,
      downloads_30: db.prepare('select count(*) n from downloads where at >= ?').get(new Date(Date.now() - 30 * 86400e3).toISOString()).n,
      new_messages: db.prepare("select count(*) n from messages where kind = 'contact' and status = 'new'").get().n,
    } } : {}),
  } });
});

on('GET', '/api/v1/admin/audit', ({ req, res, url }) => {
  requireAdmin(db, req, 'audit.read');
  const pg = pageArgs(url, { perPage: 50, maxPerPage: 200 });
  const total = db.prepare('select count(*) n from audit_log').get().n;
  const rows = db.prepare('select a.*, u.email from audit_log a left join users u on u.id = a.user_id order by a.id desc limit ? offset ?').all(pg.per, pg.offset).map((r) => ({ ...r }));
  send(res, 200, { data: rows, meta: pageMeta(total, pg) });
});

// phase 2: members, downloads, inbox, files, e-mail (server/members.mjs)
registerMemberRoutes({ on, getDb: () => db, limiter, changed, SETTINGS, setFileGated });
// phase 3: report dashboard and Excel/CSV export (server/reports.mjs)
registerReportRoutes({ on, getDb: () => db });

on('GET', '/api/v1/admin', ({ req, res }) => {
  const user = requireAdmin(db, req);
  send(res, 200, { data: { you: publicUser(user), endpoints: routes.filter((r) => r.pattern.startsWith('/api/v1/admin')).map((r) => `${r.method} ${r.pattern}`) } });
});
