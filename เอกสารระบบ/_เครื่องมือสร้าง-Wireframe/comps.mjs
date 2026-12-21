// Screenshots real components from the TEST server (scratch DB on port 5191) for the components chapter.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const dir = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, '$1');
const out = path.join(dir, 'img'); fs.mkdirSync(out, { recursive: true });
const B = 'http://localhost:5191';
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--remote-debugging-port=9335', `--user-data-dir=${path.join(dir, 'prof3')}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let list;
for (let i = 0; i < 50; i++) { try { list = await (await fetch('http://127.0.0.1:9335/json/list')).json(); if (list.find((t) => t.type === 'page')) break; } catch {} await sleep(200); }
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const wait = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) return { err: r.result.exceptionDetails.exception?.description || 'error' }; return r.result.result.value; };
await cmd('Page.enable');
await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
let width = 0;
const setW = async (w) => { if (w !== width) { width = w; await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: 1300, deviceScaleFactor: 1, mobile: w < 600 }); } };
const CSS = `html{scrollbar-width:none;scroll-behavior:auto!important}.site-header,.topbar,.a-top{position:relative!important;top:auto!important}.fab-survey,.to-top,.back-top,.read-bar,#reading-bar{visibility:hidden!important}*{transition:none!important;animation:none!important}`;
let cur = '';
const go = async (url, w = 1440) => {
  await setW(w);
  if (url === cur) { await ev('scrollTo(0,0)'); return; }
  cur = url;
  await cmd('Page.navigate', { url: url.startsWith('http') ? url : B + url });
  await sleep(2200); await ev('document.fonts.ready.then(()=>1)');
  await ev(`(()=>{const s=document.createElement('style');s.textContent=${JSON.stringify(CSS)};document.head.appendChild(s);return 1})()`);
  await sleep(500);
};
const meta = {};
const shot = async (key, sel, o = {}) => {
  const r = await ev(`(()=>{const el=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.getClientRects().length)[${o.nth || 0}];if(!el)return null;${o.show ? 'el.style.visibility="visible";' : ''}el.scrollIntoView({block:'start'});const b=el.getBoundingClientRect();return {x:b.left+scrollX,y:b.top+scrollY,w:b.width,h:b.height,vw:innerWidth}})()`);
  if (!r || r.err) { console.log('MISS', key, sel, r && r.err); return; }
  const pad = o.pad ?? 10;
  const x = Math.max(0, r.x - pad), y = Math.max(0, r.y - pad);
  const w = Math.min(r.w + pad * 2, r.vw - x), h = Math.min(r.h + pad * 2, o.maxH || 1200);
  const s = await cmd('Page.captureScreenshot', { format: 'png', clip: { x, y, width: w, height: h, scale: 2 } });
  if (!s.result) { console.log('FAIL', key); return; }
  fs.writeFileSync(path.join(out, `c-${key}.png`), Buffer.from(s.result.data, 'base64'));
  meta[key] = { w: Math.round(w), h: Math.round(h), cut: r.h + pad * 2 > h };
};
// several pieces cloned into one strip (buttons, chips …)
const gallery = async (key, sels, o = {}) => {
  const ok = await ev(`(()=>{document.getElementById('zz-gal')?.remove();const g=document.createElement('div');g.id='zz-gal';g.style.cssText='display:flex;flex-wrap:wrap;gap:14px;align-items:center;padding:18px;background:${o.bg || '#fff'};width:${o.w || 900}px;position:relative;z-index:9';const seen=new Set();for(const s of ${JSON.stringify(sels)}){for(const el of document.querySelectorAll(s)){const k=el.className+'|'+el.tagName;if(seen.has(k)||!el.getClientRects().length)continue;seen.add(k);const c=el.cloneNode(true);c.style.flex='none';c.removeAttribute('id');g.appendChild(c);if(seen.size>=${o.max || 12})break;}}document.body.prepend(g);return seen.size})()`);
  if (!ok) { console.log('MISS gallery', key); return; }
  await shot(key, '#zz-gal', { pad: 0 });
  await ev(`document.getElementById('zz-gal')?.remove()`);
};
const href = async (sel) => ev(`(()=>{const a=document.querySelector(${JSON.stringify(sel)});return a?a.getAttribute('href'):null})()`);

// ---------- site ----------
await go('/index.html?nointro');
for (const [k, s, o] of [['topbar', '.topbar'], ['brand-banner', '.brand-banner'], ['site-header', '.site-header'], ['hero-home', '.hero-home', { pad: 0, maxH: 560 }], ['promo', '.promo'], ['services', '.services'], ['cat-panels', '.cat-panels'], ['news-zone', '.news-zone', { maxH: 700 }], ['cal', '.cal'], ['vtiles', '.vtiles'], ['dblist', '.dblist'], ['shelf', '.shelf', { maxH: 520 }], ['stats', '.stats'], ['about-cards', '.about-cards'], ['sec-head', '.sec-head', {}], ['site-footer', '.site-footer', { pad: 0 }]]) await shot(k, s, o);
await gallery('buttons', ['.btn']);
await shot('fab-survey', '.fab-survey', { show: true, pad: 16 });
await go('/index.html?nointro', 390);
await shot('site-header-m', '.site-header', { pad: 0 });
await go('/articles.html');
for (const [k, s, o] of [['page-hero', '.page-hero', { pad: 0 }], ['crumbs', '.crumbs'], ['tabs', '.tabs'], ['filters', '.filters'], ['card', '.card'], ['fit-grid', '.fit-grid', { maxH: 560 }], ['pager', '.pager'], ['result-count', '.result-count']]) await shot(k, s, o);
await gallery('chips', ['.chip']);
const art = await href('.card a[href*="content"]');
await go('/newsletter.html'); await shot('jrow', '.jrow', {}); await shot('cat-block', '.cat-block', { maxH: 700 });
await go('/newsletter-archive.html'); await shot('year-chips', '.year-chips'); await shot('issue-grid', '.issue-grid', { maxH: 520 });
const iss = await href('a[href*="issue.html"]');
if (iss) { await go('/' + iss.replace(/^\//, '')); await shot('issue-head', '.issue-head'); }
await go('/ipps-last-year.html'); await shot('timeline', '.timeline', { maxH: 640 });
await go('/links.html'); await shot('link-card', '.link-card');
await go('/videos.html'); await shot('vcard', '.vcard');
await go('/activities.html'); await shot('dbrow', '.dbrow');
if (art) { await go('/' + art.replace(/^\//, '')); for (const [k, s, o] of [['article', '.article', { maxH: 760 }], ['share-bar', '.share-bar'], ['post-nav', '.post-nav'], ['side-box', '.side-box']]) await shot(k, s, o); }
await go('/publications.html');
const bk = await href('.card a[href*="content"], .book a[href*="content"], a[href*="content.html?id=book"]');
if (bk) { await go('/' + bk.replace(/^\//, '')); await shot('facts', '.facts'); await shot('attach-box', '.attach-box'); }
await go('/search.html?q=' + encodeURIComponent('ประชาธิปไตย')); await shot('search-hero', '.search-hero', { pad: 0 });
await go('/login.html'); await shot('auth-card', '.auth-card');
await go('/register.html'); await shot('auth-register', '.auth-card', { maxH: 1100 });
await go('/contact.html'); await shot('contact-card', '.contact-card'); await shot('map-box', '.map-box'); await shot('form', 'form', { maxH: 900 });
await go('/survey.html'); await shot('q-row', '.q-row');
await go('/no-such-page.html'); await shot('notfound', '.notfound');

// ---------- admin ----------
await go('/admin/login.html'); await shot('a-auth', '.a-auth', { maxH: 800 });
await ev(`fetch('/api/v1/admin/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'boss@example.com',password:'Test-pass-2569!x'})}).then(r=>r.status)`);
cur = '';
await go('/admin/index.html');
for (const [k, s, o] of [['a-side', '.a-side', { pad: 0, maxH: 1000 }], ['a-top', '.a-top', { pad: 0 }], ['a-stats', '.a-stats'], ['a-card', '.a-card', { maxH: 600 }]]) await shot(k, s, o);
await gallery('a-btns', ['.a-btn', '.a-chip'], { max: 14 });
await go('/admin/reports.html');
for (const [k, s, o] of [['a-range', '.a-tabs'], ['a-chart', '.a-chart', { maxH: 520 }], ['a-exports', '.a-exports']]) await shot(k, s, o);
await go('/admin/items.html');
for (const [k, s, o] of [['a-toolbar', '.a-toolbar'], ['a-table', '.a-table-wrap', { maxH: 520 }], ['a-pager', '.a-pager']]) await shot(k, s, o);
const it = await href('.a-title-link');
if (it) { await go('/admin/' + it.replace(/^(\.\.\/|\/)?(admin\/)?/, '')); await shot('a-edit', '.a-edit', { maxH: 1150 }); await shot('jodit', '.jodit-container', { maxH: 520 }); await shot('a-drop', '.a-drop'); }
await go('/admin/files.html');
for (const [k, s, o] of [['a-note', '.a-note'], ['a-bulk', '.a-bulk'], ['a-files-table', '.a-table-wrap', { maxH: 420 }]]) await shot(k, s, o);
await go('/admin/messages.html'); await shot('a-inbox', '.a-inbox', { maxH: 640 });
await go('/admin/members.html'); await shot('a-split', '.a-split', { maxH: 640 });
await go('/admin/users.html'); await shot('a-form', 'form', { maxH: 700 });
await go('/admin/emails.html'); await shot('a-dl', '.a-dl');
await go('/admin/index.html', 390); await shot('a-top-m', '.a-top', { pad: 0 });

fs.writeFileSync(path.join(dir, 'comps.json'), JSON.stringify(meta, null, 1));
ws.close(); chrome.kill();
console.log('done', Object.keys(meta).length);
