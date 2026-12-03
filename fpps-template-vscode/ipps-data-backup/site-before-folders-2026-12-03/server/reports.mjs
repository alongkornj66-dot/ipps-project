// Phase 3 of the back office: the report dashboard (REQ-RPT-01) and exports to Excel / CSV (REQ-RPT-02).
//   GET /api/v1/admin/reports/summary?range=7|30|90|365|all  or  ?from=YYYY-MM-DD&to=YYYY-MM-DD
//   GET /api/v1/admin/reports/export?report=…&format=xlsx|csv&(same range)
// Days are days in Thailand (UTC+7): the database keeps UTC times.
import path from 'node:path';
import { send, invalid } from './http.mjs';
import { requireAdmin, can } from './auth.mjs';
import * as C from './content.mjs';
import { xlsx, csv } from './xlsx.mjs';

const DAY = 86400e3;
const TZ = 7 * 3600e3;
const localDay = (t) => new Date(t + TZ).toISOString().slice(0, 10);
const addDays = (d, n) => localDay(Date.parse(`${d}T00:00:00Z`) - TZ + n * DAY);
const startOf = (d) => new Date(Date.parse(`${d}T00:00:00Z`) - TZ).toISOString(); // 00:00 in Thailand, as UTC
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(s));

export const KIND_TH = { book: 'หนังสือ / สิ่งพิมพ์', newsletter: 'จดหมายข่าว', other: 'เอกสารแนบในเรื่อง' };
const STATUS_TH = { active: 'ใช้งานได้', pending: 'รอยืนยันอีเมล', suspended: 'ระงับ' };

export function registerReportRoutes({ on, getDb }) {
  const db = () => getDb();

  // the range asked for → { from, to (days, inclusive), start, end (UTC, end exclusive), unit, prev }
  function rangeOf(url) {
    const today = localDay(Date.now());
    let from = url.searchParams.get('from'), to = url.searchParams.get('to');
    const preset = url.searchParams.get('range') || (from || to ? '' : '30');
    if (preset === 'all') {
      const first = db().prepare(`select min(t) t from (select min(created_at) t from users where role = 'member'
        union all select min(at) from downloads union all select min(at) from messages)`).get().t;
      from = first ? localDay(Date.parse(first)) : today; to = today;
    } else if (preset) {
      const n = Number(preset);
      if (![7, 30, 90, 365].includes(n)) throw invalid([{ field: 'range', message: 'ช่วงเวลาต้องเป็น 7, 30, 90, 365 วัน หรือ all' }]);
      to = today; from = addDays(today, -(n - 1));
    } else {
      if (!isDay(from) || !isDay(to)) throw invalid([{ field: 'from', message: 'วันที่ต้องเป็นรูปแบบ ปปปป-ดด-วว (ค.ศ.)' }]);
      if (from > to) [from, to] = [to, from];
    }
    const days = Math.round((Date.parse(to) - Date.parse(from)) / DAY) + 1;
    const r = { preset: preset || 'custom', from, to, days, start: startOf(from), end: startOf(addDays(to, 1)), unit: days > 92 ? 'month' : 'day' };
    if (preset !== 'all') { const pf = addDays(from, -days); r.prev = { from: pf, to: addDays(from, -1), start: startOf(pf), end: r.start }; }
    return r;
  }

  // which kind of file a download was (the same groups as the files page)
  function classifier() {
    const issues = new Map(db().prepare("select id, data from issues where coalesce(json_extract(data, '$.pdf'), '') <> ''").all().map((r) => { const d = JSON.parse(r.data); return [d.pdf, d]; }));
    const sections = new Map(db().prepare('select a.url, i.section from attachments a join items i on i.id = a.item_id').all().map((r) => [r.url, r.section]));
    return (url) => (issues.has(url) ? 'newsletter' : ['publications', 'english'].includes(sections.get(url)) ? 'book' : 'other');
  }

  const count = (sql, ...args) => db().prepare(sql).get(...args).n;

  /* ── dashboard numbers (REQ-RPT-01) ───────────────────────────────────── */
  on('GET', '/api/v1/admin/reports/summary', ({ req, res, url }) => {
    requireAdmin(db(), req, 'reports.read');
    const r = rangeOf(url);
    const inRange = (col) => `${col} >= ? and ${col} < ?`;
    const status = Object.fromEntries(db().prepare("select status, count(*) n from users where role = 'member' group by status").all().map((x) => [x.status, x.n]));
    const newMembers = (a, b) => count(`select count(*) n from users where role = 'member' and ${inRange('created_at')}`, a, b);
    const dl = (a, b) => db().prepare(`select count(*) n, count(user_id) members, count(distinct user_id) people from downloads where ${inRange('at')}`).get(a, b);
    const now = dl(r.start, r.end);
    const prev = r.prev ? { downloads: dl(r.prev.start, r.prev.end).n, new_members: newMembers(r.prev.start, r.prev.end) } : null;

    // one value per day (or month) in the range, zeros included
    const key = r.unit === 'month' ? "strftime('%Y-%m', %s, '+7 hours')" : "date(%s, '+7 hours')";
    const byPeriod = (sql) => new Map(db().prepare(sql).all(r.start, r.end).map((x) => [x.p, x.n]));
    const dlBy = byPeriod(`select ${key.replace('%s', 'at')} p, count(*) n from downloads where ${inRange('at')} group by p`);
    const memBy = byPeriod(`select ${key.replace('%s', 'created_at')} p, count(*) n from users where role = 'member' and ${inRange('created_at')} group by p`);
    const periods = [];
    if (r.unit === 'month') {
      let y = Number(r.from.slice(0, 4)), m = Number(r.from.slice(5, 7));
      for (;;) {
        const p = `${y}-${String(m).padStart(2, '0')}`;
        periods.push(p);
        if (p >= r.to.slice(0, 7)) break;
        if (++m > 12) { m = 1; y++; }
      }
    } else for (let d = r.from; d <= r.to; d = addDays(d, 1)) periods.push(d);
    const series = periods.map((p) => ({ period: p, downloads: dlBy.get(p) || 0, new_members: memBy.get(p) || 0 }));

    const kindOf = classifier();
    const perFile = db().prepare(`select url, count(*) n, count(user_id) members, count(distinct user_id) people,
      (select title from downloads d2 where d2.url = d.url order by id desc limit 1) title,
      (select item_id from downloads d3 where d3.url = d.url and item_id is not null group by item_id order by count(*) desc limit 1) item_id
      from downloads d where ${inRange('at')} group by url order by n desc, url`).all(r.start, r.end);
    const kinds = { book: 0, newsletter: 0, other: 0 };
    for (const f of perFile) kinds[kindOf(f.url)] += f.n;
    const occupations = db().prepare(`select case when occupation = '' then 'ไม่ระบุ' else occupation end occupation, count(*) n
      from users where role = 'member' group by 1 order by n desc`).all().map((x) => ({ ...x }));
    const survey = db().prepare(`select data from messages where kind = 'survey' and ${inRange('at')}`).all(r.start, r.end);
    const scores = survey.flatMap((m) => (JSON.parse(m.data || '{}').answers || []).map((a) => a.score));

    send(res, 200, { data: {
      range: { preset: r.preset, from: r.from, to: r.to, days: r.days, unit: r.unit, prev: r.prev ? { from: r.prev.from, to: r.prev.to } : null },
      members: { total: (status.active || 0) + (status.pending || 0) + (status.suspended || 0), active: status.active || 0, pending: status.pending || 0, suspended: status.suspended || 0,
        new: newMembers(r.start, r.end), new_prev: prev?.new_members ?? null },
      downloads: { in_range: now.n, by_members: now.members, by_guests: now.n - now.members, people: now.people, prev: prev?.downloads ?? null, all_time: count('select count(*) n from downloads') },
      series,
      top: perFile.slice(0, 10).map((f) => ({ url: f.url, title: f.title || path.basename(f.url), item_id: f.item_id, kind: kindOf(f.url), downloads: f.n, by_members: f.members, people: f.people })),
      kinds: Object.entries(kinds).map(([kind, n]) => ({ kind, label: KIND_TH[kind], downloads: n })),
      occupations,
      messages: { contact: count(`select count(*) n from messages where kind = 'contact' and ${inRange('at')}`, r.start, r.end), survey: survey.length,
        survey_average: scores.length ? +(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2) : null },
    } });
  });

  /* ── exports (REQ-RPT-02) ─────────────────────────────────────────────── */
  const REPORTS = {
    daily: { title: 'สรุปรายวัน', file: 'daily', perm: 'reports.read', build(r) {
      const q = (sql) => new Map(db().prepare(sql).all(r.start, r.end).map((x) => [x.d, x.n]));
      const dls = q("select date(at, '+7 hours') d, count(*) n from downloads where at >= ? and at < ? group by d");
      const mem = q("select date(created_at, '+7 hours') d, count(*) n from users where role = 'member' and created_at >= ? and created_at < ? group by d");
      const con = q("select date(at, '+7 hours') d, count(*) n from messages where kind = 'contact' and at >= ? and at < ? group by d");
      const sur = q("select date(at, '+7 hours') d, count(*) n from messages where kind = 'survey' and at >= ? and at < ? group by d");
      const rows = [];
      for (let d = r.from; d <= r.to; d = addDays(d, 1)) rows.push([startOf(d), dls.get(d) || 0, mem.get(d) || 0, con.get(d) || 0, sur.get(d) || 0]);
      return { columns: [{ title: 'วันที่', type: 'date', width: 13 }, { title: 'ดาวน์โหลด (ครั้ง)', type: 'number', width: 16 }, { title: 'สมาชิกใหม่', type: 'number', width: 12 },
        { title: 'ข้อความติดต่อ', type: 'number', width: 14 }, { title: 'แบบประเมิน', type: 'number', width: 12 }], rows };
    } },
    top: { title: 'ไฟล์ยอดนิยม', file: 'top-files', perm: 'reports.read', build(r) {
      const kindOf = classifier();
      const rows = db().prepare(`select url, count(*) n, count(user_id) members, count(distinct user_id) people,
        (select title from downloads d2 where d2.url = d.url order by id desc limit 1) title
        from downloads d where at >= ? and at < ? group by url order by n desc, url`).all(r.start, r.end)
        .map((f, i) => [i + 1, f.title || path.basename(f.url), KIND_TH[kindOf(f.url)], f.n, f.members, f.n - f.members, f.people, f.url]);
      return { columns: [{ title: 'อันดับ', type: 'number', width: 8 }, { title: 'เอกสาร', width: 60 }, { title: 'ประเภท', width: 20 }, { title: 'ดาวน์โหลดทั้งหมด', type: 'number', width: 16 },
        { title: 'โดยสมาชิก', type: 'number', width: 12 }, { title: 'โดยผู้เข้าชมทั่วไป', type: 'number', width: 18 }, { title: 'สมาชิก (ไม่นับซ้ำ)', type: 'number', width: 18 }, { title: 'ไฟล์', width: 50 }], rows };
    } },
    downloads: { title: 'ประวัติดาวน์โหลด', file: 'downloads', perm: 'reports.read', build(r) {
      const kindOf = classifier();
      const rows = db().prepare(`select d.at, d.title, d.url, d.item_id, u.first_name, u.last_name, u.email, u.org, u.occupation
        from downloads d left join users u on u.id = d.user_id where d.at >= ? and d.at < ? order by d.id`).all(r.start, r.end)
        .map((x) => [x.at, x.title, KIND_TH[kindOf(x.url)], x.email ? `${x.first_name} ${x.last_name}`.trim() : 'ผู้เข้าชมทั่วไป / สมาชิกที่ลบแล้ว', x.email || '', x.org || '', x.occupation || '', x.url]);
      return { columns: [{ title: 'เวลา', type: 'datetime', width: 17 }, { title: 'เอกสาร', width: 55 }, { title: 'ประเภท', width: 20 }, { title: 'ผู้ดาวน์โหลด', width: 24 },
        { title: 'อีเมล', width: 28 }, { title: 'หน่วยงาน', width: 28 }, { title: 'อาชีพ', width: 22 }, { title: 'ไฟล์', width: 50 }], rows };
    } },
    members: { title: 'สมาชิก', file: 'members', perm: 'members.manage', build(r) {
      const rows = db().prepare(`select u.*, (select count(*) from downloads d where d.user_id = u.id) dls from users u
        where u.role = 'member' and u.created_at >= ? and u.created_at < ? order by u.created_at`).all(r.start, r.end)
        .map((u) => [u.created_at, u.first_name, u.last_name, u.email, u.org, u.occupation, u.phone, u.province, u.wants_news ? 'รับ' : 'ไม่รับ', STATUS_TH[u.status] || u.status, u.verified_at, u.last_login_at, u.dls]);
      return { columns: [{ title: 'สมัครเมื่อ', type: 'datetime', width: 17 }, { title: 'ชื่อ', width: 16 }, { title: 'นามสกุล', width: 18 }, { title: 'อีเมล', width: 30 },
        { title: 'หน่วยงาน / สถานศึกษา', width: 30 }, { title: 'อาชีพ', width: 26 }, { title: 'โทรศัพท์', width: 14 }, { title: 'จังหวัด', width: 16 }, { title: 'รับข่าวสาร', width: 11 },
        { title: 'สถานะ', width: 14 }, { title: 'ยืนยันอีเมลเมื่อ', type: 'datetime', width: 17 }, { title: 'เข้าระบบล่าสุด', type: 'datetime', width: 17 }, { title: 'ดาวน์โหลด (ครั้ง)', type: 'number', width: 15 }], rows };
    } },
    messages: { title: 'ข้อความติดต่อ', file: 'messages', perm: 'messages.read', build(r) {
      const st = { new: 'ใหม่', read: 'อ่านแล้ว', done: 'จัดการแล้ว' };
      const rows = db().prepare("select * from messages where kind = 'contact' and at >= ? and at < ? order by id").all(r.start, r.end)
        .map((m) => [m.at, m.name, m.email, m.phone, m.subject, m.body, st[m.status] || m.status]);
      return { columns: [{ title: 'เวลา', type: 'datetime', width: 17 }, { title: 'ชื่อ', width: 24 }, { title: 'อีเมล', width: 28 }, { title: 'โทรศัพท์', width: 14 },
        { title: 'เรื่อง', width: 28 }, { title: 'ข้อความ', width: 70 }, { title: 'สถานะ', width: 12 }], rows };
    } },
    survey: { title: 'แบบประเมิน', file: 'survey', perm: 'messages.read', build(r) {
      const list = db().prepare("select * from messages where kind = 'survey' and at >= ? and at < ? order by id").all(r.start, r.end).map((m) => ({ ...m, answers: JSON.parse(m.data || '{}').answers || [] }));
      const qs = [...new Set(list.flatMap((m) => m.answers.map((a) => a.q)))];
      const rows = list.map((m) => [m.at, m.subject, ...qs.map((q) => m.answers.find((a) => a.q === q)?.score ?? null), m.body]);
      return { columns: [{ title: 'เวลา', type: 'datetime', width: 17 }, { title: 'ผู้ตอบ', width: 26 }, ...qs.map((q) => ({ title: q, type: 'number', width: Math.min(34, Math.max(12, q.length)) })), { title: 'ความคิดเห็น', width: 60 }], rows };
    } },
  };

  // the numbers of the dashboard as a sheet (first sheet of the full workbook)
  function summarySheet(r) {
    const n = (sql, ...a) => count(sql, ...a);
    const rows = [
      ['ช่วงเวลา', `${r.from} ถึง ${r.to} (${r.days} วัน)`],
      ['สมาชิกทั้งหมด (ทุกสถานะ)', n("select count(*) n from users where role = 'member'")],
      ['สมาชิกใหม่ในช่วงนี้', n("select count(*) n from users where role = 'member' and created_at >= ? and created_at < ?", r.start, r.end)],
      ['ดาวน์โหลดในช่วงนี้ (ครั้ง)', n('select count(*) n from downloads where at >= ? and at < ?', r.start, r.end)],
      ['… โดยสมาชิก', n('select count(*) n from downloads where user_id is not null and at >= ? and at < ?', r.start, r.end)],
      ['ดาวน์โหลดทั้งหมดตั้งแต่เปิดระบบ (ครั้ง)', n('select count(*) n from downloads')],
      ['ข้อความติดต่อในช่วงนี้', n("select count(*) n from messages where kind = 'contact' and at >= ? and at < ?", r.start, r.end)],
      ['แบบประเมินในช่วงนี้', n("select count(*) n from messages where kind = 'survey' and at >= ? and at < ?", r.start, r.end)],
      ['ส่งออกเมื่อ', `${localDay(Date.now())} ${new Date(Date.now() + TZ).toISOString().slice(11, 16)} (เวลาประเทศไทย)`],
    ];
    return { name: 'สรุป', columns: [{ title: 'รายการ', width: 38 }, { title: 'ค่า', width: 34 }], rows };
  }

  on('GET', '/api/v1/admin/reports/export', ({ req, res, url }) => {
    const me = requireAdmin(db(), req, 'reports.read');
    const r = rangeOf(url);
    const report = url.searchParams.get('report') || 'all';
    const format = url.searchParams.get('format') === 'csv' ? 'csv' : 'xlsx';
    if (report !== 'all' && !REPORTS[report]) throw invalid([{ field: 'report', message: `รายงานต้องเป็น all, ${Object.keys(REPORTS).join(', ')}` }]);
    if (report === 'all' && format === 'csv') throw invalid([{ field: 'format', message: 'รายงานรวมหลายแผ่นส่งออกได้เฉพาะ Excel (CSV มีได้แผ่นเดียว)' }]);
    const allowed = Object.entries(REPORTS).filter(([, x]) => can(me, x.perm));
    if (report !== 'all' && !can(me, REPORTS[report].perm)) throw invalid([{ field: 'report', message: 'บัญชีนี้ไม่มีสิทธิ์ส่งออกรายงานนี้' }]);
    const sheets = report === 'all' ? [summarySheet(r), ...allowed.map(([, x]) => ({ name: x.title, ...x.build(r) }))] : [{ name: REPORTS[report].title, ...REPORTS[report].build(r) }];
    const body = format === 'csv' ? csv(sheets[0]) : xlsx(sheets);
    const base = `${report === 'all' ? 'report' : REPORTS[report].file}_${r.from}_${r.to}`;
    const th = `รายงาน${report === 'all' ? 'รวม' : REPORTS[report].title}_${r.from}_ถึง_${r.to}`;
    C.audit(db(), me.id, 'report.export', report, `${format} ${r.from}..${r.to}`); // who took which data out (personal data)
    res.writeHead(200, {
      'Content-Type': format === 'csv' ? 'text/csv; charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Length': body.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': `attachment; filename="ipps-${base}.${format}"; filename*=UTF-8''${encodeURIComponent(`${th}.${format}`)}`,
    });
    res.end(body);
  });
}
