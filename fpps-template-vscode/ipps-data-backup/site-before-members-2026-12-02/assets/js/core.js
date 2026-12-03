// Small helpers shared by every page.
import { CONFIG } from './config.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const params = () => new URLSearchParams(location.search);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

// Data (cached per page load). The site's server answers /api/v1/… from its database (server/api.mjs) with the same
// shapes as the JSON files in data/. Without that server (plain file hosting) the pages read the JSON files instead.
const cache = new Map();
export function getJSON(url) {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url} → ${r.status}`);
      return r.json();
    }));
  }
  return cache.get(url);
}
let apiMissing = false;
function fromApi(path, file) {
  const key = 'api:' + path;
  if (!cache.has(key)) {
    cache.set(key, (apiMissing ? Promise.reject(new Error('no api')) : fetch(`api/v1/${path}`)).then(async (r) => {
      if (!(r.headers.get('content-type') || '').includes('application/json')) { apiMissing = true; throw new Error('no api'); }
      const body = await r.json();
      if (!r.ok) throw new Error(body.error?.message || `${path} → ${r.status}`); // e.g. an item that was removed: no fallback
      return body.data;
    }).catch((e) => {
      if (!apiMissing || !file) throw e;
      return getJSON(file);
    }));
  }
  return cache.get(key);
}
// Categories switched off in config.js (hiddenCats) are left out here, so no page shows them.
const hidden = new Set(CONFIG.hiddenCats || []);
export const isHidden = (cat) => hidden.has(cat);
export const newsletterHidden = isHidden('from-ipps') && isHidden('democracy');
// small picture of the article's own page on the old site (exists for items with own: 1)
export const ownPage = (it) => `uploads/pages/own/${it.id}.jpg`;
function visibleTaxonomy(tax) {
  const cats = Object.fromEntries(Object.entries(tax.cats).filter(([slug]) => !isHidden(slug)));
  const used = new Set(Object.values(cats).map((c) => c.section));
  return { cats, sections: Object.fromEntries(Object.entries(tax.sections).filter(([k]) => used.has(k))) };
}
export const data = {
  // with the newsletter hidden, pictures of newsletter pages (pageOf) are replaced by the article's own page
  items: () => fromApi('items', 'data/items.json').then((list) => (!hidden.size ? list : list.filter((it) => !isHidden(it.cat))
    .map((it) => (newsletterHidden && it.pageOf ? { ...it, page: it.own ? ownPage(it) : '', ar: it.thumb ? it.ar : it.arOwn, pageOf: '', pageNo: 0 } : it)))),
  // ?preview=1 lets a logged-in administrator see a draft (the server checks the administrator session)
  item: (id) => fromApi(`items/${encodeURIComponent(id)}${params().get('preview') === '1' ? '?preview=1' : ''}`, `data/items/${encodeURIComponent(id)}.json`),
  issues: () => fromApi('issues', 'data/issues.json').then((list) => (newsletterHidden ? [] : list)),
  taxonomy: () => fromApi('taxonomy', 'data/taxonomy.json').then((tax) => (hidden.size ? visibleTaxonomy(tax) : tax)),
  videos: () => fromApi('videos', 'data/videos.json'),
  links: () => fromApi('links', 'data/links.json'),
  page: (name) => fromApi(`pages/${encodeURIComponent(name)}`, `data/pages/${name}.json`),
};

// The old site posted many articles in two categories. They stay in both; entries with the same content share a
// group key (g) and have a rank (r). A list that mixes categories uses uniq() to show each article once (best rank).
export function uniq(list) {
  const best = new Map();
  for (const it of list) if (it.g && !(best.get(it.g)?.r <= it.r)) best.set(it.g, it);
  return list.filter((it) => !it.g || best.get(it.g) === it);
}

// Thai dates (Buddhist Era)
export const TH_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
export const TH_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export function thDate(iso, { short = false } = {}) {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${(short ? TH_MONTHS_SHORT : TH_MONTHS)[m - 1]} ${y + 543}`;
}
export const beYear = (iso) => (iso ? Number(iso.slice(0, 4)) + 543 : null);
// year used for filters: the date on the site, or the year of printing (B.E.) for a book that has no date
export const yearOf = (it) => beYear(it.date) || it.year || null;

// Icons from the SVG sprite (no emoji icons)
export const ICONS = 'assets/img/icons.svg';
export const icon = (name, cls = '') => `<svg class="ic ${cls}" aria-hidden="true" focusable="false"><use href="${ICONS}#i-${name}"></use></svg>`;

export const SECTION_ICON = { newsletter: 'newspaper', articles: 'file-text', publications: 'book-open', about: 'info', radio: 'radio', activities: 'users', english: 'globe' };
export const CAT_ICON = {
  'from-ipps': 'newspaper', democracy: 'eye',
  'social-reform': 'users', 'political-reform': 'landmark', qa: 'message', article: 'file-text',
  books: 'book-open', 'educational-media': 'grid', 'recommended-media': 'star',
  'ipps-last-year': 'calendar', radio: 'radio', activities: 'users',
  'publications-en': 'book-open', 'educational-media-en': 'grid', 'democracy-en': 'eye', 'radio-en': 'radio',
};

export const itemUrl = (it) => `content.html?id=${encodeURIComponent(it.id)}`;
export const catOf = (tax, slug) => (tax && tax.cats[slug]) || { slug, th: slug, en: slug, url: '#', section: 'articles' };

// Coloured box shown where an item has no picture (each category has its own colour, see main.css section 17)
export function placeholder(section, text = '', iconName = '', cat = '') {
  return `<div class="ph ph--${esc(section)}${cat ? ` ph--cat-${esc(cat)}` : ''}"><div class="ph__inner">${icon(iconName || SECTION_ICON[section] || 'file-text')}${text ? `<span>${esc(text)}</span>` : ''}</div></div>`;
}
// Shape (width ÷ height) of an item's picture, stored in the data as ar; 0 = not known yet. 4:3 for the box without a picture.
export const shapeOf = (it) => (it.thumb || it.page ? it.ar || 0 : 4 / 3);
// The shape as a CSS variable, for the parts of a page that size themselves by it
export const shapeStyle = (it) => (shapeOf(it) ? `--ar:${+shapeOf(it).toFixed(3)}` : '');
// The one picture frame of the whole site: the frame has exactly the shape of the picture, so the picture is shown whole
// (never cropped or stretched) and nothing is left empty around it. Styles: main.css section 19; card rows: fit.js.
// The picture is the item's own (thumb) or the real page it was published on (page). width/height only give the browser
// the shape before the file has loaded; after that the shape of the file itself counts.
export function pictureBox({ thumb = '', page = '', ar = 0 }, { lazy = true } = {}) {
  return `<div class="pic"><img src="${esc(thumb || page)}" alt=""${ar ? ` width="${Math.round(ar * 1000)}" height="1000"` : ''}${lazy ? ' loading="lazy"' : ''} decoding="async"></div>`;
}
// Picture of an item, or the coloured box with the category icon when it has none
export function mediaHTML(it, tax, { label = true } = {}) {
  if (it.thumb || it.page) return pictureBox(it);
  const c = catOf(tax, it.cat);
  return placeholder(it.section, label ? c.th : '', CAT_ICON[it.cat], it.cat);
}

export function highlight(text, q) {
  const safe = esc(text);
  const words = String(q || '').trim().split(/\s+/).filter((w) => w.length > 0).map((w) => esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!words.length) return safe;
  return safe.replace(new RegExp(`(${words.join('|')})`, 'gi'), '<mark class="hl">$1</mark>');
}

// localStorage that never throws (private windows, blocked storage)
export const store = {
  get(key, fallback = null) { try { const v = localStorage.getItem('ipps:' + key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('ipps:' + key, JSON.stringify(value)); } catch { /* ignore */ } },
  del(key) { try { localStorage.removeItem('ipps:' + key); } catch { /* ignore */ } },
};
export const session = {
  get(key, fallback = null) { try { const v = sessionStorage.getItem('ipps:' + key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(key, value) { try { sessionStorage.setItem('ipps:' + key, JSON.stringify(value)); } catch { /* ignore */ } },
  del(key) { try { sessionStorage.removeItem('ipps:' + key); } catch { /* ignore */ } },
};

export function setMeta({ title, description }) {
  if (title) {
    document.title = `${title} | สถาบันนโยบายศึกษา`;
    setOg('og:title', title);
  }
  if (description) {
    let m = document.querySelector('meta[name="description"]');
    if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.append(m); }
    m.content = description;
    setOg('og:description', description);
  }
  setOg('og:url', location.href);
}
function setOg(prop, content) {
  let m = document.querySelector(`meta[property="${prop}"]`);
  if (!m) { m = document.createElement('meta'); m.setAttribute('property', prop); document.head.append(m); }
  m.content = content;
}

export function fail(el, err) {
  console.error(err);
  if (el) el.innerHTML = `<div class="empty">${icon('alert')}<p>โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง</p></div>`;
}
