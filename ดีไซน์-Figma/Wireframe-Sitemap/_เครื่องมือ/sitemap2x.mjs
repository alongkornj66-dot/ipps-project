// Sitemap board at 2x pixels, for the Word documents (DOC-04 and the Wireframe document).
// usage (from this folder): node sitemap2x.mjs <out.png> [page.html]   default page: ../wireframe-sitemap-สี.html
// Starts its own headless Chrome with a profile in the temp folder (a profile on the Thai path does not start).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const out = process.argv[2];
const page = path.resolve(process.argv[3] || '../wireframe-sitemap-สี.html');
const port = 9421;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(os.tmpdir(), 'sitemap2x-chrome')}`, '--window-size=1800,1000', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 75 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch {}
  if (!target) await sleep(200);
}
if (!target) { chrome.kill(); throw new Error('Chrome did not start'); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const wait = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1800, height: 1000, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: pathToFileURL(page).href }); await sleep(3000);
const r = await cmd('Runtime.evaluate', { expression: `(() => { const r = document.getElementById('SITEMAP').getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height].map(Math.round); })()`, returnByValue: true });
const [x, y, w, h] = r.result.result.value;
const s = await cmd('Page.captureScreenshot', { format: 'png', clip: { x, y, width: w, height: h, scale: 2 }, captureBeyondViewport: true });
fs.writeFileSync(out, Buffer.from(s.result.data, 'base64'));
ws.close(); chrome.kill();
console.log('sitemap', w * 2, 'x', h * 2, '->', out);
