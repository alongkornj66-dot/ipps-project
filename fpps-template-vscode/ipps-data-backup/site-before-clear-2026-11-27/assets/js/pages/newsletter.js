// newsletter.html — จดหมายข่าวรายเดือน (PDF archive)
import '../shell.js';
import { $, esc, icon, data, fail } from '../core.js';
import { reveal } from '../ui.js';

const box = $('[data-newsletter-grid]');
const featured = $('[data-newsletter-featured]');

function coverHTML(nl, size = 'sm') {
  const label = `${esc(nl.monthTh)} พ.ศ. ${nl.year}`;
  if (nl.cover) {
    return `<img src="${esc(nl.cover)}" alt="ปก ${label}" loading="lazy">`;
  }
  const abbr = nl.monthTh.slice(0, 3);
  return `<div class="nl-cover-placeholder"><span>${esc(abbr)}</span><small>${nl.year}</small></div>`;
}

try {
  const list = await data.newsletters();
  if (!list.length) { box.innerHTML = '<p class="muted center">ยังไม่มีจดหมายข่าว</p>'; }

  // Featured: latest issue
  const latest = list[0];
  if (featured && latest) {
    featured.innerHTML = `
      <div class="nl-featured" data-reveal>
        <a class="nl-featured__cover" href="${esc(latest.pdf)}" target="_blank" rel="noopener" aria-label="ดาวน์โหลด ${esc(latest.monthTh)} ${latest.year}">
          ${latest.cover ? `<img src="${esc(latest.cover)}" alt="ปกจดหมายข่าว ${esc(latest.monthTh)} ${latest.year}" loading="lazy">` : coverHTML(latest)}
          <span class="nl-featured__badge">${icon('download')} ดาวน์โหลด PDF</span>
        </a>
        <div class="nl-featured__info">
          <div class="eyebrow">จดหมายข่าวฉบับล่าสุด</div>
          <h2>ปฏิรูปการเมือง–กระจายอำนาจ</h2>
          <p class="nl-featured__label">${esc(latest.monthTh)} พ.ศ. ${latest.year} (${latest.monthTh} ${latest.yearCE})</p>
          <a class="btn btn--primary" href="${esc(latest.pdf)}" target="_blank" rel="noopener" download>
            ${icon('download')} ดาวน์โหลด PDF ฉบับนี้
          </a>
        </div>
      </div>`;
  }

  // Group by year
  const byYear = {};
  for (const nl of list) {
    if (!byYear[nl.year]) byYear[nl.year] = [];
    byYear[nl.year].push(nl);
  }

  box.innerHTML = Object.entries(byYear)
    .sort(([a], [b]) => Number(b) - Number(a))
    .map(([year, issues]) => {
      const yearCE = issues[0].yearCE;
      return `<div class="nl-year-group" data-reveal>
        <h3 class="nl-year-head">พ.ศ. ${year} <span class="muted">(ค.ศ. ${yearCE})</span></h3>
        <div class="nl-grid">
          ${issues.map((nl) => `
            <a class="nl-card" href="${esc(nl.pdf)}" target="_blank" rel="noopener" download
               aria-label="${esc(nl.monthTh)} พ.ศ. ${nl.year} — ดาวน์โหลด PDF">
              <div class="nl-card__cover">${coverHTML(nl)}</div>
              <div class="nl-card__label">
                <span>${esc(nl.monthTh)}</span>
                ${icon('download')}
              </div>
            </a>`).join('')}
        </div>
      </div>`;
    }).join('');

  reveal();
} catch (err) {
  fail(box, err);
}
