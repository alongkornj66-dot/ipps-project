import { open } from './cdp.mjs';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const out = process.argv[2];
const b = await open({ port: 9413, width: 1800, height: 1000 });
await b.cmd('Page.navigate', { url: pathToFileURL(process.cwd() + '/' + (process.argv[3] || 'final.html')).href }); await new Promise(r => setTimeout(r, 3000));
const boards = await b.ev(`[...document.querySelectorAll('.board')].map(x => { const r = x.getBoundingClientRect(); return [x.id, Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height), x.querySelector('.cap').textContent.trim().replace(/\s+/g,' ')]; })`);
const names = { SITEMAP: '00-Sitemap-ผังเว็บไซต์' };
for (const [id, x, y, w, h, cap] of boards) {
  const s = await b.cmd('Page.captureScreenshot', { format: 'png', clip: { x, y, width: w, height: h, scale: 1 }, captureBeyondViewport: true });
  const n = names[id] || id;
  fs.writeFileSync(out + '/' + n + '.png', Buffer.from(s.result.data, 'base64'));
}
fs.writeFileSync(out + '/names.json', JSON.stringify(boards.map(r => [r[0], r[5]]))); b.close(); console.log(boards.length, 'images');
