// Content in the database ⇄ the JSON shapes the pages already use (items.json entries, items/<id>.json, taxonomy …).
// Keeping the same shapes means the public pages did not have to change when the data moved into the database.
import { tx, now } from './db.mjs';

const parse = (s, fallback) => { try { return JSON.parse(s); } catch { return fallback; } };
const plain = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

// list entry (the shape of data/items.json)
export function toEntry(row, files) {
  const extra = parse(row.extra, {});
  return plain({
    id: row.id, section: row.section, cat: row.cat, title: row.title, author: row.author, date: row.date, excerpt: row.excerpt,
    thumb: row.thumb, files, video: extra.video ?? '', g: row.g ?? undefined, r: row.r ?? undefined, ...extra,
  });
}

// full entry (the shape of data/items/<id>.json)
export function toDetail(row, attachments) {
  const d = parse(row.detail, {});
  return plain({
    id: row.id, section: row.section, cat: row.cat, oldKey: d.oldKey, title: row.title, author: row.author, date: row.date,
    excerpt: row.excerpt, thumb: row.thumb, html: row.html, images: d.images || [], attachments, videos: d.videos || [],
    oldUrl: d.oldUrl || '', words: d.words ?? wordsOf(row.html), issues: d.issues || [], // imported items keep their old count until the text is edited
  });
}

export const attachmentOut = (a, withId = false) => plain({
  ...(withId ? { id: a.id } : {}), name: a.name, url: a.url, type: a.type, local: !!a.local,
  pages: a.pages ?? undefined, size: a.size ?? undefined, info: a.info ? true : undefined, gated: !!a.gated,
});

// the same number the old import used: letters of the text without tags (reading time = words / 1100)
export const wordsOf = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().length;

export function fileCounts(db) {
  const m = new Map();
  for (const r of db.prepare('select item_id, count(*) n from attachments group by item_id').all()) m.set(r.item_id, r.n);
  return m;
}

// The site's list (published only, old-site order). Same filters for the API's other users.
export function listEntries(db, { q = '', cat = '', section = '', year = '', status = 'published' } = {}) {
  const where = [], args = [];
  if (status !== 'all') { where.push('status = ?'); args.push(status); }
  if (cat) { const cats = cat.split(','); where.push(`cat in (${cats.map(() => '?').join(',')})`); args.push(...cats); }
  if (section) { where.push('section = ?'); args.push(section); }
  if (year) { where.push("(substr(date, 1, 4) = ? or json_extract(extra, '$.year') = ?)"); args.push(String(Number(year) - 543), Number(year)); }
  if (q) {
    for (const w of q.trim().toLowerCase().split(/\s+/).filter(Boolean)) {
      where.push('(lower(title) like ? or lower(excerpt) like ? or lower(author) like ?)');
      args.push(`%${w}%`, `%${w}%`, `%${w}%`);
    }
  }
  const rows = db.prepare(`select * from items ${where.length ? 'where ' + where.join(' and ') : ''} order by seq, id`).all(...args);
  const files = fileCounts(db);
  return rows.map((r) => ({ row: r, entry: toEntry(r, files.get(r.id) || 0) }));
}

// taxonomy.json shape; count = what a list page shows (an article twice in one category counts once)
export function taxonomy(db) {
  const sections = {}, cats = {};
  for (const s of db.prepare('select * from sections order by sort').all()) sections[s.slug] = { th: s.th, en: s.en, page: s.page };
  const counts = new Map(db.prepare("select cat, count(distinct coalesce(g, id)) n from items where status = 'published' group by cat").all().map((r) => [r.cat, r.n]));
  for (const c of db.prepare('select * from categories order by sort').all()) cats[c.slug] = { slug: c.slug, section: c.section, th: c.th, en: c.en, url: c.url, count: counts.get(c.slug) || 0 };
  return { sections, cats };
}

// gated comes from the files table (the switch belongs to the file); attachments.gated is the copy kept in step
export function getItem(db, id) {
  const row = db.prepare('select * from items where id = ?').get(id);
  if (!row) return null;
  const atts = db.prepare(`select a.id, a.item_id, a.sort, a.name, a.url, a.type, a.local, a.pages, a.size, a.info, coalesce(f.gated, a.gated) as gated
    from attachments a left join files f on f.url = a.url where a.item_id = ? order by a.sort, a.id`).all(id);
  return { row, atts };
}

// every file visitors can download gets a row in files (members only by default, REQ-FILE-02):
// the site's own attachments and the newsletter PDFs. Existing rows keep their switch.
export function ensureFiles(db) {
  db.prepare('insert or ignore into files (url, gated) select url, max(gated) from attachments where local = 1 group by url').run();
  db.prepare(`insert or ignore into files (url, gated) select json_extract(data, '$.pdf'), 1 from issues
    where coalesce(json_extract(data, '$.pdf'), '') <> ''`).run();
}

// where a new or re-dated item belongs in the list: before the first item with the same or an older date
export function seqForDate(db, date, exceptId = '') {
  if (!date) {
    const last = db.prepare('select max(seq) m from items').get().m;
    return (last ?? 0) + 1;
  }
  const next = db.prepare("select seq from items where date <> '' and date <= ? and id <> ? order by seq limit 1").get(date, exceptId);
  if (!next) return (db.prepare('select max(seq) m from items').get().m ?? 0) + 1;
  const before = db.prepare('select max(seq) m from items where seq < ? and id <> ?').get(next.seq, exceptId).m;
  return before == null ? next.seq - 1 : (before + next.seq) / 2;
}

export function snapshot(db, id) {
  const it = getItem(db, id);
  return it ? JSON.stringify({ ...it.row, attachments: it.atts }) : null;
}

export function saveRevision(db, id, userId) {
  const snap = snapshot(db, id);
  if (snap) db.prepare('insert into item_revisions (item_id, saved_by, snapshot) values (?, ?, ?)').run(id, userId ?? null, snap);
}

export function audit(db, userId, action, target = '', detail = '') {
  db.prepare('insert into audit_log (user_id, action, target, detail) values (?, ?, ?, ?)').run(userId ?? null, action, target, String(detail).slice(0, 2000));
}

/* ── REQ-MIG-01: the old site's data (the JSON files in data/) into the database ── */
export function importJson(db, dataDir, { readJson }) {
  const items = readJson('items.json');
  const tax = readJson('taxonomy.json');
  return tx(db, () => {
    let sort = 0;
    for (const [slug, s] of Object.entries(tax.sections)) db.prepare('insert into sections (slug, th, en, page, sort) values (?, ?, ?, ?, ?)').run(slug, s.th, s.en || '', s.page || '', sort++);
    sort = 0;
    for (const c of Object.values(tax.cats)) db.prepare('insert into categories (slug, section, th, en, url, sort) values (?, ?, ?, ?, ?, ?)').run(c.slug, c.section, c.th, c.en || '', c.url || '', sort++);
    const insItem = db.prepare(`insert into items (id, section, cat, title, author, date, excerpt, thumb, html, status, seq, g, r, extra, detail)
      values (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?)`);
    const insAtt = db.prepare('insert into attachments (item_id, sort, name, url, type, local, pages, size, info, gated) values (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)');
    items.forEach((e, i) => {
      const d = readJson(`items/${e.id}.json`);
      const { id, section, cat, title, author, date, excerpt, thumb, files, g, r, ...extra } = e; // files is counted from the attachments
      const detail = { oldKey: d.oldKey, images: d.images, videos: d.videos, oldUrl: d.oldUrl, issues: d.issues, words: d.words };
      insItem.run(id, section, cat, title, author || '', date || '', excerpt || '', thumb || '', d.html || '', i, g ?? null, r ?? null, JSON.stringify(extra), JSON.stringify(detail));
      (d.attachments || []).forEach((a, k) => insAtt.run(id, k, a.name, a.url, a.type || '', a.local ? 1 : 0, a.pages ?? null, a.size ?? null, a.info ? 1 : 0));
    });
    readJson('issues.json').forEach((x, i) => db.prepare('insert into issues (id, seq, data) values (?, ?, ?)').run(x.id, i, JSON.stringify(x)));
    readJson('links.json').forEach((x, i) => db.prepare('insert into links (sort, title, url, host) values (?, ?, ?, ?)').run(i, x.title, x.url, x.host || ''));
    readJson('videos.json').forEach((x, i) => db.prepare('insert into videos (sort, youtube_id, title, thumb, file) values (?, ?, ?, ?, ?)').run(i, x.id, x.title, x.thumb || '', x.file || ''));
    for (const slug of ['about', 'about-en', 'contact-old']) {
      try { const p = readJson(`pages/${slug}.json`); db.prepare('insert into pages (slug, title, html) values (?, ?, ?)').run(slug, p.title || '', p.html || ''); } catch { /* not there */ }
    }
    audit(db, null, 'import.json', 'data/', `${items.length} items`);
    return { items: items.length, at: now() };
  });
}
