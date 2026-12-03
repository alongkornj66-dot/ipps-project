// HTML builders for the list styles taken from the reference site.
import { esc, icon, thDate, itemUrl, mediaHTML, pictureBox, shapeOf, shapeStyle, catOf, CAT_ICON, highlight } from './core.js';

// News-style card (committee portal): picture, date chip (below the picture, so it covers nothing), title, excerpt.
// Put cards in <div class="fit-grid" data-fit> and call fitRows() (fit.js), which gives each card its width.
export function card(it, tax, { q = '', showCat = true } = {}) {
  const c = catOf(tax, it.cat);
  return `<article class="card" data-ar="${shapeOf(it)}" style="${shapeStyle(it)}" data-reveal>
    <a class="card__media" href="${itemUrl(it)}" tabindex="-1" aria-hidden="true">${mediaHTML(it, tax)}</a>
    <div class="card__body">
      ${it.date ? `<span class="card__badge">${icon('calendar')} ${thDate(it.date)}</span>` : ''}
      ${showCat ? `<a class="chip card__cat" href="${esc(c.url)}" style="position:relative;z-index:1">${esc(c.th)}</a>` : ''}
      <h3 class="card__title"><a href="${itemUrl(it)}">${highlight(it.title, q)}</a></h3>
      ${it.excerpt ? `<p class="card__excerpt">${highlight(it.excerpt, q)}</p>` : ''}
      <div class="card__meta">${it.author ? `<span>${icon('user')} ${esc(it.author)}</span>` : ''}${it.files ? `<span>${icon('file-text')} มีไฟล์แนบ</span>` : ''}</div>
    </div>
  </article>`;
}

// Journal row (reference: วารสาร page) — cover left (all covers have the same height), title, date
export function journalRow(it, tax, { q = '' } = {}) {
  const c = catOf(tax, it.cat);
  return `<article class="jrow${shapeOf(it) > 2 ? ' jrow--wide' : ''}" style="${shapeStyle(it)}" data-reveal>
    <div class="jrow__cover">${mediaHTML(it, tax, { label: false })}</div>
    <div class="jrow__body">
      <h3 class="jrow__title"><a href="${itemUrl(it)}">${highlight(it.title, q)}</a></h3>
      <div class="jrow__meta">${it.date ? `<span>${icon('calendar')} ลงวันที่ ${thDate(it.date)}</span>` : ''}<span>${icon(CAT_ICON[it.cat] || 'file-text')} ${esc(c.th)}</span>${it.author ? `<span>${icon('user')} ${esc(it.author)}</span>` : ''}</div>
      ${it.excerpt ? `<p class="jrow__excerpt">${highlight(it.excerpt, q)}</p>` : ''}
    </div>
  </article>`;
}

// Book on a wooden shelf (reference: Ebook page). Generated cover when there is no picture.
export function book(it, { href, sub = 'IPPS', title } = {}) {
  const t = title || it.title;
  const pic = it.thumb || it.page;
  const cover = pic
    ? pictureBox(it)
    : `<div class="book__gen"><span class="book__gen-emblem"><img src="assets/img/ipps-emblem.gif" alt=""></span><span class="book__gen-title">${esc(t)}</span><span class="book__gen-sub">${esc(sub)}</span></div>`;
  return `<div class="book${pic ? '' : ' book--gen'}" style="${pic ? shapeStyle(it) : ''}"><a class="book__link" href="${esc(href || itemUrl(it))}"><div class="book__cover">${cover}</div><div class="book__title">${esc(t)}</div></a></div>`;
}
export function shelf(booksHtml, perRow = 4) {
  const rows = [];
  for (let i = 0; i < booksHtml.length; i += perRow) rows.push(`<div class="shelf__row" style="--per-row:${perRow}">${booksHtml.slice(i, i + perRow).join('')}</div>`);
  return `<div class="shelf">${rows.join('')}</div>`;
}

// Link that opens a newsletter issue's PDF in the page-turning reader
export const flipHref = (issue, back = 'index.html') => `flipbook.html?file=${encodeURIComponent(issue.pdf)}&title=${encodeURIComponent(`จดหมายข่าว ${issue.title}`)}&back=${encodeURIComponent(back)}`;

// Date-block row (reference: meeting agenda list)
export function dateRow({ href, top, bottom, title, desc }) {
  return `<a class="dbrow" href="${esc(href)}" data-reveal><span class="dbrow__date"><span class="dbrow__day">${esc(top)}</span><span class="dbrow__month">${esc(bottom)}</span></span>
    <span class="dbrow__body"><span class="dbrow__title">${esc(title)}</span>${desc ? `<span class="dbrow__desc">${esc(desc)}</span>` : ''}</span></a>`;
}

// Small list for side boxes
export function sideItem(it, tax) {
  return `<li><a href="${itemUrl(it)}" style="${shapeStyle(it)}"><span class="thumb">${mediaHTML(it, tax, { label: false })}</span><span><strong>${esc(it.title)}</strong><small>${thDate(it.date)}</small></span></a></li>`;
}

export function emptyState(text = 'ไม่พบข้อมูล') {
  return `<div class="empty">${icon('search')}<p>${esc(text)}</p></div>`;
}
