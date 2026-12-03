// Server for the IPPS website — no packages needed:  npm run dev   (or: node server.mjs [port] [--root dist] [--prod])
// - the site's API and back office: /api/v1/… and /admin/ (server/api.mjs, database server/data/ipps.sqlite)
// - joins partials into pages:  <!--#include file="partials/header.html" -->
// - reloads the browser when a file changes (not with --prod)
// - supports Range requests (audio seeking, PDF streaming)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const rootArg = argv.indexOf('--root');
const ROOT = path.resolve(HERE, rootArg >= 0 ? argv[rootArg + 1] : '.');
let port = Number(argv.find((a) => /^\d+$/.test(a)) || process.env.PORT || 5173);
const PROD = argv.includes('--prod');
// 127.0.0.1 = only nginx/IIS on the same computer can reach it (the usual setup); HOST=0.0.0.0 for a container
const HOST = process.env.HOST || '127.0.0.1';
let api = null; // the API module, loaded when the server runs (build.mjs only borrows includeAll from this file)
// never served as files: the server's code and database, hidden files (.git …), half-finished uploads,
// the project's notes (README.md, DEPLOY.md)
const PRIVATE = /^\/(server|node_modules)(\/|$)|\/\.|\.(sqlite|sqlite-wal|sqlite-shm|db|part|mjs|md)$/i;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.pdf': 'application/pdf', '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.doc': 'application/msword',
};

// <!--#include file="..." --> (paths relative to the site root), nested up to 5 levels
export function includeAll(html, root, depth = 0) {
  if (depth > 5) return html;
  return html.replace(/<!--#include\s+file="([^"]+)"\s*-->/g, (m, f) => {
    const file = path.join(root, f);
    if (!file.startsWith(root) || !fs.existsSync(file)) return `<!-- include not found: ${f} -->`;
    return includeAll(fs.readFileSync(file, 'utf8'), root, depth + 1);
  });
}

// Live reload. A browser allows only 6 open connections per server, and every page that keeps its reload
// connection open uses one, so later pages and other tabs stall for seconds. Only the visible page keeps
// it open; when a page becomes visible again the server sends the current version and a page that missed
// a change reloads.
let version = Date.now().toString(36); // changes on every real file change and on every server start
const reloadScript = () => (PROD ? '' : `<script>(function(){var v="${version}",s=null;
function open(){if(s||document.hidden)return;try{s=new EventSource("/__reload");s.onmessage=function(e){if(e.data!==v)location.reload()}}catch(e){}}
function close(){if(s){s.close();s=null}}
document.addEventListener("visibilitychange",function(){document.hidden?close():open()});
addEventListener("pagehide",close);addEventListener("pageshow",open);open()})();</script>`);
const clients = new Set();

function send404(res) {
  const p = path.join(ROOT, '404.html');
  const body = fs.existsSync(p) ? includeAll(fs.readFileSync(p, 'utf8'), ROOT).replace('</body>', reloadScript() + '</body>') : 'Not found';
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(body);
}

// someone opened a members-only file directly (e.g. a shared link): a short page that sends them to log in
function sendMembersOnly(req, res) {
  let back = '/';
  try { const r = new URL(req.headers.referer || ''); if (r.host === req.headers.host) back = r.pathname + r.search; } catch { /* no referer */ }
  const login = `/login.html?redirect=${encodeURIComponent(back)}`;
  res.writeHead(401, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(req.method === 'HEAD' ? undefined : `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>ไฟล์สำหรับสมาชิก | สถาบันนโยบายศึกษา</title></head><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#f3f5f9;font-family:Sarabun,Tahoma,sans-serif;color:#1c2333">
<main style="max-width:440px;margin:16px;padding:32px;background:#fff;border-radius:12px;text-align:center;box-shadow:0 4px 24px rgb(0 0 0 / .08)">
<h1 style="font-size:1.4rem;color:#2d378c">ไฟล์นี้สำหรับสมาชิก</h1><p>กรุณาเข้าสู่ระบบหรือสมัครสมาชิก (ฟรี) ก่อนดาวน์โหลด แล้วระบบจะพากลับมาที่หน้าเดิม</p>
<p><a href="${login}" style="display:inline-block;padding:12px 22px;background:#2d378c;color:#fff;border-radius:6px;text-decoration:none">เข้าสู่ระบบ</a>
<a href="/register.html?redirect=${encodeURIComponent(back)}" style="display:inline-block;padding:12px 22px;color:#2d378c">สมัครสมาชิก</a></p></main></body></html>`);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`data: ${version}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  if (api && url.pathname.startsWith('/api/')) { api.handleApi(req, res, url); return; }
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch { res.writeHead(400).end(); return; }
  if (PRIVATE.test(rel) && !/^\/assets\//.test(rel)) return send404(res);
  // NFR-SEC-03: a file marked "members only" in the back office is sent only to a logged-in member (or staff)
  const access = api && rel.startsWith('/uploads/') ? api.fileAccess(req, rel) : 'open';
  if (access === 'denied') return sendMembersOnly(req, res);
  let file = path.join(ROOT, rel);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
  try { if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html'); } catch { /* 404 below */ }
  if (!fs.existsSync(file) || /[\\/](partials|node_modules)[\\/]/.test(path.relative(ROOT, file) + '/') && !file.endsWith('.html')) return send404(res);
  const ext = path.extname(file).toLowerCase();
  const type = TYPES[ext] || 'application/octet-stream';
  if (ext === '.html') {
    const html = includeAll(fs.readFileSync(file, 'utf8'), ROOT).replace('</body>', reloadScript() + '</body>');
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : html);
    return;
  }
  const size = fs.statSync(file).size;
  // a members-only file must never be kept by a shared cache (it depends on who asks)
  const cache = access === 'member' ? 'private, no-store' : 'no-cache';
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (range) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end(); return; }
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': cache });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes', 'Cache-Control': cache });
  if (req.method === 'HEAD') { res.end(); return; }
  fs.createReadStream(file).pipe(res);
});

// Only when run directly (build.mjs imports includeAll from this file)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // --root dist previews the static copy exactly as a plain web host serves it: no database, no API, no back office
  const STATIC = rootArg >= 0;
  if (!STATIC) {
    // links in e-mails must point to the real address, never to whatever Host a request claims
    if (PROD && !process.env.IPPS_SITE_URL) {
      console.error('\n  ต้องตั้ง IPPS_SITE_URL เป็นที่อยู่จริงของเว็บ เช่น IPPS_SITE_URL=https://www.ipps.or.th\n  (IPPS_SITE_URL is required with --prod: it is used in the links of the e-mails)\n');
      process.exit(1);
    }
    api = await import('./server/api.mjs');
    api.initApi({ prod: PROD });
  }
  let timer;
  try {
    if (PROD) throw new Error('no reload with --prod');
    fs.watch(ROOT, { recursive: true }, (ev, name) => {
      // the database and files uploaded in the back office change while people work: they must not reload the pages
      if (!name || /node_modules|^dist[\\/]|^server[\\/]data[\\/]|^uploads[\\/]cms[\\/]|\.(sqlite|sqlite-wal|sqlite-shm|part)$/i.test(name)) return;
      // Windows also reports a file that was only READ (its last-access time changes), e.g. every image a
      // page loads. Reload only when a file is added/removed/renamed or was really written just now.
      if (ev === 'change') {
        let st;
        try { st = fs.statSync(path.join(ROOT, name)); } catch { return; }
        if (st.isDirectory() || Date.now() - st.mtimeMs > 5000) return;
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        version = Date.now().toString(36);
        for (const c of clients) c.write(`data: ${version}\n\n`);
      }, 150);
    });
  } catch { /* no recursive watch: reload by hand */ }
  server.on('error', (e) => {
    // while developing, a busy port moves to the next one; on the real server the port must stay what nginx/IIS expects
    if (e.code === 'EADDRINUSE' && !PROD && port < 5199) { port++; server.listen(port, HOST); }
    else {
      console.error(e.code === 'EADDRINUSE' ? `\n  พอร์ต ${port} ถูกใช้อยู่ ปิดโปรแกรมที่ใช้พอร์ตนี้ หรือตั้ง PORT ใหม่ (port ${port} is in use)\n` : e.message);
      process.exit(1);
    }
  });
  server.on('listening', () => {
    const lines = STATIC ? [`เว็บไซต์ (ไฟล์ล้วนจาก ${argv[rootArg + 1]})   http://localhost:${port}/`]
      : [`เว็บไซต์   http://localhost:${port}/`, `หลังบ้าน   http://localhost:${port}/admin/`, `API       http://localhost:${port}/api/v1`];
    console.log(`\n  เว็บไซต์สถาบันนโยบายศึกษา (IPPS) — ${PROD ? 'โหมดใช้งานจริง' : 'โหมดพัฒนา'}\n${lines.map((l) => `  ➜  ${l}`).join('\n')}\n\n  ${PROD ? '' : 'แก้ไฟล์แล้วหน้าเว็บจะรีโหลดเอง · '}หยุด: Ctrl+C\n`);
  });
  server.listen(port, HOST);
}
