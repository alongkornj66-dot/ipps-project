// Small helpers shared by every page.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const params = () => new URLSearchParams(location.search);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

// JSON data (cached per page load). Back-end developers: replace these URLs with API endpoints of the same shape.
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
export const data = {
  items: () => getJSON('data/items.json'),
  item: (id) => getJSON(`data/items/${encodeURIComponent(id)}.json`),
  taxonomy: () => getJSON('data/taxonomy.json'),
  videos: () => getJSON('data/videos.json'),
  links: () => getJSON('data/links.json'),
  newsletters: () => getJSON('data/newsletters.json'),
  page: (name) => getJSON(`data/pages/${name}.json`),
};

// Thai dates (Buddhist Era)
export const TH_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
export const TH_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export function thDate(iso, { short = false } = {}) {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${(short ? TH_MONTHS_SHORT : TH_MONTHS)[m - 1]} ${y + 543}`;
}
export const beYear = (iso) => (iso ? Number(iso.slice(0, 4)) + 543 : null);

// Icons from the SVG sprite (no emoji icons)
export const ICONS = 'assets/img/icons.svg';
export const icon = (name, cls = '') => `<svg class="ic ${cls}" aria-hidden="true" focusable="false"><use href="${ICONS}#i-${name}"></use></svg>`;

export const SECTION_ICON = { articles: 'file-text', publications: 'book-open', about: 'info', radio: 'radio', activities: 'users', english: 'globe' };
export const CAT_ICON = {
  article: 'file-text',
  'educational-media': 'book-open', 'recommended-media': 'book', 'ipps-last-year': 'calendar', links: 'link', radio: 'radio', activities: 'users',
  'publications-en': 'book', 'radio-en': 'radio', 'educational-media-en': 'book-open', 
};

export const itemUrl = (it) => `content.html?id=${encodeURIComponent(it.id)}`;
export const catOf = (tax, slug) => (tax && tax.cats[slug]) || { slug, th: slug, en: slug, url: '#', section: 'articles' };

export function placeholder(section, text = '', iconName = '') {
  return `<div class="ph ph--${esc(section)}"><div class="ph__inner">${icon(iconName || SECTION_ICON[section] || 'file-text')}${text ? `<span>${esc(text)}</span>` : ''}</div></div>`;
}
export function mediaHTML(it, tax, { label = true } = {}) {
  if (it.thumb) return `<img src="${esc(it.thumb)}" alt="" loading="lazy" decoding="async">`;
  const c = catOf(tax, it.cat);
  return placeholder(it.section, label ? c.th : '', CAT_ICON[it.cat]);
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
