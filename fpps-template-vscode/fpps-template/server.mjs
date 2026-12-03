// Local preview server for this copy of www.fpps.or.th — no packages needed:  npm run dev  (or: node server.mjs [port])
// Serves every file exactly as it is on disk. (Vite refuses to open pages whose old HTML has parse errors,
// such as the home page, so it is not used here.) The browser reloads by itself when a file changes.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(process.env.SITE_ROOT || path.dirname(fileURLToPath(import.meta.url)));
let port = Number(process.argv[2] || process.env.PORT || 5173);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.gif': 'image/gif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.bmp': 'image/bmp',
  '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.pdf': 'application/pdf',
};
// Live reload. A browser allows only 6 open connections per server, and every page that keeps its reload
// connection open uses one, so later pages and other tabs stall for seconds. Only the visible page keeps
// it open; when a page becomes visible again the server sends the current version and a page that missed
// a change reloads.
let version = Date.now().toString(36); // changes on every real file change and on every server start
const reloadScript = () => `\n<script>(function(){var v="${version}",s=null;
function open(){if(s||document.hidden)return;try{s=new EventSource("/__reload");s.onmessage=function(e){if(e.data!==v)location.reload()}}catch(e){}}
function close(){if(s){s.close();s=null}}
document.addEventListener("visibilitychange",function(){document.hidden?close():open()});
addEventListener("pagehide",close);addEventListener("pageshow",open);open()})();</script>\n`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clients = new Set();

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`data: ${version}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch { res.writeHead(400).end('Bad request'); return; }
  let file = path.join(ROOT, rel);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
  try { if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html'); } catch { /* 404 below */ }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<meta charset="utf-8"><p>404 — ไม่มีไฟล์ ${esc(rel)} ในสำเนานี้</p><p><a href="/_pages.html">ดูรายการหน้าทั้งหมด</a></p>`);
      return;
    }
    const ext = path.extname(file).toLowerCase();
    if (ext === '.html' || ext === '.htm') data = Buffer.concat([data, Buffer.from(reloadScript())]);
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});

let timer;
try {
  fs.watch(ROOT, { recursive: true }, (event, name) => {
    if (!name || /node_modules/.test(name)) return;
    // Windows also reports a file that was only READ (its last-access time changes), e.g. every image a
    // page loads. Reload only when a file is added/removed/renamed or was really written just now.
    if (event === 'change') {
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
} catch { /* no recursive watch on this system: reload the page by hand */ }

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && port < 5199) { port++; server.listen(port, '127.0.0.1'); }
  else { console.error(e.message); process.exit(1); }
});
server.on('listening', () => {
  console.log(`\n  สำเนาเว็บ fpps.or.th พร้อมใช้งาน\n  ➜  http://localhost:${port}/\n  ➜  http://localhost:${port}/_pages.html  (รายการทุกหน้า)\n\n  แก้ไฟล์แล้วหน้าเว็บจะรีโหลดเอง · หยุดเซิร์ฟเวอร์: Ctrl+C\n`);
});
server.listen(port, '127.0.0.1');
