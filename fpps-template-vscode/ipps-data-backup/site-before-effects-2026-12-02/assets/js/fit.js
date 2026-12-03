// Card rows without empty space: every picture is shown whole and fills its own frame.
// All pictures in a row get the same height and each card gets the width its picture needs (height × shape), so the
// row is exactly as wide as the page. Where that would make a card too narrow for its text (very tall pictures, small
// screens, a last row with few cards), the whole row puts the text beside the pictures instead ("side" row).
// On wide screens that is a last resort, because it leaves white space in the cards. Markup: <div class="fit-grid" data-fit> with .card children; the shape (width ÷ height) is in data-ar.
import { $, $$ } from './core.js';

const BORDER = 2; // left + right border of a card
const MAX_IN_ROW = 5;

// What a row of cards would look like, and how far it is from a good row (cost, per card)
function bestRow(shapes, width, gap, isLast) {
  const n = shapes.length;
  const sum = shapes.reduce((a, b) => a + b, 0);
  const room = width - gap * (n - 1) - BORDER * n;
  const phone = width < 600;
  const good = phone ? 230 : width < 900 ? 250 : 275; // picture height to aim for
  const max = phone ? 360 : 560;
  const minCard = phone ? Math.min(240, room) : 200;
  const off = (h) => Math.log(h / good) ** 2;
  const options = [];

  // text below the pictures
  const h = room / sum;
  const narrow = (ph) => shapes.reduce((c, a) => c + (a * ph < minCard ? 0.4 + 5 * (1 - (a * ph) / minCard) + (a * ph < 150 ? 8 : 0) : 0), 0);
  options.push({ side: false, h, cost: n * off(h) + narrow(h) + (h > max ? 3 + 12 * (h / max - 1) : 0) });

  // text beside the pictures
  const minText = phone ? 160 : 220;
  const sideH = Math.min(good, (room - n * minText) / sum);
  if (sideH >= 170) {
    const text = (room - sideH * sum) / n;
    options.push({ side: true, h: sideH, text, cost: n * ((phone ? 0.3 : 1.2) + 3 * off(sideH)) + n * Math.max(0, text / 300 - 1) * 3 });
  }
  // a last row that is not full: normal cards from the left (only when nothing above fits well)
  if (isLast && h > good) {
    const lastH = Math.min(h, good * 1.25);
    options.push({ side: false, h: lastH, cost: n * off(lastH) + narrow(lastH) + 0.9 + 0.8 * (1 - (lastH * sum) / room) });
  }
  return options.reduce((a, b) => (b.cost < a.cost ? b : a));
}

// Split the cards into rows (the order stays the same) with the lowest total cost
export function planRows(shapes, width, gap) {
  const best = [{ cost: 0 }];
  for (let end = 1; end <= shapes.length; end++) {
    for (let start = Math.max(0, end - MAX_IN_ROW); start < end; start++) {
      const row = bestRow(shapes.slice(start, end), width, gap, end === shapes.length);
      const cost = best[start].cost + row.cost;
      if (!best[end] || cost < best[end].cost) best[end] = { cost, start, row };
    }
  }
  const rows = [];
  for (let end = shapes.length; end > 0; end = best[end].start) rows.unshift({ ...best[end].row, start: best[end].start, end });
  return rows;
}

// Text beside a picture must not be higher than the picture: first as many lines of the excerpt as fit; if there is no
// room at all, the excerpt, then the line with the author, then the last lines of the title are left out.
const parts = (card) => ['body', 'title', 'excerpt', 'meta'].map((x) => $(`.card__${x}`, card));
function resetText(card) {
  const [body, title, ex, meta] = parts(card);
  [body, title, meta].forEach((x) => x?.removeAttribute('style'));
  if (ex) ex.hidden = false;
  card.style.removeProperty('--lines');
}
function fitText(card, h) {
  resetText(card);
  const [body, title, ex, meta] = parts(card);
  const lineOf = (x) => parseFloat(getComputedStyle(x).lineHeight) || 26;
  body.style.cssText = 'align-self:flex-start;max-height:none'; // its own height instead of the height of the card
  if (ex) ex.hidden = true;
  if (meta && body.offsetHeight > h) meta.style.display = 'none';
  const left = h - body.offsetHeight;
  if (left < 0) title.style.webkitLineClamp = Math.max(1, Math.floor((title.offsetHeight + left) / lineOf(title)));
  if (ex) {
    ex.hidden = false;
    const lines = Math.floor((left - 8) / lineOf(ex));
    ex.hidden = lines < 1;
    if (lines >= 1) card.style.setProperty('--lines', lines);
  }
  body.removeAttribute('style');
}

// exact width (clientWidth is rounded: half a pixel too much would push the last card to the next row)
const widthOf = (el) => parseFloat(getComputedStyle(el).width) || 0;

// One row for the whole box (a slide of a card slider): data-fit="row", or "last" when the row may stay partly empty
const planBox = (el, shapes, width, gap) => (el.dataset.fit
  ? [{ ...bestRow(shapes, width, gap, el.dataset.fit === 'last'), start: 0, end: shapes.length }]
  : planRows(shapes, width, gap));

function layout(el) {
  const cards = [...el.children];
  const width = widthOf(el);
  if (!cards.length || !width) return;
  // The gap in main.css grows with the window, also while the box keeps its width. Keep the gap that the rows are
  // calculated with, or a wider one would push the last card to the next row.
  el.style.columnGap = '';
  const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
  el.style.columnGap = `${gap}px`;
  const shapes = cards.map((c) => Number(c.dataset.ar) || 4 / 3);
  for (const row of planBox(el, shapes, width, gap)) {
    for (let i = row.start; i < row.end; i++) {
      const c = cards[i];
      c.classList.toggle('card--side', row.side);
      c.style.setProperty('--ph', `${row.h.toFixed(2)}px`);
      // 0.05px less, so that rounding never pushes the last card to the next row
      c.style.width = `${(shapes[i] * row.h + (row.side ? row.text : 0) + BORDER - 0.05).toFixed(2)}px`;
      if (row.side) fitText(c, row.h); else resetText(c);
    }
  }
}

// A picture whose shape is not in the data: read it from the file once it has loaded, then lay out again
function learnShapes(el, again) {
  $$('.card:not([data-ar]), .card[data-ar=""], .card[data-ar="0"]', el).forEach((c) => {
    const img = $('.pic img', c);
    if (!img) return;
    const done = () => { if (img.naturalWidth) { c.dataset.ar = img.naturalWidth / img.naturalHeight; c.style.setProperty('--ar', c.dataset.ar); again(); } };
    if (img.complete) done(); else img.addEventListener('load', done, { once: true });
  });
}

const seen = new WeakMap();
const ro = 'ResizeObserver' in window ? new ResizeObserver((list) => list.forEach(({ target }) => {
  if (seen.get(target) === widthOf(target)) return; // only the height changed
  seen.set(target, widthOf(target));
  layout(target);
})) : null;

// Lay out every [data-fit] box inside root; they follow the width of the window from then on
export function fitRows(root = document) {
  const boxes = $$('[data-fit]', root);
  if (root.matches?.('[data-fit]')) boxes.push(root);
  boxes.forEach((el) => {
    seen.set(el, widthOf(el));
    layout(el);
    learnShapes(el, () => layout(el));
    ro?.observe(el);
  });
  if (boxes.length) document.fonts?.ready.then(() => boxes.forEach((el) => el.isConnected && layout(el))); // the text height changes with the font
}

// Card slider: how many cards go on each slide, so that every slide is one full row of whole cards
export function rowSizes(box, shapes) {
  const probe = Object.assign(document.createElement('div'), { className: 'fit-grid' });
  box.append(probe);
  const gap = parseFloat(getComputedStyle(probe).columnGap) || 0;
  probe.remove();
  return planRows(shapes.map((a) => a || 4 / 3), widthOf(box), gap).map((r) => r.end - r.start);
}
