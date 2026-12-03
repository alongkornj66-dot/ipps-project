// The database: one SQLite file (server/data/ipps.sqlite), opened with Node's built-in SQLite (no packages).
// On start every new file in server/migrations runs once, in number order, inside a transaction.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
export const SITE_DIR = path.dirname(SERVER_DIR);
export const DB_FILE = process.env.IPPS_DB || path.join(SERVER_DIR, 'data', 'ipps.sqlite');

export function openDb(file = DB_FILE) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('pragma journal_mode = wal; pragma foreign_keys = on; pragma busy_timeout = 5000;');
  migrate(db);
  return db;
}

function migrate(db) {
  db.exec(`create table if not exists schema_migrations (
    version text primary key, name text not null, applied_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')))`);
  const done = new Set(db.prepare('select version from schema_migrations').all().map((r) => r.version));
  const dir = path.join(SERVER_DIR, 'migrations');
  for (const name of fs.readdirSync(dir).filter((f) => /^\d+-.+\.sql$/.test(f)).sort()) {
    const version = name.split('-')[0];
    if (done.has(version)) continue;
    db.exec('begin');
    try {
      db.exec(fs.readFileSync(path.join(dir, name), 'utf8'));
      db.prepare('insert into schema_migrations (version, name) values (?, ?)').run(version, name);
      db.exec('commit');
      console.log(`  database: migration ${name} applied`);
    } catch (e) {
      db.exec('rollback');
      throw new Error(`migration ${name} failed: ${e.message}`);
    }
  }
}

// run fn inside one transaction (all or nothing)
export function tx(db, fn) {
  db.exec('begin');
  try { const out = fn(); db.exec('commit'); return out; } catch (e) { db.exec('rollback'); throw e; }
}

export const now = () => new Date().toISOString();
