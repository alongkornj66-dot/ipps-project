// Opens page.html in headless Chrome over CDP, saves the system diagram + every wireframe as PNG, and dumps the page data.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const dir = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, '$1');
const out = path.join(dir, 'img'); fs.mkdirSync(out, { recursive: true });
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--remote-debugging-port=9333', `--user-data-dir=${path.join(dir, 'prof')}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let list;
for (let i = 0; i < 50; i++) { try { list = await (await fetch('http://127.0.0.1:9333/json/list')).json(); if (list.find((t) => t.type === 'page')) break; } catch {} await sleep(200); }
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const wait = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
const shot = async (sel, file, scale = 2) => {
  const r = await ev(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:b.left+scrollX,y:b.top+scrollY,w:b.width,h:b.height}})()`);
  const s = await cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale } });
  fs.writeFileSync(path.join(out, file), Buffer.from(s.result.data, 'base64'));
  return { w: Math.round(r.w), h: Math.round(r.h) };
};
await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1000, height: 4000, deviceScaleFactor: 1, mobile: false });
await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
await cmd('Page.navigate', { url: 'file:///' + path.join(dir, 'page.html').replace(/\\/g, '/') });
await sleep(1500); await ev('document.fonts.ready.then(()=>1)');
await ev(`(()=>{const s=document.createElement('style');s.textContent='html{scrollbar-width:none}.sheet{grid-template-columns:1fr!important}.notes{display:none!important}.frame{transition:none!important}nav.toc{position:static!important}';document.head.appendChild(s);return 1})()`);
const sizes = {};
sizes.diagram = await shot('.map svg', 'diagram.png', 2);
await ev(`(()=>{const s=document.createElement('style');s.textContent='html{scrollbar-width:none}header.top,.map,nav.toc,#roles,#sitemap,#flows,#data,#deploy,#open,footer,#pick,#wireframes h2,#wireframes .lead{display:none!important}.tg{font-size:17px!important;font-weight:600;color:#2b3350!important;top:6px}.k-hero .tg,.k-nav .tg,.k-foot .tg,.k-top .tg,.k-side .tg,.k-head .tg,.k-dark .tg{color:#e6e9fa!important}.k-banner .tg{color:#141c48!important}.nm{min-width:24px;height:24px;font-size:15px;border-radius:12px}.c{padding-top:38px;border-color:#9aa3bd}.frame{border-color:#9aa3bd}';document.head.appendChild(s);scrollTo(0,0);return 1})()`);
const D = await ev('JSON.parse(JSON.stringify(window.__D))');
const split = async (key) => { // save a tall view in two halves, cut between two sections
  const fr = await ev(`(()=>{const f=document.querySelector('#frame').getBoundingClientRect();const ys=[...document.querySelectorAll('#frame .g>.c')].filter(c=>c.offsetParent).map(c=>c.getBoundingClientRect().bottom-f.top+4);return {x:f.left+scrollX,y:f.top+scrollY,w:f.width,h:f.height,ys}})()`);
  const cut = fr.ys.reduce((b, y) => (Math.abs(y - fr.h / 2) < Math.abs(b - fr.h / 2) ? y : b));
  for (const [i, [a, b]] of [[0, cut], [cut, fr.h]].entries()) {
    const s = await cmd('Page.captureScreenshot', { format: 'png', clip: { x: fr.x, y: fr.y + a, width: fr.w, height: b - a, scale: 2 } });
    fs.writeFileSync(path.join(out, `wf-${key}${i + 1}.png`), Buffer.from(s.result.data, 'base64'));
    sizes[`${key}${i + 1}`] = { w: Math.round(fr.w), h: Math.round(b - a) };
  }
};
for (const p of D.P) {
  await ev(`(__setView(false),__show(${JSON.stringify(p[0])}),1)`); await sleep(80);
  sizes[p[0]] = await shot('#frame', `wf-${p[0]}.png`, 2);
  await ev(`(__setView(true),1)`); await sleep(80);
  sizes[p[0] + '-m'] = await shot('#frame', `wf-${p[0]}-m.png`, 2);
  if (sizes[p[0]].h / sizes[p[0]].w > 1.3) { await ev(`(__setView(false),1)`); await sleep(80); await split(p[0] + '-d'); }
  const m = sizes[p[0] + '-m'];
  if (m.h / m.w * 220 > 860) { await ev(`(__setView(true),1)`); await sleep(80); await split(p[0] + '-m'); }
}
fs.writeFileSync(path.join(dir, 'data.json'), JSON.stringify({ ...D, sizes }, null, 1));
ws.close(); chrome.kill();
console.log('done', Object.keys(sizes).length, 'images');
