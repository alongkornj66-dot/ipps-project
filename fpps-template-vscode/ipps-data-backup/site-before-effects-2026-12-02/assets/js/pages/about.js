// About section (portal layout): about.html, ipps-last-year.html, links.html
import '../shell.js';
import { $, $$, esc, icon, data, thDate, itemUrl, fail, placeholder, pictureBox, shapeStyle } from '../core.js';
import { reveal } from '../ui.js';
import { emptyState } from '../render.js';
import { fillProse } from '../prose.js';

const here = location.pathname.split('/').pop();
$$('[data-side-menu] a').forEach((a) => { if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page'); });

const box = $('[data-content]');
try {
  const page = document.body.dataset.page;
  if (page === 'about') {
    const p = await data.page('about');
    box.innerHTML = p.html ? '<div class="sheet sheet--inner"><div class="prose"></div></div>' : emptyState('ยังไม่มีข้อมูล');
    if (p.html) fillProse($('.prose', box), p.html, { toc: false });
  } else if (page === 'last-year') {
    const items = await data.items();
    const list = items.filter((it) => it.cat === 'ipps-last-year');
    if (!list.length) box.innerHTML = emptyState('ยังไม่มีข้อมูล'); else
    box.innerHTML = `<div class="timeline">${list.map((it) => {
      const yr = (/(19|20)\d{2}/.exec(it.title) || [])[0];
      return `<div class="tl-item" data-reveal><a class="tl-card" href="${itemUrl(it)}" style="${shapeStyle(it)}">
        <div class="tl-card__media">${it.thumb || it.page ? pictureBox(it) : placeholder('about', yr || '', 'calendar')}</div>
        <div><span class="tl-year">${yr ? `ปี ค.ศ. ${yr} (พ.ศ. ${Number(yr) + 543})` : esc(thDate(it.date))}</span>
          <h3 style="font-size:1.3rem;margin:6px 0">${esc(it.title)}</h3>
          <p class="muted" style="margin:0">${esc(it.excerpt)}</p>
          <span class="btn btn--outline btn--sm" style="margin-top:12px">อ่านต่อ ${icon('arrow-right')}</span></div></a></div>`;
    }).join('')}</div>`;
  } else if (page === 'links') {
    const links = await data.links();
    if (!links.length) box.innerHTML = emptyState('ยังไม่มีข้อมูล'); else
    box.innerHTML = `<div class="grid grid--2">${links.map((l) => `<a class="link-card" href="${esc(l.url)}" target="_blank" rel="noopener" data-reveal>
        <span class="link-card__mark" aria-hidden="true">${esc(l.host.replace(/^(www\d?\.)/, '').slice(0, 2))}</span>
        <span><strong>${esc(l.title)}</strong><small>${esc(l.host)}</small></span>${icon('external')}<span class="sr-only">(เปิดในแท็บใหม่)</span></a>`).join('')}</div>`;
  }
  reveal();
} catch (err) {
  fail(box, err);
}
