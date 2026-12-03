// Shared UI pieces: dialog, toast, lightbox, video player, pager, carousels, scroll reveal.
import { $, $$, esc, icon } from './core.js';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function toast(message, type = 'ok') {
  const box = $('[data-toasts]') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toasts' }));
  const el = document.createElement('div');
  el.className = `toast${type === 'err' ? ' toast--err' : ''}`;
  el.innerHTML = `${icon(type === 'err' ? 'alert' : 'check-circle')}<span>${esc(message)}</span>`;
  box.append(el);
  setTimeout(() => el.remove(), 3200);
}

// Accessible dialog: focus trap, Esc / backdrop to close, focus returns to the opener.
export function openModal({ title = '', body = '', iconName = '', iconType = '', actions = [], size = '', onClose } = {}) {
  const opener = document.activeElement;
  const wrap = document.createElement('div');
  wrap.className = 'modal';
  const titleId = 'm-' + Math.random().toString(36).slice(2, 8);
  wrap.innerHTML = `
    <div class="modal__backdrop" data-close></div>
    <div class="modal__panel ${size ? 'modal__panel--' + size : ''}" role="dialog" aria-modal="true" ${title ? `aria-labelledby="${titleId}"` : 'aria-label="หน้าต่าง"'}>
      ${size === 'video' ? `<button class="btn-icon modal__close" type="button" data-close aria-label="ปิด">${icon('x')}</button>` : `
      <div class="modal__head"><h2 id="${titleId}">${esc(title)}</h2><button class="btn-icon modal__close" type="button" data-close aria-label="ปิด">${icon('x')}</button></div>`}
      <div class="${size === 'video' ? '' : 'modal__body'}">${iconName ? `<div class="modal__icon ${iconType ? 'modal__icon--' + iconType : ''}">${icon(iconName)}</div>` : ''}${body}</div>
      ${actions.length ? `<div class="modal__actions">${actions.map((a, i) => a.href
        ? `<a class="btn ${a.cls || 'btn--primary'}" href="${esc(a.href)}" data-act="${i}">${a.icon ? icon(a.icon) : ''}${esc(a.label)}</a>`
        : `<button class="btn ${a.cls || 'btn--primary'}" type="button" data-act="${i}">${a.icon ? icon(a.icon) : ''}${esc(a.label)}</button>`).join('')}</div>` : ''}
    </div>`;
  document.body.append(wrap);
  document.body.style.overflow = 'hidden';
  const panel = $('.modal__panel', wrap);
  const close = () => {
    if (!wrap.isConnected) return;
    wrap.remove();
    document.removeEventListener('keydown', onKey);
    if (!$('.modal')) document.body.style.overflow = '';
    if (opener && opener.focus) opener.focus();
    onClose && onClose();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'Tab') {
      const f = $$(FOCUSABLE, panel).filter((x) => x.offsetParent !== null || x.tagName === 'IFRAME');
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  };
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) close();
    const act = e.target.closest('[data-act]');
    if (act) {
      const a = actions[Number(act.dataset.act)];
      if (a && a.onClick) { const keep = a.onClick(e, close); if (keep !== true && !a.href) close(); }
      else if (a && !a.href) close();
    }
  });
  setTimeout(() => (($(`[data-act], input, button:not(.modal__close)`, panel)) || $('.modal__close', panel)).focus(), 30);
  return { el: wrap, panel, close };
}

// YouTube player in a pop-up. YouTube only plays an embedded clip when it is told which site it is on (the referrer),
// so the frame sends it explicitly. Some places cannot show the player at all (the browser inside VS Code, ad blockers,
// networks that block YouTube): the bar under the player always links to the clip on YouTube, and says so plainly
// when the player has not answered after 8 seconds.
// With our own MP4 file (data/videos.json → "file", H.264) the site plays it itself, without YouTube: that also works in
// browsers that cannot show YouTube's picture, such as the one inside VS Code.
export function openVideo(id, title = 'วิดีโอ', file = '') {
  const watch = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
  if (file) {
    const { panel } = openModal({
      size: 'video',
      body: `<div class="video-frame"><video src="${esc(file)}" controls autoplay playsinline preload="metadata" title="${esc(title)}"></video></div>
        <p class="video-bar"><span data-video-msg>${esc(title)}</span>
          <a class="video-bar__out" href="${watch}" target="_blank" rel="noopener">${icon('external')} ดูบน YouTube<span class="sr-only"> (เปิดในแท็บใหม่)</span></a></p>`,
    });
    const video = $('video', panel);
    video.addEventListener('error', () => { // file missing or a format this browser cannot play
      const msg = $('[data-video-msg]', panel);
      msg.textContent = 'เปิดไฟล์วิดีโอนี้ไม่ได้ กดดูบน YouTube ได้เลย';
      msg.closest('.video-bar').classList.add('is-stuck');
    });
    return;
  }
  let alive = false;
  const heard = (e) => { if (/(^|\.)youtube(-nocookie)?\.com$/.test(new URL(e.origin).hostname)) alive = true; };
  const { panel } = openModal({
    size: 'video',
    body: `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}"
        title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>
      <p class="video-bar"><span data-video-msg>${esc(title)}</span>
        <a class="video-bar__out" href="${watch}" target="_blank" rel="noopener">${icon('external')} ดูบน YouTube<span class="sr-only"> (เปิดในแท็บใหม่)</span></a></p>`,
    onClose: () => { removeEventListener('message', heard); clearTimeout(timer); },
  });
  addEventListener('message', heard);
  const frame = $('iframe', panel);
  // ask the player to report back (the same message YouTube's own iframe API sends)
  frame.addEventListener('load', () => frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'));
  const timer = setTimeout(() => {
    if (alive || !frame.isConnected) return;
    const msg = $('[data-video-msg]', panel);
    msg.textContent = 'วิดีโอไม่ขึ้นในหน้านี้? กดดูบน YouTube ได้เลย';
    msg.closest('.video-bar').classList.add('is-stuck');
  }, 8000);
}

// Lightbox for article images and galleries
export function openLightbox(images, start = 0) {
  if (!images.length) return;
  let i = start;
  const opener = document.activeElement;
  const el = document.createElement('div');
  el.className = 'lightbox';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'ดูภาพขนาดใหญ่');
  el.innerHTML = `
    <div class="lightbox__top"><span data-count></span><button class="btn-icon" type="button" data-x aria-label="ปิด">${icon('x')}</button></div>
    <div class="lightbox__stage">
      <button class="lightbox__nav lightbox__nav--prev" type="button" data-prev aria-label="ภาพก่อนหน้า">${icon('chevron-left')}</button>
      <img alt="">
      <button class="lightbox__nav lightbox__nav--next" type="button" data-next aria-label="ภาพถัดไป">${icon('chevron-right')}</button>
    </div>
    <div class="lightbox__cap" data-cap></div>`;
  const img = $('img', el);
  const show = () => {
    const it = images[i];
    img.src = it.src;
    img.alt = it.alt || '';
    $('[data-cap]', el).textContent = it.caption || '';
    $('[data-count]', el).textContent = `${i + 1} / ${images.length}`;
    $$('[data-prev], [data-next]', el).forEach((b) => (b.hidden = images.length < 2));
  };
  const go = (d) => { i = (i + d + images.length) % images.length; show(); };
  const close = () => { el.remove(); document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; opener && opener.focus && opener.focus(); };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'Tab') { e.preventDefault(); $('[data-x]', el).focus(); }
  };
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-x]') || e.target === el || e.target.classList.contains('lightbox__stage')) close();
    else if (e.target.closest('[data-prev]')) go(-1);
    else if (e.target.closest('[data-next]')) go(1);
  });
  let x0 = null;
  el.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  el.addEventListener('pointerup', (e) => { if (x0 != null && Math.abs(e.clientX - x0) > 50) go(e.clientX < x0 ? 1 : -1); x0 = null; });
  document.addEventListener('keydown', onKey);
  document.body.append(el);
  document.body.style.overflow = 'hidden';
  show();
  $('[data-x]', el).focus();
}

// Numbered pager like the reference site
export function renderPager(el, { page, pages, onPage }) {
  if (!el) return;
  if (pages <= 1) { el.innerHTML = ''; return; }
  const nums = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const list = [...nums].sort((a, b) => a - b);
  let html = `<button class="pager__btn" type="button" data-p="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="หน้าก่อนหน้า">${icon('chevron-left')}</button>`;
  list.forEach((n, k) => {
    if (k && n - list[k - 1] > 1) html += '<span class="pager__gap">…</span>';
    html += `<button class="pager__btn" type="button" data-p="${n}" ${n === page ? 'aria-current="page"' : ''} aria-label="หน้า ${n}">${n}</button>`;
  });
  html += `<button class="pager__btn" type="button" data-p="${page + 1}" ${page === pages ? 'disabled' : ''} aria-label="หน้าถัดไป">${icon('chevron-right')}</button>`;
  el.innerHTML = html;
  el.onclick = (e) => {
    const b = e.target.closest('[data-p]');
    if (!b || b.disabled) return;
    onPage(Number(b.dataset.p));
  };
}

// Swiper wrapper (vendor/swiper is loaded by the footer partial)
export function carousel(el, options = {}) {
  if (!el || !window.Swiper) return null;
  const opts = { ...options };
  if (reducedMotion()) { delete opts.autoplay; opts.speed = 0; if (opts.effect === 'fade') opts.fadeEffect = { crossFade: true }; }
  return new window.Swiper(el, { a11y: { prevSlideMessage: 'ก่อนหน้า', nextSlideMessage: 'ถัดไป', paginationBulletMessage: 'ไปที่สไลด์ {{index}}' }, ...opts });
}

// Fade-up when sections scroll into view
let io;
export function reveal(root = document) {
  const els = $$('[data-reveal]:not(.is-in)', root);
  if (!('IntersectionObserver' in window) || reducedMotion()) { els.forEach((e) => e.classList.add('is-in')); return; }
  io = io || new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach((e) => io.observe(e));
}
