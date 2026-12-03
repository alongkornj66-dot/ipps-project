// Reading layout for every text page: articles (content.html), about.html and "About IPPS" in english.html.
// The texts in data/ stay exactly as the old site wrote them. While the page is built, this file repairs their broken
// tags and marks each part (contents, sub-headings, poll results, book details, pictures, …) for main.css section 20.
// It never changes or drops words. A picture that stood beside a text comes before that text. Labels added here carry data-added.
import { icon } from './core.js';

const BLOCKS = 'address,article,aside,blockquote,center,div,dl,figure,h1,h2,h3,h4,h5,h6,hr,li,ol,p,pre,section,table,ul';
const CAPTION_MAX = 160; // longer text beside a picture is not a caption

const text = (n) => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '');
const squash = (s) => s.replace(/\s+/g, '');
const isSpace = (n) => n.nodeType === 8 || (n.nodeType === 3 && !n.data.trim());
const isBlock = (n) => n.nodeType === 1 && (n.matches(BLOCKS) || !!n.querySelector(BLOCKS));
const isP = (n) => n?.nodeName === 'P';
const hasContent = (n) => !!text(n) || (n.nodeType === 1 && (n.matches('img,audio,video,iframe') || !!n.querySelector('img,audio,video,iframe')));
const isIcon = (img) => { const w = Number(img.getAttribute('width')); return w > 0 && w <= 60; };
const pictures = (n) => [...n.querySelectorAll('img')].filter((i) => !isIcon(i));
const isDashes = (n) => /^[-–—_=*•.~]{3,}$/.test(squash(n.textContent)) && !n.querySelector?.('img');
const isBold = (p) => {
  if (!isP(p) || p.querySelector('img,audio')) return false;
  const all = squash(p.textContent);
  return !!all && squash([...p.querySelectorAll('b,strong')].filter((b) => !b.parentElement.closest('b,strong')).map((b) => b.textContent).join('')) === all;
};
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };

/* ── Broken tags ─────────────────────────────────────────────────────────── */
// "<p><li>…</p>" is a list that was never opened or closed: the browser would put the rest of the article inside its
// last bullet. "<h2><li>" is a heading with a bullet in front.
function repair(html) {
  return html
    .replace(/(?:<p>\s*<li\b[^>]*>(?:(?!<\/?(?:p|div|table|ul|ol|h2)\b)[\s\S])*<\/p>\s*)+/gi,
      (run) => `<ul>${run.replace(/<p>\s*(?=<li\b)/gi, '').replace(/(?:<\/li>)?\s*<\/p>/gi, '</li>')}</ul>`)
    .replace(/<h2>\s*<li>/gi, '<h2>');
}

// An unclosed list: what follows an item (a paragraph, heading or picture) is not part of the list
function cutList(list, isSwallowed) {
  for (const li of [...list.children]) {
    const first = [...li.children].find((c) => c.matches('p,div,table,h2,hr') && hasContent(c));
    if (!first || !isSwallowed(li, first)) continue;
    const rest = [];
    for (let n = first; n; n = n.nextSibling) rest.push(n);
    const later = list.cloneNode(false);
    while (li.nextSibling) later.append(li.nextSibling);
    list.after(...rest);
    if (later.children.length) { rest.at(-1).after(later); cutList(later, isSwallowed); }
    return;
  }
}

// The same problem where only the finished page structure shows it
function repairLists(body) {
  body.querySelectorAll('li').forEach((li) => {
    if (!li.parentElement || li.parentElement.matches('ul,ol')) return;
    const list = el('ul');
    li.before(list);
    let n = li;
    while (n && (n.nodeName === 'LI' || isSpace(n))) { const next = n.nextSibling; list.append(n); n = next; }
    cutList(list, () => true);
  });
  body.querySelectorAll('ul, ol').forEach((list) => cutList(list, (item, block) => block.matches('h2') || !!block.querySelector('h2') || (!item.nextElementSibling && text(item).length > 600)));
  body.querySelectorAll('ul > br, ol > br').forEach((br) => br.remove());
  body.querySelectorAll('li').forEach((li) => {
    li.querySelectorAll(':scope > p').forEach((p) => { if (!hasContent(p)) p.remove(); });
    while (li.lastChild && (isSpace(li.lastChild) || li.lastChild.nodeName === 'BR')) li.lastChild.remove();
  });
}

/* ── Blocks: one clean row of paragraphs, headings, lists, pictures and tables ── */
// loose text becomes paragraphs; two line breaks in a row start a new one
function paragraphs(nodes, model) {
  const parts = [[]];
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].nodeName === 'BR') {
      let j = i; let breaks = 0;
      while (j < nodes.length && (nodes[j].nodeName === 'BR' || isSpace(nodes[j]))) { if (nodes[j].nodeName === 'BR') breaks++; j++; }
      if (breaks >= 2) { parts.push([]); i = j - 1; continue; }
    }
    parts.at(-1).push(nodes[i]);
  }
  return parts.map((part) => {
    const skip = (n) => isSpace(n) || n.nodeName === 'BR';
    while (part.length && skip(part[0])) part.shift();
    while (part.length && skip(part.at(-1))) part.pop();
    if (!part.some(hasContent)) return null;
    const p = model ? model.cloneNode(false) : el('p');
    p.append(...part);
    return p;
  }).filter(Boolean);
}

function flow(root) {
  const out = [];
  let run = [];
  const flush = () => { out.push(...paragraphs(run)); run = []; };
  for (const n of [...root.childNodes]) {
    if (!isBlock(n)) { if (n.nodeType !== 8) run.push(n); continue; }
    flush();
    if (!n.matches(BLOCKS)) out.push(...unwrap(n));
    else if (n.matches('p') && !n.querySelector(BLOCKS)) {
      if (pictures(n).length && !n.querySelector('.img-left, .img-right') && onlyCaptions(n, 0)) out.push(...toFigures(n));
      else out.push(...paragraphs([...n.childNodes], n));
    } else if (n.matches('div:not([class])')) out.push(...flow(n));
    else if (n.matches('div.ta-c')) out.push(...centred(n));
    else if (n.matches('div.ta-r')) { const inner = flow(n); if (inner.length) { n.replaceChildren(...inner); out.push(n); } }
    else if (n.matches('table')) out.push(...table(n));
    else if (n.matches('pre')) { poem(n); out.push(n); }
    else if (n.matches('ul') && n.children.length && [...n.children].every((li) => li.matches('.headnews'))) out.push(...[...n.children].map((li) => el('h3', 'subhead', ...li.childNodes)));
    else if (n.matches('hr') || hasContent(n)) out.push(n);
  }
  flush();
  return out;
}

// a poem keeps its lines; a line break followed by a new line would show as an empty line
function poem(pre) {
  pre.querySelectorAll('p').forEach((p) => { if (!hasContent(p)) p.remove(); });
  [...pre.childNodes].forEach((n) => {
    if (n.nodeType !== 3) return;
    if (['BR', 'P'].includes(n.previousSibling?.nodeName)) n.data = n.data.replace(/^[\r\n]+/, '');
    if (['BR', 'P'].includes(n.nextSibling?.nodeName)) n.data = n.data.replace(/[\r\n]+$/, '');
    if (!n.data) n.remove();
  });
  while (pre.firstChild && (pre.firstChild.nodeName === 'BR' || (pre.firstChild.nodeType === 3 && !pre.firstChild.data.trim()))) pre.firstChild.remove();
  while (pre.lastChild && (pre.lastChild.nodeName === 'BR' || isSpace(pre.lastChild))) pre.lastChild.remove();
}

// a tag for a few words (bold, italic, caption, link) that was not closed and runs over several paragraphs
function unwrap(n) {
  if (n.matches('a')) { const box = el('div'); box.append(n); return pictures(box).length ? toFigures(box) : paragraphs([n]); }
  const inner = flow(n);
  if (n.matches('.caption') && text(n).length <= 300) inner.forEach((p) => { if (isP(p)) p.classList.add('caption'); });
  if (n.matches('b,strong,i,em,u')) inner.forEach((p) => { if (isP(p)) { const copy = n.cloneNode(false); copy.append(...p.childNodes); p.append(copy); } });
  return inner;
}

function centred(div) {
  if (onlyCaptions(div)) return toFigures(div);
  const inner = flow(div);
  if (!inner.length) return [];
  if (inner.every((n) => n.matches('h2'))) { inner.forEach((h) => h.classList.add('ta-c')); return inner; }
  inner.forEach((n) => { if (isP(n) && text(n).length > 180) n.classList.add('ta-l'); }); // long text reads badly when centred
  div.replaceChildren(...inner);
  return [div];
}

/* ── Pictures ────────────────────────────────────────────────────────────── */
function onlyCaptions(box, max = CAPTION_MAX) {
  if (!pictures(box).length || box.querySelector('table,ul,ol,h2,audio,iframe')) return false;
  const copy = box.cloneNode(true);
  copy.querySelectorAll('.caption').forEach((c) => c.remove());
  return text(copy).length <= max;
}

// a box with pictures and captions → one <figure> per picture, each caption under its own picture
function toFigures(box) {
  const figs = [];
  const early = []; // text above the first picture
  let cap = null;
  let newLine = false;
  const addText = (n) => {
    const own = n.nodeType === 1 && (n.matches('.caption') || isBlock(n));
    const parts = own ? [...((n.children.length === 1 && text(n.firstElementChild) === text(n) && n.firstElementChild.matches('.caption')) ? n.firstElementChild : n).childNodes] : [n];
    if (!figs.length) { if (own && early.length) early.push(el('br')); early.push(...parts); return; }
    if (!cap) { cap = el('figcaption', 'caption'); figs.at(-1).append(cap); } else if (own || newLine) cap.append(el('br'));
    newLine = own;
    cap.append(...parts);
  };
  const walk = (node) => {
    for (const n of [...node.childNodes]) {
      if (isSpace(n)) { if (n.nodeType === 3 && cap && !newLine) cap.append(n); continue; }
      if (n.nodeName === 'BR') { if (cap) newLine = true; continue; }
      if (n.nodeName === 'IMG' || (n.nodeName === 'A' && pictures(n).length)) {
        (n.nodeName === 'IMG' ? n : pictures(n)[0]).classList.remove('img-left', 'img-right');
        figs.push(el('figure', 'fig', n)); cap = null; newLine = false;
      } else if (n.nodeType === 1 && n.querySelector('img')) walk(n);
      else addText(n);
    }
  };
  walk(box);
  figs.forEach((f) => ['firstChild', 'lastChild'].forEach((edge) => { // no empty lines around a caption, also inside its first or last part
    for (let c = f.querySelector('figcaption'); c?.nodeType === 1; c = c[edge]) {
      while (c[edge] && (c[edge].nodeName === 'BR' || isSpace(c[edge]))) c[edge].remove();
    }
  }));
  figs.forEach((f) => { const c = f.querySelector('figcaption'); if (c && !hasContent(c)) c.remove(); });
  if (early.length) figs[0].prepend(el('p', 'caption', ...early));
  return figs;
}

/* ── Tables: most of them only placed a picture beside a text ────────────── */
function table(t) {
  const rows = [...t.rows].map((r) => [...r.cells].filter(hasContent)).filter((r) => r.length);
  if (!rows.length) return [];
  if (pictures(t).length) {
    const split = rows.map((row) => { const pics = row.filter((c) => onlyCaptions(c)); return { row, pics, texts: row.filter((c) => !pics.includes(c)) }; });
    split.forEach((r) => {
      const [first, pic, last] = r.row;
      if (r.row.length !== 3 || r.pics.length !== 1 || r.pics[0] !== pic || text(last).length > 260 || text(first).length <= CAPTION_MAX / 2) return;
      pic.append(el('span', 'caption', ...last.childNodes));
      r.texts = [first];
    });
    if (split.some((r) => r.texts.length > 1)) { t.className = 'tbl tbl--layout'; return [t]; }
    return split.flatMap(({ row, pics, texts }) => {
      const figs = pics.flatMap(toFigures);
      if (!texts.length) return figs;
      if (!figs.length) return flow(texts[0]);
      const left = row.indexOf(pics[0]) < row.indexOf(texts[0]);
      const short = text(texts[0]).length < 260;
      const side = el('div', `fig-side fig-side--${left ? 'left' : 'right'}`, ...figs);
      const body = flow(texts[0]);
      return short ? [el('div', 'beside', side, ...body)] : [side, ...body];
    });
  }
  if (rows.length === 1 && rows[0].length === 1) { // a frame around a text
    const inner = flow(rows[0][0]);
    return text(t).length > 1500 || inner.some((n) => n.matches('pre')) ? inner : [el('div', 'box', ...inner)];
  }
  const cells = [...t.rows].map((r) => [...r.cells]);
  const cols = Math.max(...cells.map((r) => r.length));
  const isTime = (c) => /^\d{1,2}[.:]\d{2}\D/.test(text(c));
  const numeric = (c) => /\d/.test(text(c)) && !/[A-Za-zก-๛]{2,}/.test(text(c));
  let kind = 'plain';
  if (rows.length > 1 && cells.filter((r) => isTime(r[0])).length >= cells.length / 2) kind = 'times';
  else if (cols >= 3 && cells.length >= 4 && !/\d/.test(text(t.rows[0])) && cells.slice(1).filter((r) => numeric(r.at(-1))).length >= (cells.length - 1) * 0.6) kind = 'data';
  t.className = `tbl tbl--${kind}`;
  if (kind === 'data') {
    const head = t.rows[0];
    [...head.cells].forEach((c) => { if (text(c)) { const th = el('th', '', ...c.childNodes); th.scope = 'col'; c.replaceWith(th); } });
    for (let k = 0; k < cols; k++) {
      const col = cells.slice(1).map((r) => r[k]).filter((c) => c && text(c));
      if (col.length && col.filter(numeric).length >= col.length * 0.6) [...t.rows].forEach((r) => r.cells[k]?.classList.add('is-num'));
    }
    t.createTHead().append(head);
  }
  const wrap = el('div', 'tbl-scroll', t);
  if (kind === 'data') { wrap.tabIndex = 0; wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', 'ตาราง'); }
  return [wrap];
}

/* ── Poll results: bars on one 0–100% scale ──────────────────────────────── */
// Only complete sets of answers get bars. Some polls give their top answer inside the paragraph before the list;
// bars for the rest would leave out the winner, so those stay as text.
const NUM = '(\\d{1,3}(?:\\.\\d+)?)';
const RANK = /^(อันดับ\s*(?:ที่\s*)?(\d{1,2}))\s+(.+)$/;
const VALUE_FIRST = new RegExp(`^(ร้อยละ\\s*${NUM})\\s+(.+)$`);
const VALUE_LAST = new RegExp(`^(.*\\S(?=\\s)|.*[^\\d.,\\s])\\s*(${NUM}\\s*%)$`); // an answer can end in a number: "โควิด-19 65.97%"
const VALUE_REASON = new RegExp(`^(.{1,60}?)\\s+(${NUM}\\s*%)\\s+(เพราะ.+)$`);
const SHARE = new RegExp(`^(ร้อยละ\\s*${NUM}|${NUM}\\s*%)\\s+(.+)$`);
const SHARES = /%|ร้อยละ|per\s?cent(?!ile)/gi;
const countShares = (s) => (s.match(SHARES) || []).length;
const plainText = (n) => (isP(n) && !n.className && [...n.querySelectorAll('*')].every((e) => e.nodeName === 'BR') ? text(n) : '');

function rankRow(n) {
  const m = RANK.exec(plainText(n));
  if (!m) return null;
  const row = { rank: m[1], no: Number(m[2]), label: m[3] };
  let v = VALUE_FIRST.exec(m[3]);
  if (v) return { ...row, value: v[1], pct: Number(v[2]), label: v[3], valueFirst: true };
  v = VALUE_LAST.exec(m[3]);
  if (v) return { ...row, label: v[1], value: v[2], pct: Number(v[3]) };
  v = VALUE_REASON.exec(m[3]);
  if (v) return { ...row, label: v[1], value: v[2], pct: Number(v[3]), note: v[4] };
  return row;
}

function takeRanks(blocks, at) {
  const rows = [];
  let i = at;
  for (;;) {
    const row = rankRow(blocks[i]);
    if (!row || row.no !== rows.length + 1) break;
    rows.push(row); i++;
    const next = plainText(blocks[i]);
    if (!row.note && /^เพราะ/.test(next) && (rankRow(blocks[i + 1])?.no === rows.length + 1 || rows.slice(0, -1).some((r) => r.note))) { row.note = next; i++; }
  }
  const bars = rows.filter((r) => r.pct <= 100).length;
  if (rows.length < 2 || (bars && bars < rows.length) || rows.some((r) => r.pct > 100 || (!bars && r.label.length > 160))) return null;
  return { used: i - at, node: poll(rows, bars > 0) };
}

function takeShares(blocks, at) {
  const rows = [];
  let i = at;
  for (; ; i++) {
    const s = plainText(blocks[i]);
    const m = SHARE.exec(s);
    if (!m || countShares(s) !== 1 || s.length > 170) break;
    rows.push({ value: m[1], pct: Number(m[2] ?? m[3]), label: m[4], valueFirst: true });
  }
  const sum = rows.reduce((a, r) => a + r.pct, 0);
  const falls = rows.every((r, k) => r.pct <= 100 && (!k || r.pct <= rows[k - 1].pct));
  if (rows.length < 2 || !falls || (rows.length === 2 && Math.abs(sum - 100) > 1)) return null;
  const before = blocks[at - 1];
  const after = blocks[i];
  if (isP(before) && !isBold(before) && countShares(text(before))) return null; // the top answer may be in the text above
  if (isP(after) && !isBold(after) && text(after).length <= 400 && countShares(text(after))) return null; // and the last one below
  return { used: i - at, node: poll(rows, true) };
}

function poll(rows, bars) {
  const list = el(rows[0].rank ? 'ol' : 'ul', 'poll__list', ...rows.map((r) => {
    const li = el('li', 'poll__row');
    const add = (cls, s) => { if (s) li.append(el('span', cls, s), ' '); };
    add('poll__rank', r.rank);
    if (r.valueFirst) add('poll__value', r.value);
    add('poll__label', r.label);
    if (!r.valueFirst) add('poll__value', r.value);
    if (bars) { const bar = el('span', 'poll__bar'); bar.style.setProperty('--v', r.pct); bar.setAttribute('aria-hidden', 'true'); li.append(bar); }
    add('poll__note', r.note);
    return li;
  }));
  list.setAttribute('role', 'list');
  return el('div', `poll${bars ? '' : ' poll--plain'}${rows[0].rank ? '' : ' poll--shares'}`, list);
}

/* ── "Label : value" lines (books, radio programmes) ─────────────────────── */
const LABELS = ['ชื่อเรื่อง', 'ชื่อหนังสือ', 'ผู้เขียน', 'ผู้แต่ง', 'เขียนโดย', 'ผู้แปล', 'แปลโดย', 'ร่วมแปลโดย', 'บรรณาธิการ', 'บรรณาธิการโดย', 'คำนิยมโดย', 'เจ้าของ', 'โดย', 'ปีที่พิมพ์',
  'พิมพ์ครั้งที่', 'พิมพ์ครั้งแรก', 'พิมพ์ที่', 'ผู้พิมพ์', 'จัดพิมพ์โดย', 'ผู้จัดพิมพ์', 'สำนักพิมพ์', 'สนับสนุนการจัดพิมพ์โดย', 'อำนวยการจัดพิมพ์โดย', 'จัดทำโดย', 'จัดจำหน่าย', 'จัดจำหน่ายโดย',
  'จัดจำหน่ายที่', 'จำหน่ายที่', 'จำนวนหน้า', 'ราคา', 'ISBN', 'คำสำคัญ', 'หมวดใน e-Library', 'สนใจติดต่อ', 'ติดต่อ', 'โทรศัพท์', 'โทร', 'e-mail', 'Website', 'วิทยากรรับเชิญ', 'ผู้ดำเนินรายการ',
  'Title', 'Author', 'Authors', 'Editor', 'Publisher', 'Published', 'Price', 'Distribute', 'Distributor', 'Pages', 'Year', 'Keywords'];
const BOLD_LABELS = ['สนทนาเรื่อง', 'วิทยากรรับเชิญ', 'ผู้ดำเนินรายการ', 'ออกอากาศ'];
const FACT = new RegExp(`^(?:${LABELS.join('|')})\\s*[:：]`, 'i');

function factLabel(n) { // how many characters of the paragraph belong to the label
  if (!isP(n) || n.querySelector('img,audio,iframe,br')) return 0;
  const raw = n.textContent;
  const lead = raw.length - raw.trimStart().length;
  const m = FACT.exec(raw.slice(lead));
  if (m && text(n).length > m[0].length) return lead + m[0].length;
  const b = n.firstElementChild;
  return b?.matches('b') && BOLD_LABELS.includes(text(b)) && raw.trimStart().startsWith(text(b)) && text(n) !== text(b) ? lead + b.textContent.trimStart().length : 0;
}

function takeFacts(blocks, at) {
  let i = at;
  while (factLabel(blocks[i])) i++;
  if (i - at < 2) return null;
  const rows = blocks.slice(at, i).map((p) => {
    let left = factLabel(p);
    const label = el('span', 'facts__label');
    const value = el('span', 'facts__value');
    for (const n of [...p.childNodes]) { // cut at the end of the label, also inside a bold or linked part
      const len = n.textContent.length;
      if (left <= 0) value.append(n);
      else if (len <= left) { label.append(n); left -= len; } else if (n.nodeType === 3) { value.append(n.splitText(left)); label.append(n); left = 0; } else {
        const range = n.ownerDocument.createRange();
        const walker = n.ownerDocument.createTreeWalker(n, 4);
        let t = walker.nextNode();
        while (t && t.length < left) { left -= t.length; t = walker.nextNode(); }
        range.setStart(n, 0); range.setEnd(t, left);
        const head = n.cloneNode(false);
        head.append(range.extractContents());
        label.append(head); value.append(n); left = 0;
      }
    }
    return el('p', 'facts__row', label, ' ', value);
  });
  return { used: i - at, node: el('div', 'facts', ...rows) };
}

/* ── Single paragraphs ───────────────────────────────────────────────────── */
const QUESTION = /^(ปุจฉา|คำถาม|ถาม)\s*[:：]/;
const ANSWER = /^(วิสัชนา|คำตอบ|ตอบ)\s*[:：]/;
const NOTE = /^[*(]*\s*(?:(?:หมายเหตุ|ที่มา|อ้างอิง|เชิงอรรถ|แหล่งข้อมูล|ข้อมูลจาก|Source|Note|Noted|Remark)s?\s*[:：]|หมายเหตุ\s|ข้อมูลจาก\s+http)/i;
const HANG = /^(?:\d{1,2}(?:\.\d{1,2})*[.)](?!\d)|\d{1,2}\.\d(?:\.\d)?\s|\(\d{1,2}\)|[๐-๙]{1,2}[.)]|[-–•●▪◦]\s*(?=[^\s\d-]))/;
const CLOCK = /^\d{1,2}[.:]\d{2}\s*(?:[-–]|น\.)/;
const OFFICE = /^(ผู้อำนวยการ|รองผู้อำนวยการ|ประธาน|รองประธาน|กรรมการ|อนุกรรมการ|เลขา|อาจารย์|คณบดี|ผู้ช่วย|ผู้ทรง|ที่ปรึกษา|นัก|สถาบัน|มูลนิธิ)/;

function markSingles(blocks) {
  // a signature that lost its right alignment: a bold name and an office at the very end
  const end = blocks.findLastIndex((n) => !n.matches('hr'));
  const [name, office] = [blocks[end - 1], blocks[end]];
  if (end > 2 && isBold(name) && text(name).length <= 45 && !/[\d:]/.test(text(name)) && isP(office) && !office.className && text(office).length <= 90 && OFFICE.test(text(office))) {
    blocks.splice(end - 1, 2, el('div', 'ta-r', name, office));
  }
  let first = true; // the first paragraph
  blocks.forEach((n, i) => {
    const t = text(n);
    if (n.matches('p, div.ta-c, div.ta-r') && isDashes(n)) { n.classList.add('dashes'); n.setAttribute('aria-hidden', 'true'); return; }
    if (n.matches('div.ta-r')) { if (t.length <= 220) n.classList.add('sign'); return; }
    if (isP(n) && !t && n.querySelector('img')) { n.classList.add('pic-only'); return; }
    if (!isP(n) || !t) return;
    const isFirst = first;
    first = false;
    if (QUESTION.test(t)) n.classList.add('ask');
    else if (ANSWER.test(t)) n.classList.add('answer');
    else if (NOTE.test(t)) n.classList.add('note');
    else if (isBold(n)) {
      const next = blocks[i + 1];
      const near = blocks.slice(Math.max(0, i - 2), i + 3).filter(isBold).length; // several in a row are a bold text, not sub-headings
      if (isFirst && t.length > 120) n.classList.add('lead-in', ...(t.length > 420 ? ['lead-in--long'] : []));
      else if (t.length <= 140 && next && near < 4 && !next.matches('hr, .sign, .dashes, h2') && !isDashes(next)) {
        const h = el('h3', 'subhead', ...n.childNodes);
        if (n.classList.contains('ta-c')) h.classList.add('ta-c');
        blocks[i] = h;
      }
    } else if (t.length <= 180 && /^\d{1,2}\.\s/.test(t) && blocks[i + 1]?.matches('.poll')) blocks[i] = el('h3', 'subhead', ...n.childNodes); // a poll question that is not bold
    else if (HANG.test(t) && !CLOCK.test(t)) n.classList.add('hang');
  });
  return blocks;
}

function group(blocks) {
  let out = [];
  for (let i = 0; i < blocks.length; i++) {
    const found = takeRanks(blocks, i) || takeShares(blocks, i) || takeFacts(blocks, i);
    if (found) { out.push(found.node); i += found.used - 1; } else out.push(blocks[i]);
  }
  out = markSingles(out);

  // pictures that follow each other share a row; a ta-c box that holds nothing else is not needed
  const merged = [];
  for (const n of out) {
    if (n.matches('figure.fig')) {
      if (merged.at(-1)?.matches('.figs')) merged.at(-1).append(n); else merged.push(el('div', 'figs', n));
    } else merged.push(n);
  }

  // notes after the last line across the page
  const hr = merged.findLastIndex((n) => n.matches('hr'));
  if (hr >= 0 && merged[hr + 1]?.querySelector('sup') && /^\s*\d/.test(merged[hr + 1].textContent) && merged[hr + 1].textContent.trimStart().startsWith(merged[hr + 1].querySelector('sup').textContent.trim())) {
    merged.push(el('div', 'footnotes', ...merged.splice(hr)));
  }
  return merged;
}

/* ── Contents of long articles ───────────────────────────────────────────── */
const letters = (s) => s.toLowerCase().replace(/[^0-9a-zก-๛]+/g, '');
const pairs = (s) => { const l = letters(s); return new Set([...l].slice(1).map((c, i) => l[i] + c)); };
function likeness(a, b) {
  let same = 0;
  a.forEach((x) => { if (b.has(x)) same++; });
  return a.size && b.size ? Math.max((2 * same) / (a.size + b.size), (0.8 * same) / Math.min(a.size, b.size)) : 0;
}

// Which heading does each line of the article's own headline list belong to? The wording often differs. A line is
// linked when both fit each other best, or when it is the only one left between two linked neighbours.
function matchHeadings(lines, heads) {
  const A = lines.map((n) => pairs(text(n)));
  const B = heads.map((n) => pairs(text(n)));
  const score = A.map((a) => B.map((b) => likeness(a, b)));
  const best = (list) => list.reduce((k, v, i) => (v > list[k] ? i : k), 0);
  const link = A.map((_, i) => {
    const j = best(score[i]);
    return score[i][j] >= 0.35 && best(A.map((__, k) => score[k][j])) === i ? j : -1;
  });
  if (A.length === B.length) {
    const at = (i) => (i < 0 ? -1 : i >= link.length ? B.length : link[i]);
    link.forEach((j, i) => {
      if (j < 0 && (i === 0 || link[i - 1] >= 0) && at(i + 1) - at(i - 1) === 2 && !link.includes(at(i - 1) + 1)) link[i] = at(i - 1) + 1;
    });
  }
  return link;
}

function contents(blocks, english) {
  const heads = blocks.filter((n) => n.matches('h2'));
  heads.forEach((h, i) => { h.id = `h-${i + 1}`; h.tabIndex = -1; });
  if (heads.length < 3) return;
  const at = blocks.findIndex((n) => !n.matches('.figs'));
  const own = blocks[at]?.matches('ul') && blocks[at].children.length >= 3 ? blocks[at] : null;
  let list = own;
  if (own) {
    const lines = [...own.children];
    matchHeadings(lines, heads).forEach((j, i) => {
      if (j < 0 || lines[i].querySelector('a')) return;
      const a = el('a', '', ...lines[i].childNodes);
      a.href = `#${heads[j].id}`;
      lines[i].append(a);
    });
  } else {
    if (heads.length < 4) return;
    list = el('ul', '', ...heads.map((h) => { const a = el('a', '', text(h)); a.href = `#${h.id}`; return el('li', '', a); }));
    list.dataset.added = '';
  }
  const title = el('summary');
  title.dataset.added = '';
  title.innerHTML = `${icon('list')}<span>${english ? 'In this article' : 'หัวข้อในเรื่องนี้'}</span><small>${english ? `${list.children.length} topics` : `${list.children.length.toLocaleString('th-TH')} หัวข้อ`}</small>${icon('chevron-down')}`;
  const box = el('details', `toc${list.children.length > 7 ? ' toc--long' : ''}`, title, list);
  box.open = true;
  if (own) blocks[at] = box; else blocks.splice(0, 0, box);
}

/* ── The finished text ───────────────────────────────────────────────────── */
export function formatProse(html, { english = false, toc = true } = {}) {
  const body = new DOMParser().parseFromString(`<body>${repair(html)}`, 'text/html').body;
  repairLists(body);
  const blocks = group(flow(body));
  if (toc) contents(blocks, english);
  if (!blocks.some((n) => n.matches('h2'))) blocks.forEach((n) => { if (n.matches('h3')) n.ariaLevel = '2'; }); // no level is skipped for screen readers
  const out = document.createDocumentFragment();
  out.append(...blocks);
  out.querySelectorAll('img').forEach((img) => {
    if (!isIcon(img)) return;
    img.classList.add('img-icon');
    if (text(img.closest('a'))) img.closest('a').classList.add('link-pill');
  });
  const firstPoll = out.querySelector('.poll:not(.poll--plain)'); // one note is enough for the whole text
  if (firstPoll) {
    const note = el('p', 'poll__scale', english ? 'Each bar shows its share of 100%.' : 'ความยาวแถบเทียบกับ 100%');
    note.dataset.added = '';
    firstPoll.append(note);
  }
  return out;
}

// Pictures that share a box: as many in a row as fit without getting too small, all equally high, whole and never enlarged
const GAP = 24;
function layoutPictures(box) {
  const figs = [...box.querySelectorAll('.fig')];
  const pics = figs.map((f) => { const i = f.querySelector('img'); return { w: i.naturalWidth, h: i.naturalHeight, shape: i.naturalWidth / i.naturalHeight }; });
  const room = box.clientWidth;
  if (!room || pics.some((p) => !p.w || !p.h)) return;
  const rowsOf = (perRow) => {
    const count = Math.ceil(pics.length / perRow);
    const rows = [];
    for (let r = 0, at = 0; r < count; r++) { const n = Math.floor(pics.length / count) + (r < pics.length % count ? 1 : 0); rows.push(pics.map((_, i) => i).slice(at, at + n)); at += n; }
    return rows;
  };
  const height = (row) => Math.min(...row.map((i) => pics[i].h), (room - GAP * (row.length - 1)) / row.reduce((s, i) => s + pics[i].shape, 0));
  const smallest = pics.length >= 4 ? 0.45 : 0.6;
  let best = null;
  for (let perRow = Math.min(4, pics.length); perRow > 1 && !best; perRow--) {
    const rows = rowsOf(perRow);
    if (rows.every((row) => { const h = height(row); return row.every((i) => (h * pics[i].shape) / Math.min(pics[i].w, room) >= smallest && h * pics[i].shape >= 120); })) best = rows;
  }
  figs.forEach((f) => f.removeAttribute('style'));
  if (!best) { box.replaceChildren(...figs); return; }
  box.replaceChildren(...best.map((row) => {
    const h = height(row);
    row.forEach((i) => { figs[i].style.cssText = `width:${Math.floor(h * pics[i].shape * 100) / 100}px;min-width:0`; });
    return el('div', 'figs__row', ...row.map((i) => figs[i]));
  }));
}

// Put a text in its box. A link with #h-3 opens at that heading.
const observers = new WeakMap();
export function fillProse(box, html, options) {
  observers.get(box)?.disconnect();
  box.replaceChildren(formatProse(html, options));
  const groups = [...box.querySelectorAll('.figs')].filter((g) => g.children.length > 1);
  if (groups.length) {
    groups.forEach((g) => g.querySelectorAll('img').forEach((img) => { if (!img.complete) img.addEventListener('load', () => layoutPictures(g), { once: true }); }));
    let width = 0;
    const observer = new ResizeObserver(() => { if (box.clientWidth !== width) { width = box.clientWidth; groups.forEach(layoutPictures); } });
    observer.observe(box);
    observers.set(box, observer);
  }
  if (matchMedia('(max-width: 640px)').matches) box.querySelectorAll('.toc--long').forEach((d) => { d.open = false; });
  box.dispatchEvent(new CustomEvent('prose:ready', { bubbles: true })); // for effects.js, before the jump: it adds buttons to headings
  if (/^#h-\d+$/.test(location.hash)) box.querySelector(location.hash)?.scrollIntoView({ behavior: 'instant' });
}
addEventListener('beforeprint', () => document.querySelectorAll('.toc').forEach((d) => { d.open = true; }));
