// Dev server for the IPPS website — no packages needed:  npm run dev   (or: node server.mjs [port] [--root dist])
// - joins partials into pages:  <!--#include file="partials/header.html" -->
// - reloads the browser when a file changes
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
const reloadScript = () => `<script>(function(){var v="${version}",s=null;
function open(){if(s||document.hidden)return;try{s=new EventSource("/__reload");s.onmessage=function(e){if(e.data!==v)location.reload()}}catch(e){}}
function close(){if(s){s.close();s=null}}
document.addEventListener("visibilitychange",function(){document.hidden?close():open()});
addEventListener("pagehide",close);addEventListener("pageshow",open);open()})();</script>`;
const clients = new Set();

function send404(res) {
  const p = path.join(ROOT, '404.html');
  const body = fs.existsSync(p) ? includeAll(fs.readFileSync(p, 'utf8'), ROOT).replace('</body>', reloadScript() + '</body>') : 'Not found';
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(body);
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
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch { res.writeHead(400).end(); return; }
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
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (range) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end(); return; }
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
  if (req.method === 'HEAD') { res.end(); return; }
  fs.createReadStream(file).pipe(res);
});

// Only when run directly (build.mjs imports includeAll from this file)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let timer;
  try {
    fs.watch(ROOT, { recursive: true }, (ev, name) => {
      if (!name || /node_modules|^dist[\\/]/.test(name)) return;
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
    if (e.code === 'EADDRINUSE' && port < 5199) { port++; server.listen(port, '127.0.0.1'); }
    else { console.error(e.message); process.exit(1); }
  });
  server.on('listening', () => {
    console.log(`\n  เว็บไซต์สถาบันนโยบายศึกษา (IPPS) — โหมดพัฒนา\n  ➜  http://localhost:${port}/\n\n  แก้ไฟล์แล้วหน้าเว็บจะรีโหลดเอง · หยุด: Ctrl+C\n`);
  });
  server.listen(port, '127.0.0.1');
}
