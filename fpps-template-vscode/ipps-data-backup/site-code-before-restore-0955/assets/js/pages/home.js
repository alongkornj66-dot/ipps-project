// Home page: below the IPPS banner, the two-column layout of the old www.fpps.or.th with its content —
// latest activities and publications on the left; YouTube, e-Library and Link on the right
import '../shell.js';
import { $, esc, icon, data, itemUrl, fail } from '../core.js';
import { oldHeadImg } from '../ifront.js';
import { emptyState } from '../render.js';

const box = $('[data-home]');
const more = (href, label = 'รายละเอียด...') => `<a class="if-more" href="${esc(href)}">${esc(label)}</a>`;
const block = (key, id, inner) => `<section class="if-block" aria-labelledby="${id}"><h2 class="if-head" id="${id}">${oldHeadImg(key)}</h2>${inner}</section>`;
// picture + title + short text; a book cover opens its large version like the old site's "enlarge" pop-up
const row = (it) => `<article class="if-media">
    ${it.thumbBig
      ? `<button class="if-media__cover" type="button" data-lightbox="home-covers" data-full="${esc(it.thumbBig)}" data-caption="${esc(it.title)}" aria-label="ขยายปก ${esc(it.title)}"><img src="${esc(it.thumb)}" alt="" loading="lazy"></button>`
      : `<a class="if-media__cover" href="${itemUrl(it)}" tabindex="-1" aria-hidden="true"><img src="${esc(it.thumb)}" alt="" loading="lazy"></a>`}
    <div><h3 class="if-item__title"><a href="${itemUrl(it)}">${esc(it.title)}</a></h3>
      ${it.excerpt ? `<p class="if-item__text">${esc(it.excerpt)}</p>` : ''}${more(itemUrl(it))}</div></article>`;

try {
  const [items, videos, links] = await Promise.all([data.items(), data.videos(), data.links()]);
  const seen = new Set();
  const latest = (pick, n) => items.filter((it) => pick(it) && it.thumb && !seen.has(it.title) && seen.add(it.title)).slice(0, n); // the old site posted some items twice
  const activities = latest((it) => it.cat === 'activities', 5);
  const publications = latest((it) => it.section === 'publications', 4);
  // each block appears only when there is data for it (the site starts empty: data/*.json)
  const main = [
    activities.length ? block('activities', 'h-act', activities.map(row).join('') + more('activities.html', 'ดูกิจกรรมทั้งหมด')) : '',
    publications.length ? block('publications', 'h-pub', publications.map(row).join('') + more('publications.html', 'ดูสิ่งพิมพ์ทั้งหมด')) : '',
  ].join('');
  const side = [
    videos.length ? `<div class="if-block if-videos">${videos.slice(0, 2).map((v) => `<button class="if-video" type="button" data-video="${esc(v.id)}" data-title="${esc(v.title)}">
        <img src="${esc(v.thumb)}" alt="" loading="lazy"><span class="if-video__play">${icon('play')}</span><span class="if-video__title">${esc(v.title)}</span></button>`).join('')}</div>` : '',
    publications.length ? block('elibrary', 'h-elib', `<a class="if-pic" href="publications.html"><img src="uploads/pubpic/icon-elibrary.gif" width="299" height="247" loading="lazy"
        alt="IPPS e-Library: วันนี้คุณสามารถเลือกอ่านหนังสือที่พิมพ์โดยสถาบันนโยบายศึกษา ผ่านเว็บไซต์ ออนไลน์ได้ทันที"></a>`) : '',
    links.length ? block('links', 'h-links', `<ul class="if-links">${links.slice(0, 4).map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title)}</a></li>`).join('')}</ul>${more('links.html')}`) : '',
  ].join('');
  box.innerHTML = main || side
    ? `<div class="ifront"><div class="ifront__main">${main || emptyState('ยังไม่มีข้อมูล')}</div>
        <aside class="ifront__side" aria-label="วิดีโอ e-Library และเว็บไซต์แนะนำ">${side}</aside></div>`
    : emptyState('ยังไม่มีข้อมูล');
} catch (err) {
  fail(box, err);
}
