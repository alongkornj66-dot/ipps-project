// diagrams.html → img/sitemap.png, img/arch.png (2× pixels, for the Word file)
import fs from 'node:fs';
import { open } from '../admin-review/cdp.mjs';
const here = new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
fs.mkdirSync(here + 'img', { recursive: true });
const b = await open({ port: 9375, width: 1400, height: 1000 });
await b.cmd('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 2, mobile: false });
await b.cmd('Page.navigate', { url: 'file:///' + here + 'diagrams.html' }); // go() would put the server address in front
await new Promise((r) => setTimeout(r, 3500));
await b.ev('document.fonts.ready.then(() => true)');
for (const id of ['sitemap', 'arch']) {
  const r = await b.ev(`(() => { const e = document.getElementById('${id}').getBoundingClientRect(); return { x: e.x, y: e.y + scrollY, w: e.width, h: e.height }; })()`);
  const s = await b.cmd('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 }, captureBeyondViewport: true });
  if (!s.result) { console.log('shot error', JSON.stringify(s).slice(0, 300), JSON.stringify(r)); continue; }
  fs.writeFileSync(`${here}img/${id}.png`, Buffer.from(s.result.data, 'base64'));
  console.log(id, Math.round(r.w), Math.round(r.h));
}
console.log('fonts', await b.ev(`[...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).join(',')`));
b.close();
