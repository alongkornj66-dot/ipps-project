// Behaviour shared by every page: accessibility tools, navigation, member menu,
// share / copy link, floating buttons, downloads, lightbox, video pop-ups. Imported by each page script.
import { CONFIG } from './config.js';
import { $, $$, esc, icon, store, session, isHidden, newsletterHidden } from './core.js';
import { toast, openLightbox, openVideo, reveal } from './ui.js';
import { currentUser, logout, download, ready, isLocked, askToLogin } from './auth.js';
import './effects.js';

const root = document.documentElement;
if (CONFIG.mourning) root.classList.add('is-mourning');

/* ── Colour scheme & font size (utility bar) ─────────────────────────────── */
const FS = ['sm', '', 'lg', 'xl'];
function applyTheme(t) {
  if (t === 'dark' || t === 'yellow') root.setAttribute('data-theme', t); else root.removeAttribute('data-theme');
  $$('[data-theme-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeSet === (t || 'normal'))));
}
function applyFs(f) {
  if (f) root.setAttribute('data-fs', f); else root.removeAttribute('data-fs');
}
applyTheme(store.get('theme'));
$$('[data-theme-set]').forEach((b) => b.addEventListener('click', () => {
  const t = b.dataset.themeSet === 'normal' ? null : b.dataset.themeSet;
  applyTheme(t);
  store.set('theme', t);
}));
$$('[data-fs-step]').forEach((b) => b.addEventListener('click', () => {
  const step = Number(b.dataset.fsStep);
  const cur = FS.indexOf(root.getAttribute('data-fs') || '');
  const next = step === 0 ? '' : FS[Math.min(FS.length - 1, Math.max(0, cur + step))];
  applyFs(next);
  store.set('fs', next || null);
  toast(next === 'sm' ? 'ตัวอักษรขนาดเล็ก' : next === 'lg' ? 'ตัวอักษรขนาดใหญ่' : next === 'xl' ? 'ตัวอักษรขนาดใหญ่พิเศษ' : 'ตัวอักษรขนาดปกติ');
}));

const topbar = $('[data-topbar]');
$('[data-topbar-toggle]')?.addEventListener('click', (e) => {
  const open = topbar.classList.toggle('is-open');
  e.currentTarget.setAttribute('aria-expanded', String(open));
});

/* ── Share & copy link ───────────────────────────────────────────────────── */
export function shareUrl(net, url = location.href, text = document.title) {
  const u = encodeURIComponent(url);
  return net === 'facebook' ? `https://www.facebook.com/sharer/sharer.php?u=${u}`
    : net === 'line' ? `https://social-plugins.line.me/lineit/share?url=${u}`
      : `https://twitter.com/intent/tweet?url=${u}&text=${encodeURIComponent(text)}`;
}
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const t = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(t); t.select(); document.execCommand('copy'); t.remove();
  }
  toast('คัดลอกลิงก์แล้ว');
}
document.addEventListener('click', (e) => {
  const s = e.target.closest('[data-share]');
  if (s) {
    e.preventDefault();
    const url = s.dataset.url || location.href;
    window.open(shareUrl(s.dataset.share, url, s.dataset.text || document.title), 'share', 'width=620,height=560,noopener');
  }
  if (e.target.closest('[data-copy-link]')) { e.preventDefault(); copyText(e.target.closest('[data-copy-link]').dataset.url || location.href); }
  if (e.target.closest('[data-print]')) { e.preventDefault(); window.print(); }
  const dl = e.target.closest('[data-download]');
  if (dl) { e.preventDefault(); download({ url: dl.getAttribute('href'), id: dl.dataset.id || '' }); }
  // a members-only e-Book: the log-in pop-up first, the reader could not open the file anyway (REQ-DL-01)
  const fb = !dl && e.target.closest('a[href^="flipbook.html"]');
  if (fb && isLocked(new URL(fb.href, location.href).searchParams.get('file'))) {
    e.preventDefault();
    askToLogin('หนังสือเล่มนี้สำหรับสมาชิก กรุณาเข้าสู่ระบบหรือสมัครสมาชิก (ฟรี) ก่อนอ่าน');
  }
  const v = e.target.closest('[data-video]');
  if (v) { e.preventDefault(); openVideo(v.dataset.video, v.dataset.title || 'วิดีโอ', v.dataset.file); }
  // a picture opens large; also one that links to a picture file (old articles), which is then the large version
  const img = e.target.closest('.prose img, [data-lightbox]');
  const pictureLink = (el) => { const href = el?.closest('a:not([data-lightbox])')?.getAttribute('href') || ''; return /\.(jpe?g|png|gif|webp)$/i.test(href) ? href : ''; };
  if (img && (!e.target.closest('a:not([data-lightbox])') || pictureLink(img))) {
    e.preventDefault();
    const group = img.closest('.prose') ? $$('img', img.closest('.prose')) : $$(`[data-lightbox="${img.dataset.lightbox}"]`);
    const list = group.map((g) => ({ src: g.dataset.full || pictureLink(g) || g.currentSrc || g.src || g.getAttribute('href'), alt: g.alt || '', caption: g.dataset.caption || g.closest('figure, div, td')?.querySelector('.caption')?.textContent || '' }));
    openLightbox(list, Math.max(0, group.indexOf(img)));
  }
});

/* ── Language menu ───────────────────────────────────────────────────────── */
const langBtn = $('[data-lang-toggle]');
const langMenu = $('#lang-menu');
if (langBtn && langMenu) {
  const isEn = document.documentElement.lang === 'en' || document.body.dataset.nav === 'english';
  (isEn ? $('[data-lang-en]') : $('[data-lang-th]'))?.setAttribute('aria-current', 'true');
  langBtn.addEventListener('click', () => {
    const open = langMenu.hidden;
    langMenu.hidden = !open;
    langBtn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-lang]')) { langMenu.hidden = true; langBtn.setAttribute('aria-expanded', 'false'); } });
}

/* ── Categories switched off in config.js (hiddenCats): take their links off the page ── */
if (CONFIG.hiddenCats?.length) {
  $$('a[href]').forEach((a) => {
    const [page, query] = a.getAttribute('href').split('?');
    const slug = new URLSearchParams(query || '').get('cat');
    const off = slug ? isHidden(slug) : newsletterHidden && /^(newsletter|newsletter-archive|issue)\.html$/.test(page);
    if (off) (a.parentElement.matches('li:not(.nav-item), .swiper-slide') ? a.parentElement : a).remove();
  });
  $$('.nav-item.has-drop').forEach((li) => { if (!$('.nav-drop a', li)) li.remove(); });
}

/* ── Main navigation: dropdowns (click, hover, keyboard) ─────────────────── */
const items =$$('.nav-item.has-drop');
const closeAll = (except) => items.forEach((li) => { if (li !== except) { li.classList.remove('is-open'); $('.nav-link', li).setAttribute('aria-expanded', 'false'); } });
const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
items.forEach((li) => {
  const btn = $('.nav-link', li);
  let t;
  const open = (v) => { closeAll(li); li.classList.toggle('is-open', v); btn.setAttribute('aria-expanded', String(v)); };
  btn.addEventListener('click', () => open(!li.classList.contains('is-open')));
  li.addEventListener('mouseenter', () => { if (fine.matches) { clearTimeout(t); t = setTimeout(() => open(true), 60); } });
  li.addEventListener('mouseleave', () => { if (fine.matches) { clearTimeout(t); t = setTimeout(() => open(false), 220); } });
  li.addEventListener('focusout', (e) => { if (!li.contains(e.relatedTarget)) open(false); });
  li.addEventListener('keydown', (e) => {
    const links = $$('.nav-drop a', li);
    if (e.key === 'Escape') { open(false); btn.focus(); }
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!li.classList.contains('is-open')) open(true); const i = links.indexOf(document.activeElement); links[Math.min(links.length - 1, i + 1)]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); const i = links.indexOf(document.activeElement); (i <= 0 ? btn : links[i - 1]).focus(); }
  });
});
document.addEventListener('click', (e) => { if (!e.target.closest('.nav-item')) closeAll(); });

// Mark the current page in the menu
const here = location.pathname.split('/').pop() || 'index.html';
const cat = new URLSearchParams(location.search).get('cat');
$$('.nav-drop a, .nav-list > .nav-item > a.nav-link').forEach((a) => {
  const [p, q] = a.getAttribute('href').split('?');
  const aCat = q ? new URLSearchParams(q).get('cat') : null;
  if (p === here && (aCat === cat || (!aCat && !cat))) a.setAttribute('aria-current', 'page');
});
const navKey = document.body.dataset.nav;
if (navKey) $(`.nav-item[data-nav-key="${navKey}"] > .nav-link`)?.classList.add('is-current');

/* ── Mobile drawer, built from the desktop menu ──────────────────────────── */
const drawer = $('[data-drawer]');
if (drawer) {
  const nav = $('[data-drawer-nav]', drawer);
  let html = `<li><a class="drawer__link" href="index.html">หน้าแรก ${icon('home')}</a></li>`;
  $$('.nav-list > .nav-item').forEach((li, k) => {
    const label = $('.nav-link', li).textContent.trim();
    if (li.classList.contains('has-drop')) {
      const links = $$('.nav-drop a', li).map((a) => `<li><a href="${esc(a.getAttribute('href'))}">${esc(a.textContent.trim())}</a></li>`).join('');
      html += `<li><button class="drawer__link" type="button" aria-expanded="false" aria-controls="dsub-${k}">${esc(label)} ${icon('chevron-down')}</button><ul class="drawer__sub" id="dsub-${k}" hidden>${links}</ul></li>`;
    } else html += `<li><a class="drawer__link" href="${esc($('.nav-link', li).getAttribute('href'))}">${esc(label)}</a></li>`;
  });
  html += `<li><button class="drawer__link" type="button" aria-expanded="false" aria-controls="dsub-x">หน้าเสริม ${icon('chevron-down')}</button><ul class="drawer__sub" id="dsub-x" hidden>
    <li><a href="videos.html">วิดีโอ</a></li><li><a href="radio.html">รายการวิทยุ</a></li><li><a href="activities.html">กิจกรรม</a></li><li><a href="english.html" lang="en">English</a></li><li><a href="search.html">ค้นหา</a></li></ul></li>`;
  nav.innerHTML = html;
  nav.insertAdjacentHTML('beforebegin', `<form class="drawer__search" action="search.html" role="search"><label class="sr-only" for="dr-q">ค้นหาในเว็บไซต์</label><input id="dr-q" name="q" type="search" placeholder="ค้นหาบทความ สิ่งพิมพ์..."><button type="submit" aria-label="ค้นหา">${icon('search')}</button></form>`);
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('button.drawer__link');
    if (!b) return;
    const sub = document.getElementById(b.getAttribute('aria-controls'));
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open));
    sub.hidden = !open;
  });
  const openBtn = $('[data-drawer-open]');
  const panel = $('.drawer__panel', drawer);
  const setOpen = (v) => {
    drawer.classList.toggle('is-open', v);
    openBtn?.setAttribute('aria-expanded', String(v));
    document.body.style.overflow = v ? 'hidden' : '';
    if (v) setTimeout(() => panel.focus(), 50); else openBtn?.focus();
  };
  openBtn?.addEventListener('click', () => setOpen(true));
  $$('[data-drawer-close]', drawer).forEach((b) => b.addEventListener('click', () => setOpen(false)));
  drawer.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
}

/* ── Sticky header & back to top ─────────────────────────────────────────── */
const header = $('[data-header]');
const toTop = $('[data-to-top]');
const onScroll = () => {
  const y = window.scrollY;
  // stuck = the menu bar has reached the top (the banner above has scrolled away) → show the small logo
  header?.classList.toggle('is-stuck', y > 10 && header.getBoundingClientRect().top <= 0);
  toTop?.classList.toggle('is-visible', y > 600);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();
toTop?.addEventListener('click', () => { window.scrollTo({ top: 0 }); $('#main-content')?.focus({ preventScroll: true }); });

/* ── Member menu (who is logged in comes from the server, see auth.js) ───── */
function renderMember() {
  const box = $('[data-member]');
  const foot = $('[data-drawer-foot]');
  const u = currentUser();
  if (!box) return;
  if (!u) {
    box.innerHTML = `<a class="hdr-btn" href="login.html?redirect=${encodeURIComponent(location.pathname + location.search)}">${icon('user')} <span>เข้าสู่ระบบ</span></a>`;
    if (foot) foot.innerHTML = `<a class="btn btn--gold" href="login.html">${icon('log-in')} เข้าสู่ระบบ</a><a class="btn btn--light" href="register.html">${icon('user-plus')} สมัครสมาชิก</a>`;
    return;
  }
  box.innerHTML = `<button class="hdr-btn" type="button" aria-expanded="false" aria-haspopup="true" data-member-toggle>${icon('user')} <span>${esc(u.firstName)}</span></button>
    <div class="member__menu" hidden data-member-menu>
      <div class="member__who">${esc(u.firstName)} ${esc(u.lastName)}<small>${esc(u.email)}</small></div>
      <a href="profile.html">${icon('user')} โปรไฟล์สมาชิก</a>
      <a href="profile.html#downloads">${icon('history')} ประวัติการดาวน์โหลด</a>
      <button type="button" data-logout>${icon('log-out')} ออกจากระบบ</button>
    </div>`;
  if (foot) foot.innerHTML = `<a class="btn btn--light" href="profile.html">${icon('user')} โปรไฟล์ของ ${esc(u.firstName)}</a><button class="btn btn--ghost" type="button" data-logout style="color:#fff">${icon('log-out')} ออกจากระบบ</button>`;
  const t = $('[data-member-toggle]', box);
  const m = $('[data-member-menu]', box);
  t.addEventListener('click', () => { m.hidden = !m.hidden; t.setAttribute('aria-expanded', String(!m.hidden)); });
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-member]')) { m.hidden = true; t.setAttribute('aria-expanded', 'false'); } });
}
document.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-logout]')) return;
  await logout();
  toast('ออกจากระบบแล้ว');
  renderMember();
  if (document.body.dataset.page === 'profile') location.href = 'index.html';
});
ready.then(renderMember);
export { renderMember };

/* ── Footer: contact details, map, social, counter ───────────────────────── */
const c = CONFIG.contact;
const fc = $('[data-footer-contact]');
if (fc) fc.innerHTML = `
  <li>${icon('map-pin')}<span>${esc(c.addressTh)}</span></li>
  <li>${icon('phone')}<span>โทรศัพท์ <a href="tel:${esc(c.phoneHref)}">${esc(c.phone)}</a></span></li>
  <li>${icon('mail')}<span>${c.emails.map((m) => `<a href="mailto:${esc(m)}">${esc(m)}</a>`).join('<br>')}</span></li>`;
const soc = $('[data-footer-social]');
if (soc) {
  const s = CONFIG.social;
  const own = [s.facebook && `<a href="${esc(s.facebook)}" target="_blank" rel="noopener" aria-label="Facebook">${icon('facebook')}</a>`, s.line && `<a class="is-line" href="${esc(s.line)}" target="_blank" rel="noopener" aria-label="LINE">${icon('line')}</a>`, s.youtube && `<a href="${esc(s.youtube)}" target="_blank" rel="noopener" aria-label="YouTube">${icon('play')}</a>`].filter(Boolean);
  soc.innerHTML = own.length ? own.join('') : `<a href="#" data-share="facebook" data-url="${esc(location.origin + location.pathname.replace(/[^/]*$/, ''))}" aria-label="แชร์เว็บไซต์ไปยัง Facebook">${icon('facebook')}</a><a class="is-line" href="#" data-share="line" data-url="${esc(location.origin + location.pathname.replace(/[^/]*$/, ''))}" aria-label="แชร์เว็บไซต์ไปยัง LINE">${icon('line')}</a>`;
}
const counter = $('[data-counter]');
if (counter && CONFIG.visitorCounter.value > 0) {
  counter.hidden = false;
  counter.innerHTML = `จำนวนผู้เข้าชมเว็บไซต์ <strong>${CONFIG.visitorCounter.value.toLocaleString('th-TH')}</strong><br>(ตั้งแต่ปี พ.ศ. ${CONFIG.visitorCounter.sinceBE})`;
}
$$('[data-year]').forEach((e) => (e.textContent = new Date().getFullYear() + 543));

/* ── Footer map (Google Maps; the browser loads it only when it scrolls near) ── */
const mapBox = $('[data-map]');
if (mapBox) mapBox.innerHTML = `<iframe src="https://www.google.com/maps?q=${encodeURIComponent(c.mapQuery)}&output=embed" title="แผนที่สถาบันนโยบายศึกษา" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;

/* ── Satisfaction survey button: show its label once per visit ───────────── */
const fab = $('[data-fab]');
if (fab && !session.get('fab-tip')) {
  session.set('fab-tip', 1);
  setTimeout(() => { fab.classList.add('show-tip'); setTimeout(() => fab.classList.remove('show-tip'), 4000); }, 1200);
}

/* ── Scroll reveal & main landmark ───────────────────────────────────────── */
const main = $('#main-content');
if (main && !main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
reveal();
