// Newsletter issues: newsletter-archive.html (e-Book shelf + every issue by year) and
// issue.html?id=2563-12 (one issue: editorial first, then its articles grouped by category)
import '../shell.js';
import { $, $$, esc, icon, data, params, catOf, fail, setMeta, ownPage, CAT_ICON, TH_MONTHS, TH_MONTHS_SHORT } from '../core.js';
import { reveal } from '../ui.js';
import { journalRow, book, shelf, dateRow, flipHref } from '../render.js';

const isArchive = document.body.dataset.page === 'archive';
try {
  const [issues, items, tax] = await Promise.all([data.issues(), data.items(), data.taxonomy()]);
  const byId = new Map(items.map((it) => [it.id, it]));
  const contents = (is) => [is.editorial, ...is.items].map((id) => byId.get(id)).filter(Boolean);

  if (isArchive && !issues.length) {
    $('[data-ebooks]').closest('section').remove();
    $('[data-issue-grid]').innerHTML = `<div class="empty">${icon('archive')}<p>ยังไม่มีข้อมูล</p></div>`;
  } else if (isArchive) {
    $('[data-archive-lead]').textContent = `จดหมายข่าวรายเดือน "ปฏิรูปการเมือง-กระจายอำนาจ" ทั้งหมด ${issues.length} ฉบับ ตั้งแต่ พ.ศ. ${issues[issues.length - 1].year} ถึง พ.ศ. ${issues[0].year}`;

    // e-Book shelf (issues that have a PDF), with the real cover where there is one
    const withPdf = issues.filter((is) => is.pdf);
    $('[data-ebooks]').innerHTML = shelf(withPdf.map((is) => book({ title: is.title, thumb: is.cover, ar: is.ar }, { href: flipHref(is, 'newsletter-archive.html'), sub: `จดหมายข่าว · ${TH_MONTHS_SHORT[is.month - 1]} ${is.year}` })), 6);

    // every issue, by year
    const years = [...new Set(issues.map((is) => is.year))].sort((a, b) => b - a);
    const yearsEl = $('[data-years]');
    yearsEl.innerHTML = [['all', 'ทุกปี', issues.length], ...years.map((y) => [y, `พ.ศ. ${y}`, issues.filter((is) => is.year === y).length])]
      .map(([y, label, n]) => `<button class="tab" type="button" data-y="${y}" aria-pressed="false">${label} <span class="tab__count">${n}</span></button>`).join('');
    const show = (y) => {
      $$('[data-y]', yearsEl).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.y === String(y))));
      const list = issues.filter((is) => y === 'all' || is.year === Number(y));
      $('[data-count]').textContent = `${list.length} ฉบับ`;
      $('[data-issue-grid]').innerHTML = list.map((is) => dateRow({
        href: `issue.html?id=${is.id}`, top: TH_MONTHS_SHORT[is.month - 1], bottom: `พ.ศ. ${is.year}`,
        title: is.title + (is.pdf ? ' · e-Book' : ''), desc: contents(is)[0]?.title || '',
      })).join('');
      reveal($('[data-issue-grid]'));
    };
    yearsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-y]'); if (b) show(b.dataset.y); });
    show(years[0]);
  } else {
    const k = issues.findIndex((is) => is.id === params().get('id'));
    const box = $('[data-issue]');
    if (k < 0) {
      box.innerHTML = `<div class="empty">${icon('alert')}<p>ไม่พบจดหมายข่าวฉบับที่ต้องการ</p><a class="btn btn--primary" href="newsletter-archive.html">ดูฉบับย้อนหลังทั้งหมด</a></div>`;
    } else {
      const is = issues[k];
      const newer = issues[k - 1];
      const older = issues[k + 1];
      const list = contents(is);
      const back = location.pathname + location.search;
      $('[data-issue-title]').textContent = is.title;
      $('[data-issue-crumb]').textContent = is.title;
      const heroPic = is.photo || list.find((it) => it.thumb)?.thumb;
      if (heroPic) $('[data-hero-bg]').style.backgroundImage = `url('${heroPic}')`;
      setMeta({ title: `จดหมายข่าว ${is.title}`, description: list.map((x) => x.title).join(' · ') });

      // articles grouped by category, categories in menu order
      const order = Object.keys(tax.cats);
      const groups = order.map((cat) => [cat, list.filter((it) => it.cat === cat)]).filter(([, arr]) => arr.length);
      // is.photo belongs to another article of the issue, so it is never shown next to the editorial. An article whose
      // picture would only repeat the cover above shows a small picture of its own page instead (own: 1).
      const row = (it) => journalRow(!it.thumb && it.own && it.page === is.cover ? { ...it, page: ownPage(it), ar: it.arOwn } : it, tax);
      const picture = (src, alt) => `<a href="${esc(src)}" data-lightbox="issue"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async"></a>`;
      const extras = [
        ...(is.featured?.pic ? [{ alt: 'ข่าวประชาสัมพันธ์', pics: [is.featured.pic], text: '' }] : []),
        ...(is.extras || []),
      ];
      box.innerHTML = `
        <div class="issue-head">
          <div class="issue-head__cover">${book({ title: is.title, thumb: is.cover, ar: is.ar }, { href: is.pdf ? flipHref(is, back) : '#issue-items', sub: 'จดหมายข่าว IPPS' }).replace('class="book__title"', 'class="book__title" hidden')}</div>
          <div>
            <span class="chip">${icon('calendar')} ${TH_MONTHS[is.month - 1]} พ.ศ. ${is.year}</span>
            <h2>จดหมายข่าว ${esc(is.title)}</h2>
            <p class="muted" style="margin:0">ฉบับนี้มี ${list.length} เรื่อง: ${groups.map(([cat, arr]) => `${esc(catOf(tax, cat).th)} (${arr.length})`).join(', ')}</p>
            <div class="issue-head__actions">
              ${is.pdf ? `<a class="btn btn--primary" href="${esc(flipHref(is, back))}">${icon('book-open')} อ่านแบบ e-Book</a><a class="btn btn--outline" href="${esc(is.pdf)}" data-download data-title="จดหมายข่าว ${esc(is.title)}" data-id="${esc(is.id)}">${icon('download')} ดาวน์โหลด PDF</a>` : `<a class="btn btn--primary" href="#issue-items">${icon('list')} อ่านเนื้อหาในฉบับ</a>`}
              <a class="btn btn--ghost" href="${esc(is.oldUrl)}" target="_blank" rel="noopener">${icon('external')} หน้าเดิมบนเว็บไซต์เก่า</a>
            </div>
          </div>
        </div>
        <div id="issue-items">
          ${groups.map(([cat, arr]) => { const c = catOf(tax, cat); return `<section class="cat-block" aria-labelledby="ic-${cat}">
            <div class="sec-head sec-head--split"><h2 class="sec-title cat-block__title" id="ic-${cat}">${icon(CAT_ICON[cat] || 'file-text')} ${esc(c.th)}</h2><a class="cat-block__link" href="${esc(c.url)}">ดูทั้งหมวด ${icon('arrow-right')}</a></div>
            <div class="jlist">${arr.map(row).join('')}</div></section>`; }).join('')}
          ${extras.map((x, i) => `<section class="cat-block" aria-labelledby="ix-${i}">
            <div class="sec-head sec-head--split"><h2 class="sec-title cat-block__title" id="ix-${i}">${icon('megaphone')} ${esc(x.alt)}</h2></div>
            <div class="issue-extra">${x.pics.map((src) => picture(src, x.alt)).join('')}${x.text ? `<p>${esc(x.text)}</p>` : ''}</div></section>`).join('')}
        </div>
        <nav class="post-nav" aria-label="ฉบับอื่น">
          ${older ? `<a href="issue.html?id=${older.id}"><small>${icon('chevron-left')} ฉบับก่อนหน้า</small><strong>${esc(older.title)}</strong></a>` : '<span></span>'}
          ${newer ? `<a class="next" href="issue.html?id=${newer.id}"><small>ฉบับถัดไป ${icon('chevron-right')}</small><strong>${esc(newer.title)}</strong></a>` : '<span></span>'}
        </nav>`;
    }
  }
  reveal();
} catch (err) {
  fail($('[data-issue]') || $('[data-issue-grid]'), err);
}
