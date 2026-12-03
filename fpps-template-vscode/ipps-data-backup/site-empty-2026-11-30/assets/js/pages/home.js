// Home page in the layout of the parliament portal: hero slider, promotion banners, service icons, featured slider +
// latest list, activity calendar + videos + latest activities, tabbed content slider, e-Book shelf, numbers + about cards.
// Every box is filled from data/*.json. A box that has no data yet shows empty slots ("ยังไม่มีข้อมูล") instead, so the
// sliders, tabs and shelf still work and show where the content will go (the site starts without content).
import '../shell.js';
import { CONFIG } from '../config.js';
import { $, $$, esc, icon, data, thDate, itemUrl, catOf, placeholder, TH_MONTHS_SHORT, fail } from '../core.js';
import { carousel, reveal, reducedMotion } from '../ui.js';
import { card, book, shelf, dateRow } from '../render.js';
import { calendar } from '../calendar.js';

const EMPTY = 'ยังไม่มีข้อมูล';
// sections shown on the Thai home page: [name, list page, icon]
const SECTIONS = {
  articles: ['บทความ', 'articles.html', 'file-text'],
  publications: ['สิ่งพิมพ์', 'publications.html', 'book-open'],
  activities: ['กิจกรรม', 'activities.html', 'image'],
  radio: ['รายการวิทยุ', 'radio.html', 'radio'],
};
const textOf = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const clip = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s);
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/* Boxes without data: no data needed ------------------------------------------------------------------ */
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
  const [items, tax, videos, links, about] = await Promise.all([
    data.items(), data.taxonomy(), data.videos(), data.links(), data.page('about').catch(() => ({ html: '' })),
  ]);
  const thai = items.filter((it) => it.section !== 'english');
  const seen = new Set();
  const fresh = (list) => list.filter((it) => !seen.has(it.id) && seen.add(it.id));
  const withThumb = (list) => list.filter((it) => it.thumb);
  const of = (sec) => thai.filter((it) => it.section === sec);
  const activityPics = withThumb(of('activities'));

  /* Hero slides ----------------------------------------------------------------------------------------- */
  const slide = ({ bg = '', eyebrow, title, lead = '', actions, visual }) => `<div class="swiper-slide"><div class="hero-slide">
      <div class="hero-slide__bg"${bg ? ` style="background-image:url('${esc(bg)}')"` : ''}></div>
      <div class="container hero-slide__grid">
        <div><span class="hero-slide__eyebrow">${eyebrow}</span><h2 class="hero-slide__title">${title}</h2>
          ${lead ? `<p class="hero-slide__lead">${lead}</p>` : ''}<div class="hero-slide__actions">${actions}</div></div>
        <div class="hero-slide__visual" aria-hidden="true">${visual}</div>
      </div></div></div>`;
  const photo = (cls, it, sec, style = '') => `<div class="hero-photo ${cls}"${style ? ` style="${style}"` : ''}>${it?.thumb ? `<img src="${esc(it.thumb)}" alt="">` : placeholder(sec, it ? '' : EMPTY)}</div>`;
  const aboutText = clip(textOf(about?.html), 260);
  const slides = [slide({
    bg: activityPics[0]?.thumb,
    eyebrow: `${icon('landmark')} Institute of Public Policy Studies (IPPS)`,
    title: 'สถาบันนโยบายศึกษา',
    lead: esc(aboutText),
    actions: `<a class="btn btn--gold btn--lg" href="about.html">เกี่ยวกับ IPPS</a><a class="btn btn--light btn--lg" href="register.html">${icon('user-plus')} สมัครสมาชิก</a>`,
    visual: photo('hero-photo--a', activityPics[0], 'activities') + photo('hero-photo--b', activityPics[1], 'publications'),
  })];
  const tilted = 'inset:8% 0 8% 0;transform:rotate(-2deg)';
  for (const sec of ['articles', 'activities', 'publications']) {
    const [name, page, ic] = SECTIONS[sec];
    const it = withThumb(of(sec))[0] || of(sec)[0];
    slides.push(it
      ? slide({
        bg: it.thumb, eyebrow: `${icon(ic)} ${name} · ${esc(catOf(tax, it.cat).th)}`, title: esc(it.title), lead: esc(clip(it.excerpt || '', 220)),
        actions: `<a class="btn btn--gold btn--lg" href="${itemUrl(it)}">อ่านต่อ</a><a class="btn btn--light btn--lg" href="${page}">${name}ทั้งหมด</a>`,
        visual: photo('hero-photo--a', it, sec, tilted),
      })
      : slide({
        eyebrow: `${icon(ic)} ${name}`, title: `${name}ล่าสุด`, lead: EMPTY,
        actions: `<a class="btn btn--gold btn--lg" href="${page}">${name}ทั้งหมด</a>`,
        visual: photo('hero-photo--a', null, sec, tilted),
      }));
  }
  if (videos[0]) {
    const v = videos[0];
    slides.push(slide({
      bg: v.thumb, eyebrow: `${icon('video')} วิดีโอ`, title: esc(v.title),
      actions: `<button class="btn btn--gold btn--lg" type="button" data-video="${esc(v.id)}" data-title="${esc(v.title)}">${icon('play')} ชมวิดีโอ</button><a class="btn btn--light btn--lg" href="videos.html">วิดีโอทั้งหมด</a>`,
      visual: `<div class="hero-photo hero-photo--a" style="inset:20% 0 20% 0;transform:rotate(-2deg)"><img src="${esc(v.thumb)}" alt=""></div>`,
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

  /* Featured slider + latest list -------------------------------------------------------------------------- */
  const featured = withThumb(thai).slice(0, 5);
  $('[data-news-bg]').style.backgroundImage = activityPics[2] || featured[0] ? `url('${esc((activityPics[2] || featured[0]).thumb)}')` : '';
  $('[data-news-feature] .swiper-wrapper').innerHTML = featured.length
    ? featured.map((it) => `<div class="swiper-slide"><a class="nf-slide" href="${itemUrl(it)}">
        <div class="nf-slide__media"><img src="${esc(it.thumb)}" alt="" loading="lazy"></div>
        <div class="nf-slide__title">${esc(it.title)}</div><div class="nf-slide__date">${thDate(it.date)} · ${esc(catOf(tax, it.cat).th)}</div></a></div>`).join('')
    : ['articles', 'publications', 'activities'].map((sec) => `<div class="swiper-slide"><a class="nf-slide is-empty" href="${SECTIONS[sec][1]}">
        <div class="nf-slide__media">${placeholder(sec, EMPTY)}</div>
        <div class="nf-slide__title">${SECTIONS[sec][0]}</div><div class="nf-slide__date">${EMPTY}</div></a></div>`).join('');
  carousel($('[data-news-feature]'), { slidesPerView: 1, spaceBetween: 16, autoplay: { delay: 5200, pauseOnMouseEnter: true }, pagination: { el: '[data-news-feature] .swiper-pagination', clickable: true } });
  const latest = thai.slice(0, 5);
  $('[data-latest]').innerHTML = latest.length
    ? latest.map((it, i) => `<a class="news-row" href="${itemUrl(it)}">
        <span class="news-row__icon">${icon('megaphone')}</span>
        <span><span class="news-row__title">${esc(it.title)}</span><span class="news-row__date">${thDate(it.date)} · ${esc(catOf(tax, it.cat).th)}</span></span>
        ${i < CONFIG.newBadgeCount ? '<span class="badge-new">NEW!</span>' : '<span></span>'}</a>`).join('')
    : times(5, () => `<a class="news-row is-empty" href="search.html">
        <span class="news-row__icon">${icon('megaphone')}</span>
        <span><span class="news-row__title">หัวข้อเรื่อง</span><span class="news-row__date">${EMPTY}</span></span><span></span></a>`).join('');

  /* Activity calendar, video tiles, latest activities ------------------------------------------------------ */
  calendar($('[data-calendar]'), { items: thai, start: thai[0]?.date });
  $('[data-vtiles]').innerHTML = videos.length
    ? videos.slice(0, 2).map((v, i) => `<button class="vtile" type="button" data-video="${esc(v.id)}" data-title="${esc(v.title)}">
        <span class="vtile__bg" style="background-image:url('${esc(v.thumb)}')"></span><span class="vtile__tag">${i ? 'ชมวิดีโอ' : 'วิดีโอแนะนำ'}</span>
        <span><span class="vtile__play">${icon('play')}</span><span class="vtile__title">${esc(v.title)}</span></span></button>`).join('')
    : ['วิดีโอแนะนำ', 'ชมวิดีโอ'].map((tag) => `<a class="vtile vtile--empty" href="videos.html">
        <span class="vtile__bg"></span><span class="vtile__tag">${tag}</span>
        <span><span class="vtile__play">${icon('play')}</span><span class="vtile__title">${EMPTY}</span></span></a>`).join('');
  const acts = of('activities').slice(0, 5);
  $('[data-acts]').innerHTML = acts.length
    ? acts.map((it) => {
      const [y, m, d] = String(it.date || '').split('-').map(Number);
      return dateRow({ href: itemUrl(it), top: y ? String(d) : '–', bottom: y ? `${TH_MONTHS_SHORT[m - 1]} ${y + 543}` : '', title: it.title, desc: clip(it.excerpt || '', 120) });
    }).join('')
    : times(4, () => dateRow({ href: 'activities.html', top: '–', bottom: '', title: 'ชื่อกิจกรรม', desc: EMPTY }).replace('class="dbrow"', 'class="dbrow is-empty"')).join('');

  /* Latest content by tab ---------------------------------------------------------------------------------- */
  const tabs = $('[data-tabs]');
  const tabSecs = Object.keys(SECTIONS);
  tabs.innerHTML = tabSecs.map((sec, i) => `<button class="tab" type="button" role="tab" id="tab-${sec}" aria-selected="${i === 0}" aria-controls="tab-panel" data-sec="${sec}">${SECTIONS[sec][0]}</button>`).join('');
  const tabBox = $('[data-tab-swiper]');
  tabBox.id = 'tab-panel';
  tabBox.setAttribute('role', 'tabpanel');
  let tabSwiper;
  const showTab = (sec) => {
    const list = fresh(of(sec)).slice(0, 10);
    seen.clear();
    $('.swiper-wrapper', tabBox).innerHTML = (list.length ? list.map((it) => card(it, tax, { showCat: false })) : times(4, () => emptyCard(sec)))
      .map((html) => `<div class="swiper-slide" style="height:auto">${html}</div>`).join('');
    tabBox.setAttribute('aria-labelledby', `tab-${sec}`);
    $('[data-tab-all]').href = SECTIONS[sec][1];
    $('[data-tab-all]').textContent = `ดู${SECTIONS[sec][0]}ทั้งหมด`;
    tabSwiper?.destroy(true, true);
    tabSwiper = carousel(tabBox, { slidesPerView: 1.1, spaceBetween: 18, navigation: { prevEl: '[data-tab-prev]', nextEl: '[data-tab-next]' }, breakpoints: { 640: { slidesPerView: 2 }, 1000: { slidesPerView: 3 } } });
    reveal(tabBox);
  };
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sec]');
    if (!b) return;
    $$('.tab', tabs).forEach((t) => t.setAttribute('aria-selected', String(t === b)));
    showTab(b.dataset.sec);
  });
  tabs.addEventListener('keydown', (e) => {
    const all = $$('.tab', tabs);
    const i = all.indexOf(document.activeElement);
    if (i < 0 || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const n = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
    n.focus(); n.click();
  });
  showTab(tabSecs[0]);

  /* e-Book shelf ------------------------------------------------------------------------------------------- */
  const pubs = withThumb(of('publications')).slice(0, 8);
  $('[data-shelf]').innerHTML = shelf(pubs.length ? pubs.map((it) => book(it)) : times(8, () => book({ title: 'ชื่อหนังสือ', thumb: '' }, { href: 'publications.html', sub: EMPTY })), 4);

  /* Numbers (count up when they scroll into view) + about cards -------------------------------------------- */
  const stats = [
    [of('articles').length, 'บทความ'],
    [of('publications').length, 'สิ่งพิมพ์และสื่อความรู้'],
    [of('activities').length, 'กิจกรรม'],
    [videos.length, 'วิดีโอ'],
  ];
  const statsEl = $('[data-stats]');
  statsEl.innerHTML = stats.map(([n, label]) => `<div class="stat"><strong data-count="${n}">${n.toLocaleString('th-TH')}</strong><span>${esc(label)}</span></div>`).join('');
  if (stats.some(([n]) => n > 0) && !reducedMotion() && 'IntersectionObserver' in window) {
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
  const lastYear = thai.find((it) => it.cat === 'ipps-last-year');
  const aboutTexts = [clip(aboutText, 180), lastYear ? lastYear.title : ''];
  $$('[data-about-text]').forEach((el) => { const t = aboutTexts[Number(el.dataset.aboutText)]; if (t) el.textContent = t; });
  const aboutPics = [activityPics[3], activityPics[4]];
  $$('[data-about-bg]').forEach((el) => { const p = aboutPics[Number(el.dataset.aboutBg)]; if (p) el.style.backgroundImage = `url('${p.thumb}')`; });

  reveal();
} catch (err) {
  fail($('[data-hero-slides]') || $('#main-content'), err);
  reveal();
}
