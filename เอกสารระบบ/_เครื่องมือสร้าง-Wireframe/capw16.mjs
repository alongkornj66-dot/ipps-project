// Re-captures only the W16 (flip) wireframe, desktop + phone, with the same styles as capture.mjs.
// usage: node capw16.mjs <wireframe.html> <outdir>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [html, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const port = 9341;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(os.tmpdir(), 'wf-cap-' + port)}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let list;
for (let i = 0; i < 50; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (list.find((t) => t.type === 'page')) break; } catch {} await sleep(200); }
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
try {
  await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: 1000, height: 4000, deviceScaleFactor: 1, mobile: false });
  await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
  await cmd('Page.navigate', { url: pathToFileURL(html).href });
  await sleep(1500); await ev('document.fonts.ready.then(()=>1)');
  await ev(`(()=>{const s=document.createElement('style');s.textContent='html{scrollbar-width:none}.sheet{grid-template-columns:1fr!important}.notes{display:none!important}.frame{transition:none!important}nav.toc{position:static!important}';document.head.appendChild(s);return 1})()`);
  await ev(`(()=>{const s=document.createElement('style');s.textContent='html{scrollbar-width:none}header.top,.map,nav.toc,#roles,#sitemap,#flows,#data,#deploy,#open,footer,#pick,#wireframes h2,#wireframes .lead{display:none!important}.tg{font-size:17px!important;font-weight:600;color:#2b3350!important;top:6px}.k-hero .tg,.k-nav .tg,.k-foot .tg,.k-top .tg,.k-side .tg,.k-head .tg,.k-dark .tg{color:#e6e9fa!important}.k-banner .tg{color:#141c48!important}.nm{min-width:24px;height:24px;font-size:15px;border-radius:12px}.c{padding-top:38px;border-color:#9aa3bd}.frame{border-color:#9aa3bd}';document.head.appendChild(s);scrollTo(0,0);return 1})()`);
  const sizes = {};
  await ev(`(__setView(false),__show('flip'),1)`); await sleep(150);
  sizes.flip = await shot('#frame', 'wf-flip.png');
  await ev(`(__setView(true),1)`); await sleep(150);
  sizes['flip-m'] = await shot('#frame', 'wf-flip-m.png');
  console.log(JSON.stringify(sizes));
} finally { ws.close(); chrome.kill(); }
