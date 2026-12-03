// npm run backup — a copy of everything that is not in git: the database and the files uploaded in the back office.
// Safe while the site is running: SQLite's VACUUM INTO writes one consistent snapshot of the database.
// Each backup goes to its own folder: server/data/backups/ipps-YYYY-MM-DD-HHMMSS/ (or IPPS_BACKUP_DIR).
// Keeps the newest IPPS_BACKUP_KEEP backups (default 14) and removes older ones made by this script.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DB_FILE, SITE_DIR } from './db.mjs';

const root = process.env.IPPS_BACKUP_DIR || path.join(path.dirname(DB_FILE), 'backups');
const keep = Math.max(1, Number(process.env.IPPS_BACKUP_KEEP) || 14);
const stamp = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', '-').replace(/:/g, ''); // Thai time, to the second
let dir = path.join(root, `ipps-${stamp}`);
for (let k = 2; fs.existsSync(dir); k++) dir = path.join(root, `ipps-${stamp}-${k}`); // two backups in the same second

if (!fs.existsSync(DB_FILE)) { console.error(`ไม่พบฐานข้อมูล ${DB_FILE}`); process.exit(1); }
fs.mkdirSync(dir, { recursive: true });

// 1. the database, as one file
const out = path.join(dir, 'ipps.sqlite');
const db = new DatabaseSync(DB_FILE);
db.exec('pragma busy_timeout = 10000');
db.prepare('vacuum into ?').run(out);
db.close();
const check = new DatabaseSync(out, { readOnly: true });
const ok = check.prepare('pragma integrity_check').get().integrity_check;
const counts = check.prepare(`select (select count(*) from items) items, (select count(*) from users where role = 'member') members,
  (select count(*) from downloads) downloads, (select count(*) from messages) messages`).get();
check.close();
if (ok !== 'ok') { console.error(`สำเนาฐานข้อมูลไม่สมบูรณ์: ${ok}`); process.exit(1); }

// 2. files uploaded in the back office (pictures, PDFs, videos)
const cms = path.join(SITE_DIR, 'uploads', 'cms');
let files = 0;
if (fs.existsSync(cms)) {
  fs.cpSync(cms, path.join(dir, 'uploads-cms'), { recursive: true });
  files = fs.readdirSync(path.join(dir, 'uploads-cms'), { recursive: true }).filter((f) => fs.statSync(path.join(dir, 'uploads-cms', f)).isFile()).length;
}

// 3. older backups made by this script
// (the one just made is never removed; folders of an earlier version of this script, -HHMM, count too)
const old = fs.readdirSync(root).filter((n) => /^ipps-\d{4}-\d{2}-\d{2}-\d{4}(\d\d)?(-\d+)?$/.test(n) && n !== path.basename(dir))
  .sort((a, b) => b.localeCompare(a, 'en', { numeric: true })).slice(keep - 1);
for (const n of old) await fs.promises.rm(path.join(root, n), { recursive: true, force: true });

console.log(`สำรองข้อมูลแล้ว: ${dir}
  ฐานข้อมูล ${(fs.statSync(out).size / 1048576).toFixed(1)} MB (ตรวจแล้วสมบูรณ์): เนื้อหา ${counts.items} · สมาชิก ${counts.members} · ดาวน์โหลด ${counts.downloads} · ข้อความ ${counts.messages}
  ไฟล์ที่อัปโหลดในหลังบ้าน ${files} ไฟล์${old.length ? ` · ลบสำรองเก่า ${old.length} ชุด (เก็บไว้ ${keep} ชุดล่าสุด)` : ''}
  ควรคัดลอกโฟลเดอร์นี้ไปเก็บนอกเครื่องเซิร์ฟเวอร์ด้วย (มีข้อมูลส่วนบุคคลของสมาชิก เก็บในที่ปลอดภัย)`);
