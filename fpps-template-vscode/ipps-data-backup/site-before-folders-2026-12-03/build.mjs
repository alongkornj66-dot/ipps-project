// Build a deployable static copy in dist/: every page gets its partials joined in.
// usage: npm run build   →   upload the dist/ folder to any web host
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { includeAll } from './server.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');
// server/ holds the database (password hashes, sessions) and must never be uploaded as plain files;
// admin/ (ระบบหลังบ้าน) only works with the server, so a static copy leaves it out too.
const SKIP = new Set(['dist', 'node_modules', 'partials', 'server', 'admin', 'server.mjs', 'build.mjs', 'package.json', 'package-lock.json', 'README.md', 'DEPLOY.md', '.vscode', '.git', '.gitignore']);

// Not fs.rmSync: on Windows (Node 24) it silently does nothing when the path has Thai characters,
// e.g. "D:\ฝึกงานดินสอ\…", so files removed from the site would stay in dist/. The async rm works.
await fs.promises.rm(DIST, { recursive: true, force: true, maxRetries: 3 });
let pages = 0;
let files = 0;
(function copy(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const src = path.join(dir, e.name);
    const rel = path.relative(ROOT, src);
    if (dir === ROOT && SKIP.has(e.name)) continue;
    const dest = path.join(DIST, rel);
    if (e.isDirectory()) { copy(src); continue; }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (e.name.endsWith('.html')) { fs.writeFileSync(dest, includeAll(fs.readFileSync(src, 'utf8'), ROOT)); pages++; }
    else { fs.copyFileSync(src, dest); files++; }
  }
})(ROOT);
console.log(`dist/ พร้อมแล้ว: ${pages} หน้า, ไฟล์อื่น ${files} ไฟล์`);
if (fs.existsSync(path.join(ROOT, 'server', 'data', 'ipps.sqlite'))) {
  console.log('หมายเหตุ: dist/ เป็นเว็บแบบไฟล์ล้วน ใช้ข้อมูลจาก data/*.json จึงไม่มีสิ่งที่แก้ในระบบหลังบ้าน และไม่มีระบบหลังบ้าน');
  console.log('         ถ้าใช้ระบบหลังบ้าน ให้เปิดเว็บด้วย npm start บนเซิร์ฟเวอร์แทนการอัปโหลด dist/');
}
