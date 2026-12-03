// Home page in the layout of the parliament portal: hero slider, promotion banners, service icons, content by category,
// featured slider + latest list, calendar + videos + latest activities, tabbed content slider, e-Book shelf, numbers + about cards.
// Every box is filled from data/*.json. A box that has no data shows empty slots ("ยังไม่มีข้อมูล") instead, so the
// sliders, tabs and shelf still work. An article that is in two categories is shown once per box (uniq() in core.js).
import '../shell.js';
import { CONFIG } from '../config.js';
import { $, $$, esc, icon, data, thDate, itemUrl, catOf, placeholder, pictureBox, shapeOf, shapeStyle, debounce, uniq, CAT_ICON, SECTION_ICON, TH_MONTHS_SHORT, fail } from '../core.js';
import { carousel, reveal, reducedMotion } from '../ui.js';
import { fitRows, rowSizes } from '../fit.js';
import { card, book, shelf, dateRow, flipHref } from '../render.js';
import { calendar } from '../calendar.js';

const EMPTY = 'ยังไม่มีข้อมูล';
// sections shown on the Thai home page: [name, list page, icon]
const SECTIONS = {
  articles: ['บทความ', 'articles.html', 'file-text'],
  newsletter: ['จดหมายข่าว', 'newsletter.html', 'newspaper'],
  publications: ['สิ่งพิมพ์', 'publications.html', 'book-open'],
  activities: ['กิจกรรม', 'activities.html', 'users'],
  radio: ['รายการวิทยุ', 'radio.html', 'radio'],
};
const textOf = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const clip = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s);
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const num = (n) => n.toLocaleString('th-TH');

/* Boxes that need no data ----------------------------------------------------------------------------- */
carousel($('[data-promo]'), {
  slidesPerView: 1, spaceBetween: 16, loop: true, autoplay: { delay: 5000, pauseOnMouseEnter: true },
  breakpoints: { 760: { slidesPerView: 2 } },
});
carousel($('[data-services]'), {
  slidesPerView: 2, spaceBetween: 8, slidesPerGroup: 2,
  pagination: { el: '[data-services] .swiper-pagination', clickable: true },
  navigation: { prevEl: '[data-svc-prev]', nextEl: '[data-svc-next]' },
  breakpoints: { 560: { slidesPerView: 3, slidesPerGroup: 3 }, 900: { slidesPerView: 4, slidesPerGroup: 4 }, 1100: { slidesPerView: 5, slidesPerGroup: 5 } },
});

/* Empty slots (same classes as the real boxes, linked to the list page) ------------------------------- */
const emptyCard = (sec) => {
  const [name, page] = SECTIONS[sec];
  return `<article class="card is-empty" data-reveal>
    <a class="card__media" href="${page}" tabindex="-1" aria-hidden="true">${placeholder(sec, EMPTY)}</a>
    <div class="card__body"><h3 class="card__title"><a href="${page}">${name}</a></h3><p class="card__excerpt">${EMPTY}</p></div></article>`;
};

try {
  const [items, tax, issues, videos, links, about] = await Promise.all([
    data.items(), data.taxonomy(), data.issues(), data.videos(), data.links(), data.page('about').catch(() => ({ html: '' })),
  ]);
  const thai = items.filter((it) => it.section !== 'english');
  const all = uniq(thai);
  const of = (sec) => uniq(thai.filter((it) => it.section === sec));
  const ofCat = (cat) => uniq(thai.filter((it) => it.cat === cat));
  const withThumb = (list) => list.filter((it) => it.thumb);
  const catsOf = (sec) => Object.values(tax.cats).filter((c) => c.section === sec);
  // places with one fixed spot for a picture use photos of the usual 3:2 shape, so the spot is always filled
  const isPhoto = (it) => it.ar > 1.4 && it.ar < 1.65;
  const activityPics = withThumb(of('activities')).filter(isPhoto);

  /* Hero slides ----------------------------------------------------------------------------------------- */
  const slide = ({ bg = '', eyebrow, title, lead = '', actions, visual }) => `<div class="swiper-slide"><div class="hero-slide">
      <div class="hero-slide__bg"${bg ? ` style="background-image:url('${esc(bg)}')"` : ''}></div>
      <div class="container hero-slide__grid">
        <div><span class="hero-slide__eyebrow">${eyebrow}</span><h2 class="hero-slide__title">${title}</h2>
          ${lead ? `<p class="hero-slide__lead">${lead}</p>` : ''}<div class="hero-slide__actions">${actions}</div></div>
        <div class="hero-slide__visual" aria-hidden="true">${visual}</div>
      </div></div></div>`;
  // photos are shown whole, like everywhere else (pictureBox): --one = one photo in the middle, --a / --b = two that do not overlap
  const photo = (cls, it, sec) => `<div class="hero-photo ${cls}" style="${it ? shapeStyle(it) : ''}">${it?.thumb || it?.page ? pictureBox(it, { lazy: false }) : placeholder(sec, it ? '' : EMPTY)}</div>`;
  // a publication is shown as a standing book (its cover is upright), without its own link
  const coverOnly = (it) => `<div class="hero-photo hero-photo--book" style="${shapeStyle(it)}">${book(it, { href: '#' }).replace(/<a[^>]*>|<\/a>/g, '').replace('class="book__title"', 'class="book__title" hidden')}</div>`;
  const aboutText = textOf(about?.html).replace(/^สถาบันนโยบายศึกษา \(Institute of Public Policy Studies\) (?=สถาบันนโยบายศึกษา)/, ''); // the page text starts with its heading
  const slides = [slide({
    bg: activityPics[0]?.thumb,
    eyebrow: `${icon('landmark')} Institute of Public Policy Studies (IPPS)`,
    title: 'สถาบันนโยบายศึกษา',
    lead: esc(clip(aboutText, 260)),
    actions: `<a class="btn btn--gold btn--lg" href="about.html">เกี่ยวกับ IPPS</a><a class="btn btn--light btn--lg" href="register.html">${icon('user-plus')} สมัครสมาชิก</a>`,
    visual: photo('hero-photo--a', activityPics[0], 'activities') + photo('hero-photo--b', activityPics[1], 'publications'),
  })];
  for (const sec of ['activities', 'publications', 'articles']) {
    const [name, page, ic] = SECTIONS[sec];
    const it = withThumb(of(sec))[0] || of(sec)[0];
    const cat = it && catOf(tax, it.cat).th;
    slides.push(it
      ? slide({
        bg: it.thumb, eyebrow: `${icon(ic)} ${name}${cat !== name ? ` · ${esc(cat)}` : ''}`, title: esc(it.title), lead: esc(clip(it.excerpt || '', 220)),
        actions: `<a class="btn btn--gold btn--lg" href="${itemUrl(it)}">อ่านต่อ</a><a class="btn btn--light btn--lg" href="${page}">${name}ทั้งหมด</a>`,
        visual: sec === 'publications' && it.thumb ? coverOnly(it) : photo('hero-photo--one', it, sec),
      })
      : slide({
        eyebrow: `${icon(ic)} ${name}`, title: `${name}ล่าสุด`, lead: EMPTY,
        actions: `<a class="btn btn--gold btn--lg" href="${page}">${name}ทั้งหมด</a>`,
        visual: photo('hero-photo--one', null, sec),
      }));
  }
  if (videos[0]) {
    const v = videos[0];
    slides.push(slide({
      bg: v.thumb, eyebrow: `${icon('video')} วิดีโอ`, title: esc(v.title),
      actions: `<button class="btn btn--gold btn--lg" type="button" data-video="${esc(v.id)}" data-title="${esc(v.title)}"${v.file ? ` data-file="${esc(v.file)}"` : ''}>${icon('play')} ชมวิดีโอ</button><a class="btn btn--light btn--lg" href="videos.html">วิดีโอทั้งหมด</a>`,
      visual: photo('hero-photo--one hero-photo--video', { thumb: v.thumb, ar: 16 / 9 }),
    }));
  }
  $('[data-hero-slides]').innerHTML = slides.join('');
  const hero = carousel($('[data-hero]'), {
    effect: 'fade', fadeEffect: { crossFade: true }, loop: true, speed: 900,
    autoplay: { delay: 6500, disableOnInteraction: false, pauseOnMouseEnter: true },
    pagination: { el: '[data-hero] .swiper-pagination', clickable: true },
    navigation: { prevEl: '[data-hero-prev]', nextEl: '[data-hero-next]' },
  });
  const toggle = $('[data-hero-toggle]');
  if (reducedMotion()) toggle.hidden = true;
  toggle.addEventListener('click', () => {
    if (!hero?.autoplay) return;
    const playing = hero.autoplay.running && !hero.autoplay.paused;
    if (playing) hero.autoplay.stop(); else hero.autoplay.start();
    toggle.setAttribute('aria-pressed', String(playing));
    toggle.setAttribute('aria-label', playing ? 'เล่นสไลด์อัตโนมัติ' : 'หยุดเลื่อนสไลด์อัตโนมัติ');
    toggle.innerHTML = icon(playing ? 'play' : 'pause');
  });

  /* Content by category: one panel per part of the site, each category with its number of items ------------- */
  const rows = (sec) => catsOf(sec).map((c) => [c.th, c.url, c.count, CAT_ICON[c.slug] || 'file-text']);
  const panels = [
    ['newsletter', 'จดหมายข่าว', 'newsletter.html', [...rows('newsletter'), ['ฉบับย้อนหลัง', 'newsletter-archive.html', issues.length, 'archive']]],
    ['articles', 'บทความ', 'articles.html', rows('articles')],
    ['publications', 'สิ่งพิมพ์', 'publications.html', rows('publications')],
    ['activities', 'กิจกรรมและสื่อ', 'activities.html', [...rows('activities'), ...rows('radio'), ['วิดีโอ', 'videos.html', videos.length, 'video']]],
    ['about', 'เกี่ยวกับ IPPS', 'about.html', [['เกี่ยวกับสถาบัน', 'about.html', null, 'info'], ...rows('about'), ['เว็บไซต์แนะนำ', 'links.html', links.length, 'link']]],
    ['english', 'English', 'english.html', rows('english')],
  ].filter(([sec]) => tax.sections[sec]);
  $('[data-cat-panels]').innerHTML = panels.map(([sec, name, page, list]) => `<section class="cat-panel" aria-labelledby="cp-${sec}" data-reveal${sec === 'english' ? ' lang="en"' : ''}>
      <h3 class="cat-panel__head ph--${sec}" id="cp-${sec}"><a href="${page}">${icon(SECTION_ICON[sec])} <span>${esc(name)}</span> ${icon('arrow-right', 'cat-panel__go')}</a></h3>
      <ul>${list.map(([label, href, n, ic]) => `<li><a href="${esc(href)}">${icon(ic)} <span>${esc(label)}</span>${n === null ? '' : `<b>${num(n)}</b>`}</a></li>`).join('')}</ul></section>`).join('');

  /* Featured slider (the newest 3:2 photo from different categories, so all slides have the same height) + latest list */
  const photos = [];
  for (const cat of ['activities', 'social-reform', 'political-reform', 'article', 'qa', 'democracy', 'from-ipps', 'radio']) {
    const it = withThumb(ofCat(cat)).find((x) => isPhoto(x) && !photos.some((f) => f.thumb === x.thumb || (f.g && f.g === x.g)));
    if (it) photos.push(it);
  }
  const featured = photos.sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 5);
  const zoneBg = activityPics[2] || featured[0];
  $('[data-news-bg]').style.backgroundImage = zoneBg ? `url('${zoneBg.thumb}')` : '';
  $('[data-news-feature] .swiper-wrapper').innerHTML = featured.length
    ? featured.map((it) => `<div class="swiper-slide"><a class="nf-slide" href="${itemUrl(it)}">
        <div class="nf-slide__media">${pictureBox(it, { lazy: false })}</div>
        <div class="nf-slide__title">${esc(it.title)}</div><div class="nf-slide__date">${thDate(it.date)} · ${esc(catOf(tax, it.cat).th)}</div></a></div>`).join('')
    : ['articles', 'publications', 'activities'].map((sec) => `<div class="swiper-slide"><a class="nf-slide is-empty" href="${SECTIONS[sec][1]}">
        <div class="nf-slide__media">${placeholder(sec, EMPTY)}</div>
        <div class="nf-slide__title">${SECTIONS[sec][0]}</div><div class="nf-slide__date">${EMPTY}</div></a></div>`).join('');
  carousel($('[data-news-feature]'), { slidesPerView: 1, spaceBetween: 16, autoplay: { delay: 5200, pauseOnMouseEnter: true }, pagination: { el: '[data-news-feature] .swiper-pagination', clickable: true } });
  const latest = all.slice(0, 5);
  $('[data-latest]').innerHTML = latest.length
    ? latest.map((it, i) => `<a class="news-row" href="${itemUrl(it)}">
        <span class="news-row__icon">${icon('megaphone')}</span>
        <span><span class="news-row__title">${esc(it.title)}</span><span class="news-row__date">${thDate(it.date)} · ${esc(catOf(tax, it.cat).th)}</span></span>
        ${i < CONFIG.newBadgeCount ? '<span class="badge-new">NEW!</span>' : '<span></span>'}</a>`).join('')
    : times(5, () => `<a class="news-row is-empty" href="search.html">
        <span class="news-row__icon">${icon('megaphone')}</span>
        <span><span class="news-row__title">หัวข้อเรื่อง</span><span class="news-row__date">${EMPTY}</span></span><span></span></a>`).join('');

  /* Publication calendar, video tiles, latest activities ----------------------------------------------------- */
  calendar($('[data-calendar]'), { items: all, start: all[0]?.date });
  const vtile = (tag, title, pic = '') => `<span class="vtile__pic">${pic ? `<img src="${esc(pic)}" alt="" loading="lazy">` : ''}<span class="vtile__play">${icon('play')}</span></span>
        <span class="vtile__body"><span class="vtile__tag">${tag}</span><span class="vtile__title">${esc(title)}</span></span>`;
  $('[data-vtiles]').innerHTML = videos.length
    ? videos.slice(0, 2).map((v, i) => `<button class="vtile" type="button" data-video="${esc(v.id)}" data-title="${esc(v.title)}"${v.file ? ` data-file="${esc(v.file)}"` : ''}>${vtile(i ? 'ชมวิดีโอ' : 'วิดีโอแนะนำ', v.title, v.thumb)}</button>`).join('')
    : ['วิดีโอแนะนำ', 'ชมวิดีโอ'].map((tag) => `<a class="vtile vtile--empty" href="videos.html">${vtile(tag, EMPTY)}</a>`).join('');
  const acts = of('activities').slice(0, 5);
  $('[data-acts]').innerHTML = acts.length
    ? acts.map((it) => {
      const [y, m, d] = String(it.date || '').split('-').map(Number);
      return dateRow({ href: itemUrl(it), top: y ? String(d) : '–', bottom: y ? `${TH_MONTHS_SHORT[m - 1]} ${y + 543}` : '', title: it.title, desc: clip(it.excerpt || '', 120) });
    }).join('')
    : times(4, () => dateRow({ href: 'activities.html', top: '–', bottom: '', title: 'ชื่อกิจกรรม', desc: EMPTY }).replace('class="dbrow"', 'class="dbrow is-empty"')).join('');

  /* Latest content: tabs (part of the site) → buttons (category) → slider -------------------------------------- */
  const tabs = $('[data-tabs]');
  const tabCats = $('[data-tab-cats]');
  const tabSecs = Object.keys(SECTIONS).filter((sec) => tax.sections[sec]);
  tabs.innerHTML = tabSecs.map((sec, i) => `<button class="tab" type="button" role="tab" id="tab-${sec}" aria-selected="${i === 0}" aria-controls="tab-panel" data-sec="${sec}">${icon(SECTIONS[sec][2])} ${SECTIONS[sec][0]}</button>`).join('');
  const tabBox = $('[data-tab-swiper]');
  tabBox.id = 'tab-panel';
  tabBox.setAttribute('role', 'tabpanel');
  let tabSwiper;
  let tabSec;
  let tabCat;
  let tabRows; // number of cards on each slide
  const tabList = () => (tabCat === 'all' ? of(tabSec) : ofCat(tabCat)).slice(0, 12);
  const rowsNow = () => rowSizes(tabBox, tabList().length ? tabList().map(shapeOf) : times(4, () => 4 / 3));
  const showList = (cat = 'all') => {
    tabCat = cat;
    const [name, page] = SECTIONS[tabSec];
    const several = catsOf(tabSec).length > 1;
    const list = tabList();
    $$('[data-cat]', tabCats).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
    const cards = list.length ? list.map((it) => card(it, tax, { showCat: several && cat === 'all' })) : times(4, () => emptyCard(tabSec));
    // every slide is one full row of whole cards (fit.js)
    tabRows = rowsNow();
    let k = 0;
    const slideRows = tabRows.map((n) => cards.slice(k, (k += n)));
    $('[data-tab-all]').href = cat === 'all' ? page : catOf(tax, cat).url;
    $('[data-tab-all]').textContent = `ดู${cat === 'all' ? name : catOf(tax, cat).th}ทั้งหมด`;
    tabSwiper?.destroy(true, true);
    $('.swiper-wrapper', tabBox).innerHTML = slideRows.map((row, i) => `<div class="swiper-slide"><div class="fit-grid" data-fit="${i === slideRows.length - 1 ? 'last' : 'row'}">${row.join('')}</div></div>`).join('');
    fitRows(tabBox);
    tabSwiper = carousel(tabBox, { slidesPerView: 1, spaceBetween: 26, autoHeight: true, navigation: { prevEl: '[data-tab-prev]', nextEl: '[data-tab-next]' } });
    reveal(tabBox);
  };
  const showTab = (sec) => {
    tabSec = sec;
    const cats = catsOf(sec);
    tabCats.hidden = cats.length < 2;
    tabCats.innerHTML = cats.length < 2 ? '' : [['all', 'ทั้งหมด'], ...cats.map((c) => [c.slug, c.th])]
      .map(([slug, label]) => `<button class="tab tab--sm" type="button" data-cat="${slug}" aria-pressed="false">${esc(label)}</button>`).join('');
    tabBox.setAttribute('aria-labelledby', `tab-${sec}`);
    showList();
  };
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sec]');
    if (!b) return;
    $$('.tab', tabs).forEach((t) => t.setAttribute('aria-selected', String(t === b)));
    showTab(b.dataset.sec);
  });
  tabs.addEventListener('keydown', (e) => {
    const list = $$('.tab', tabs);
    const i = list.indexOf(document.activeElement);
    if (i < 0 || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const n = list[(i + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length];
    n.focus(); n.click();
  });
  tabCats.addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (b) showList(b.dataset.cat); });
  showTab(tabSecs[0]);
  // another window width can need other rows; the height of a slide also changes when the fonts arrive
  window.addEventListener('resize', debounce(() => { if (String(rowsNow()) !== String(tabRows)) showList(tabCat); else tabSwiper?.updateAutoHeight?.(0); }, 200));
  document.fonts?.ready.then(() => requestAnimationFrame(() => tabSwiper?.updateAutoHeight?.(0)));

  /* e-Book shelf: one shelf per kind of publication ------------------------------------------------------------- */
  const pdfIssues = issues.filter((is) => is.pdf);
  const shelves = [
    ...catsOf('publications').map((c) => [c.slug, c.th, c.url, () => ofCat(c.slug).slice(0, 8).map((it) => book(it))]),
    ...(pdfIssues.length ? [['issues', 'จดหมายข่าว e-Book', 'newsletter-archive.html', () => pdfIssues.slice(0, 8).map((is) => book({ title: is.title, thumb: is.cover, ar: is.ar }, { href: flipHref(is), sub: `จดหมายข่าว · ${TH_MONTHS_SHORT[is.month - 1]} ${is.year}` }))]] : []),
  ];
  const shelfTabs = $('[data-shelf-tabs]');
  shelfTabs.innerHTML = shelves.map(([id, name]) => `<button class="tab" type="button" data-shelf-id="${id}" aria-pressed="false">${esc(name)}</button>`).join('');
  const showShelf = (id) => {
    const [, name, href, books] = shelves.find((s) => s[0] === id) || ['', 'สิ่งพิมพ์', 'publications.html', () => []];
    const list = books();
    $$('[data-shelf-id]', shelfTabs).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.shelfId === id)));
    $('[data-shelf]').innerHTML = shelf(list.length ? list : times(8, () => book({ title: 'ชื่อหนังสือ', thumb: '' }, { href, sub: EMPTY })), 4);
    $('[data-shelf-all]').href = href;
    $('[data-shelf-all]').textContent = `ดู${name}ทั้งหมด`;
  };
  shelfTabs.addEventListener('click', (e) => { const b = e.target.closest('[data-shelf-id]'); if (b) showShelf(b.dataset.shelfId); });
  showShelf(shelves[0]?.[0]);

  /* Numbers (count up when they scroll into view) + about cards -------------------------------------------- */
  const counts = [
    [issues.length, 'จดหมายข่าว (ฉบับ)'],
    [of('articles').length, 'บทความ'],
    [of('publications').length, 'สิ่งพิมพ์และสื่อความรู้'],
    [of('activities').length, 'กิจกรรม'],
    [of('radio').length, 'รายการวิทยุ'],
  ];
  const stats = [...counts.filter(([n]) => n > 0), ...counts.filter(([n]) => !n)].slice(0, 4);
  const statsEl = $('[data-stats]');
  statsEl.innerHTML = stats.map(([n, label]) => `<div class="stat"><strong data-count="${n}">${num(n)}</strong><span>${esc(label)}</span></div>`).join('');
  if (stats.some(([n]) => n > 0) && !reducedMotion() && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      $$('[data-count]', statsEl).forEach((el) => {
        const end = Number(el.dataset.count);
        const t0 = performance.now();
        const step = (t) => { const p = Math.min(1, (t - t0) / 1200); el.textContent = num(Math.round(end * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    });
    io.observe(statsEl);
  }
  const lastYear = thai.find((it) => it.cat === 'ipps-last-year');
  const aboutTexts = [clip(aboutText, 180), lastYear ? lastYear.title : ''];
  $$('[data-about-text]').forEach((el) => { const t = aboutTexts[Number(el.dataset.aboutText)]; if (t) el.textContent = t; });
  const aboutPics = [activityPics[3], activityPics[4]];
  $$('[data-about-bg]').forEach((el) => { const p = aboutPics[Number(el.dataset.aboutBg)]; el.innerHTML = p ? pictureBox(p) : placeholder('about', EMPTY); });

  reveal();
} catch (err) {
  fail($('[data-hero-slides]') || $('#main-content'), err);
  reveal();
}
