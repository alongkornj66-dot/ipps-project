import { open } from './cdp.mjs';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const b = await open({ port: 9412, width: 1800, height: 1000 });
await b.cmd('Page.navigate', { url: pathToFileURL(process.cwd() + '/' + (process.argv[2] || 'draft.html')).href }); await new Promise(r => setTimeout(r, 3000));
const r = await b.ev(`(() => {
  const NS = 'http://www.w3.org/2000/svg';
  let n = 0;
  for (const bd of document.querySelectorAll('.board')) {
    const B = bd.getBoundingClientRect(); const win = bd.querySelector('.win, .phone'); if (!win) continue; const mob = bd.classList.contains('mob');
    const W = win.getBoundingClientRect();
    const items = [...bd.querySelectorAll('[data-note]')].map(el => { const e = el.getBoundingClientRect(); const ty = e.top - B.top + Math.min(e.height / 2, 34); return { el, e, ty }; }).sort((a, c) => a.ty - c.ty);
    const last = { L: -1e9, R: -1e9 };
    for (const it of items) {
      const side = mob ? 'R' : it.el.dataset.side || ((it.e.left + it.e.right) / 2 < (W.left + W.right) / 2 - 60 ? 'L' : 'R');
      const note = document.createElement('div'); note.className = 'note'; note.textContent = it.el.dataset.note;
      const nx = side === 'R' ? W.right - B.left + 26 : W.left - B.left - 26 - 180; note.style.left = nx + 'px'; note.style.top = '0px'; bd.appendChild(note);
      const h = note.offsetHeight; let ny = Math.max(it.ty - h / 2, last[side] + 12); note.style.top = ny + 'px'; last[side] = ny + h;
      const sx = side === 'R' ? nx : nx + 180, sy = ny + h / 2;
      const tx = side === 'R' ? Math.min(it.e.right - B.left, W.right - B.left) + (it.e.right < W.right - 30 ? 8 : -14)
                              : Math.max(it.e.left - B.left, W.left - B.left) + (it.e.left > W.left + 30 ? -8 : 14), ty = it.ty;
      const minx = Math.min(sx, tx) - 10, miny = Math.min(sy, ty) - 30, w = Math.abs(sx - tx) + 20, hh = Math.abs(sy - ty) + 60;
      const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'arrow'); svg.setAttribute('width', w); svg.setAttribute('height', hh);
      svg.style.left = minx + 'px'; svg.style.top = miny + 'px';
      const a = [sx - minx, sy - miny], z = [tx - minx, ty - miny];
      const c1 = [a[0] - (a[0] - z[0]) * 0.4, a[1] - 18], c2 = [z[0] + (a[0] - z[0]) * 0.35, z[1] - 18];
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M' + a + ' C' + c1 + ' ' + c2 + ' ' + z); p.setAttribute('fill', 'none'); p.setAttribute('stroke', '#111'); p.setAttribute('stroke-width', '2.2'); svg.appendChild(p);
      const ang = Math.atan2(z[1] - c2[1], z[0] - c2[0]), L = 11;
      const hd = document.createElementNS(NS, 'path');
      hd.setAttribute('d', 'M' + [z[0] - L * Math.cos(ang - 0.45), z[1] - L * Math.sin(ang - 0.45)] + ' L' + z + ' L' + [z[0] - L * Math.cos(ang + 0.45), z[1] - L * Math.sin(ang + 0.45)]);
      hd.setAttribute('fill', 'none'); hd.setAttribute('stroke', '#111'); hd.setAttribute('stroke-width', '2.2'); hd.setAttribute('stroke-linejoin', 'round'); svg.appendChild(hd);
      bd.appendChild(svg); it.el.removeAttribute('data-note'); it.el.removeAttribute('data-side'); n++;
    }
  }
  return { n, boards: [...document.querySelectorAll('.board')].map(x => { const r = x.getBoundingClientRect(); return [x.id, Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)]; }) };
})()`);
const nb = await b.ev(`(() => {
  // Figma does not know Thai word boundaries: fix every wrapped line where Chrome broke it
  let count = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = []; while (walker.nextNode()) { const t = walker.currentNode; if (t.data.trim() && t.parentElement.closest('.board') && !t.parentElement.closest('svg,style')) nodes.push(t); }
  for (const t of nodes) {
    const ws = getComputedStyle(t.parentElement).whiteSpace; if (ws.startsWith('pre') || ws === 'nowrap') continue;
    const rg = document.createRange(); const cuts = []; let top = null;
    for (let i = 0; i < t.data.length; i++) {
      rg.setStart(t, i); rg.setEnd(t, i + 1); const rs = rg.getClientRects(); if (!rs.length) continue;
      const y = rs[0].top; if (rs[0].width === 0) continue;
      if (top !== null && y > top + 4) cuts.push(i);
      if (top === null || y > top + 4) top = y;
    }
    if (!cuts.length) continue;
    const parts = []; let prev = 0; for (const c of cuts) { parts.push(t.data.slice(prev, c).replace(/\s+$/, '')); prev = c; } parts.push(t.data.slice(prev));
    const frag = document.createDocumentFragment();
    parts.forEach((p, k) => { if (k) frag.appendChild(document.createElement('br')); frag.appendChild(document.createTextNode(k ? p.replace(/^\s+/, '') : p)); });
    const el = t.parentElement; t.replaceWith(frag); el.style.whiteSpace = 'nowrap'; count += cuts.length;
  }
  return count;
})()`);
console.log('line breaks fixed', nb);
console.log(r.n, 'notes', r.evalError || '');
const html = await b.ev('"<!DOCTYPE html>" + document.documentElement.outerHTML');
const OUT = process.argv[3] || 'final.html'; fs.writeFileSync(OUT, html);
fs.mkdirSync('check', { recursive: true });
for (const [id, x, y, w, h] of r.boards) {
  const s = await b.cmd('Page.captureScreenshot', { format: 'jpeg', quality: 75, clip: { x, y, width: w, height: h, scale: id === 'SITEMAP' ? 0.6 : 0.45 }, captureBeyondViewport: true });
  fs.writeFileSync('check/' + id + '.jpg', Buffer.from(s.result.data, 'base64'));
  console.log(id, w, h);
}
console.log('errors', b.errors);
b.close();
console.log(OUT, (fs.statSync(OUT).size / 1024).toFixed(0), 'KB');
