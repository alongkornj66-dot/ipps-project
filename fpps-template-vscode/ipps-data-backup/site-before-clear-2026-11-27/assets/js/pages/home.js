// Home page — category bar, activities, publications, newsletter, latest articles, about + videos, links.
// Every block is built from data/*.json and is left out when it has no data (the site can start empty).
import '../shell.js';
import { $, $$, esc, icon, data, thDate, itemUrl, catOf, TH_MONTHS_SHORT, fail } from '../core.js';
import { reveal, reducedMotion } from '../ui.js';
import { emptyState } from '../render.js';

const box = $('[data-home]');
const textOf = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const head = (kicker, title, id, href, label) => `<div class="hm-head"><div><p class="hm-kicker">${kicker}</p><h2 class="hm-title" id="${id}">${title}</h2></div>
  ${href ? `<a class="hm-more" href="${href}">${label} ${icon('arrow-right')}</a>` : ''}</div>`;
const section = (cls, id, inner) => `<section class="hm-section${cls ? ' ' + cls : ''}" aria-labelledby="${id}"><div class="container">${inner}</div></section>`;

try {
  const [items, tax, videos, links, newsletters, about, contactOld] = await Promise.all([
    data.items(), data.taxonomy(), data.videos().catch(() => []), data.links().catch(() => []),
    data.newsletters().catch(() => []), data.page('about').catch(() => null), data.page('contact-old').catch(() => null),
  ]);
  const count = (f) => items.filter(f).length;
  const seen = new Set();
  const fresh = (list) => list.filter((it) => !seen.has(it.title) && seen.add(it.title)); // the old site posted some items twice

  /* Category bar ---------------------------------------------------------------------------------- */
  const cats = [
    ['newsletter.html', 'newspaper', 'จดหมายข่าว', newsletters.length, 'ฉบับ'],
    ['articles.html', 'file-text', 'บทความ', count((i) => i.section === 'articles'), 'เรื่อง'],
    ['publications.html', 'book-open', 'สิ่งพิมพ์', count((i) => i.section === 'publications'), 'รายการ'],
    ['activities.html', 'users', 'กิจกรรม', count((i) => i.section === 'activities'), 'กิจกรรม'],
    ['radio.html', 'radio', 'รายการวิทยุ', count((i) => i.section === 'radio'), 'ตอน'],
    ['english.html', 'globe', 'English', count((i) => i.section === 'english'), 'items', 'en'],
  ].filter((c) => c[3] > 0);
  const catBar = cats.length ? `<nav class="hm-cats" aria-label="หมวดเนื้อหา"><div class="container"><ul class="hm-cats__list">
    ${cats.map(([href, ic, th, n, unit, lang]) => `<li><a class="hm-cat" href="${href}"${lang ? ` lang="${lang}"` : ''}>
      <span class="hm-cat__icon">${icon(ic)}</span><span class="hm-cat__name">${th}</span><span class="hm-cat__count">${n.toLocaleString('th-TH')} ${unit}</span></a></li>`).join('')}
  </ul></div></nav>` : '';

  /* Activities: four photo cards ------------------------------------------------------------------- */
  const acts = fresh(items.filter((i) => i.section === 'activities' && i.thumb)).slice(0, 4);
  const actHtml = acts.length ? section('', 'hm-act-h', head('Activities', 'กิจกรรมของสถาบัน', 'hm-act-h', 'activities.html', 'ดูกิจกรรมทั้งหมด')
    + `<div class="hm-acts">${acts.map((it) => `<article class="hm-card" data-reveal>
        <div class="hm-card__pic"><img src="${esc(it.thumb)}" alt="" loading="lazy" decoding="async"></div>
        <div class="hm-card__body"><span class="hm-card__date">${icon('calendar')} ${thDate(it.date)}</span>
          <h3 class="hm-card__title"><a href="${itemUrl(it)}">${esc(it.title)}</a></h3></div></article>`).join('')}</div>`) : '';

  /* Publications: a row of book covers ------------------------------------------------------------- */
  const books = fresh(items.filter((i) => i.section === 'publications' && i.thumb)).slice(0, 6);
  const bookHtml = books.length ? section('hm-section--tint', 'hm-pub-h', head('Publications', 'สิ่งพิมพ์', 'hm-pub-h', 'publications.html', 'ดูสิ่งพิมพ์ทั้งหมด')
    + `<div class="hm-books">${books.map((it) => `<article class="hm-book" data-reveal>
        <span class="hm-book__cover"><img src="${esc(it.thumbBig || it.thumb)}" alt="" loading="lazy" decoding="async"></span>
        <h3 class="hm-book__title"><a href="${itemUrl(it)}">${esc(it.title)}</a></h3></article>`).join('')}</div>`) : '';

  /* Newsletter: latest issue + four more ----------------------------------------------------------- */
  const nlName = (x) => `ฉบับเดือน${x.monthTh} ${x.year}`;
  const flip = (x) => `flipbook.html?file=${encodeURIComponent(x.pdf)}&title=${encodeURIComponent('จดหมายข่าว ' + nlName(x))}&back=index.html`;
  const latest = newsletters[0];
  const more = newsletters.slice(1).sort((a, b) => Boolean(b.cover) - Boolean(a.cover)).slice(0, 4);
  const nlDesc = (textOf(contactOld?.html).match(/ปฏิรูปการเมือง-กระจายอำนาจ เป็นจดหมายข่าวรายเดือน[^.]*?วัฒนธรรม/) || [])[0];
  const nlHtml = latest ? section('', 'hm-nl-h', head('Newsletter', 'จดหมายข่าว', 'hm-nl-h', 'newsletter.html', 'ดูทุกฉบับ')
    + `<div class="hm-nl" data-reveal>
        <a class="hm-nl__cover" href="${flip(latest)}" aria-label="อ่านจดหมายข่าว ${nlName(latest)} แบบ e-Book">${latest.cover
          ? `<img src="${esc(latest.cover)}" alt="" width="619" height="225">` : `<span class="hm-nl__gen">${nlName(latest)}</span>`}</a>
        <div><p class="hm-kicker">ฉบับล่าสุด</p><h3 class="hm-nl__name">${nlName(latest)}</h3>
          ${nlDesc ? `<p class="hm-nl__desc">${esc(nlDesc)}</p>` : ''}
          <div class="hm-nl__actions"><a class="btn btn--primary" href="${flip(latest)}">${icon('book-open')} อ่านแบบ e-Book</a>
            <a class="btn btn--outline" href="${esc(latest.pdf)}" data-download data-title="จดหมายข่าว ${nlName(latest)}" data-id="nl-${latest.year}-${latest.month}">${icon('download')} ดาวน์โหลด PDF</a></div></div></div>
      ${more.length ? `<div class="hm-issues">${more.map((x) => `<a class="hm-issue" href="${flip(x)}" data-reveal>${x.cover
        ? `<img src="${esc(x.cover)}" alt="" loading="lazy">` : `<span class="hm-issue__gen">${x.monthTh} ${x.year}</span>`}<span class="hm-issue__cap">${nlName(x)} ${icon('book-open')}</span></a>`).join('')}</div>` : ''}`) : '';

  /* Latest articles -------------------------------------------------------------------------------- */
  const news = fresh(items.filter((i) => i.section === 'articles')).slice(0, 6);
  const newsHtml = news.length ? section('hm-section--tint', 'hm-news-h', head('Articles', 'บทความล่าสุด', 'hm-news-h', 'articles.html', 'ดูบทความทั้งหมด')
    + `<div class="hm-news">${news.map((it) => {
      const [y, m, d] = String(it.date || '').split('-').map(Number);
      return `<article class="hm-news__item" data-reveal>
        ${y ? `<span class="hm-news__date" aria-hidden="true"><b>${d}</b><small>${TH_MONTHS_SHORT[m - 1]} ${y + 543}</small></span>` : '<span></span>'}
        <div><span class="hm-news__cat">${esc(catOf(tax, it.cat).th)}</span><h3 class="hm-news__title"><a href="${itemUrl(it)}">${esc(it.title)}</a></h3>
          ${it.excerpt ? `<p class="hm-news__text">${esc(it.excerpt)}</p>` : ''}${y ? `<span class="sr-only">${thDate(it.date)}</span>` : ''}</div></article>`;
    }).join('')}</div>`) : '';

  /* About + numbers + videos ----------------------------------------------------------------------- */
  const aboutText = textOf(about?.html).match(/สถาบันนโยบายศึกษา \(Institute of Public Policy Studies\) เป็นองค์กร[^.]*?มีส่วนร่วม/)?.[0];
  const founded = Number((textOf(about?.html).match(/ก่อกำเนิดในเดือน\S+ พ\.ศ\. (25\d\d)/) || [])[1]) || 0;
  const stats = [
    founded && [new Date().getFullYear() + 543 - founded, `ปี นับจาก พ.ศ. ${founded}`],
    [count((i) => i.section === 'articles'), 'บทความ'],
    [count((i) => i.section === 'publications'), 'สิ่งพิมพ์และสื่อ'],
    [count((i) => i.section === 'activities'), 'กิจกรรม'],
  ].filter((s) => s && s[0] > 0);
  const aboutHtml = aboutText || stats.length || videos.length ? section('hm-section--navy', 'hm-about-h', `<div class="hm-about">
      <div data-reveal><p class="hm-kicker">About IPPS</p><h2 class="hm-title" id="hm-about-h">สถาบันนโยบายศึกษา</h2>
        ${aboutText ? `<p class="hm-about__lead">${esc(aboutText)}</p>` : ''}
        ${stats.length ? `<div class="hm-stats">${stats.map(([v, label]) => `<div class="hm-stat"><strong data-count="${v}">${v.toLocaleString('th-TH')}</strong><span>${label}</span></div>`).join('')}</div>` : ''}
        <div class="hm-about__actions"><a class="btn btn--gold" href="about.html">รู้จักสถาบัน</a><a class="btn btn--light" href="contact.html">ติดต่อเรา</a></div></div>
      ${videos.length ? `<div class="hm-videos" data-reveal>${videos.slice(0, 2).map((v) => `<button class="hm-video" type="button" data-video="${esc(v.id)}" data-title="${esc(v.title)}">
        <img src="${esc(v.thumb)}" alt="" loading="lazy"><span class="hm-video__play">${icon('play')}</span><span class="hm-video__title">${esc(v.title)}</span></button>`).join('')}</div>` : ''}
    </div>`) : '';

  /* Recommended websites --------------------------------------------------------------------------- */
  const linkHtml = links.length ? section('', 'hm-links-h', head('Links', 'เว็บไซต์แนะนำ', 'hm-links-h', 'links.html', 'ดูทั้งหมด')
    + `<ul class="hm-links">${links.slice(0, 10).map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title)} ${icon('external')}<span class="sr-only"> (เปิดในแท็บใหม่)</span></a></li>`).join('')}</ul>`) : '';

  const html = catBar + actHtml + bookHtml + nlHtml + newsHtml + aboutHtml + linkHtml;
  box.innerHTML = html || `<div class="container" style="padding-block:60px">${emptyState('ยังไม่มีข้อมูล')}</div>`;
  reveal(box);

  // numbers count up once they scroll into view
  const statsEl = $('.hm-stats', box);
  if (statsEl && !reducedMotion() && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      $$('[data-count]', statsEl).forEach((el) => {
        const end = Number(el.dataset.count);
        const t0 = performance.now();
        const step = (t) => { const p = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString('th-TH'); if (p < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    });
    io.observe(statsEl);
  }
} catch (err) {
  fail(box, err);
}
