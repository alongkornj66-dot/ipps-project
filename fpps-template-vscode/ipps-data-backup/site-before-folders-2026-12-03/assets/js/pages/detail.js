// Content detail page: content.html?id=n1234567890
import '../shell.js';
import { $, esc, icon, data, params, thDate, itemUrl, catOf, fail, setMeta, uniq, isHidden, newsletterHidden, pictureBox, shapeOf, CAT_ICON, SECTION_ICON, TH_MONTHS } from '../core.js';
import { reveal } from '../ui.js';
import { fitRows } from '../fit.js';
import { card, sideItem } from '../render.js';
import { fillProse } from '../prose.js';
import { currentUser, ready, serverMode } from '../auth.js';

const art = $('[data-article]');
const id = params().get('id');
const fileSize = (n) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`);

try {
  if (!id) throw new Error('missing id');
  const [it, items, tax] = await Promise.all([data.item(id).catch(() => null), data.items(), data.taxonomy(), ready]);
  if (!it || isHidden(it.cat)) {
    art.innerHTML = `<div class="empty">${icon('alert')}<h1 style="font-size:1.4rem">ไม่พบเนื้อหาที่ต้องการ</h1><p>ลิงก์อาจไม่ถูกต้อง หรือเนื้อหาถูกย้ายแล้ว</p><a class="btn btn--primary" href="search.html">ค้นหาเนื้อหา</a></div>`;
  } else {
    const c = catOf(tax, it.cat);
    const sec = tax.sections[it.section] || { th: '', page: 'index.html' };
    const secUrl = it.section === 'about' ? 'about.html' : sec.page;
    if (it.section === 'english') art.setAttribute('lang', 'en');
    const navKey = { activities: 'about', radio: 'publications' }[it.section] || it.section; // menu that holds this section
    document.querySelector(`.nav-item[data-nav-key="${navKey}"] > .nav-link`)?.classList.add('is-current');

    // hero + breadcrumb
    $('[data-hero-cat]').href = c.url;
    $('[data-hero-cat]').innerHTML = `${icon(CAT_ICON[it.cat] || SECTION_ICON[it.section] || 'file-text')} <span>${esc(c.th)}</span>`;
    $('[data-hero-title]').textContent = sec.th;
    if (it.thumb) $('[data-hero-bg]').style.backgroundImage = `url('${it.thumb}')`;
    const short = it.title.length > 60 ? it.title.slice(0, 60) + '…' : it.title;
    $('[data-crumbs]').innerHTML = `<li><a href="index.html">หน้าแรก</a></li><li><a href="${esc(secUrl)}">${esc(sec.th)}</a></li>${c.url !== secUrl ? `<li><a href="${esc(c.url)}">${esc(c.th)}</a></li>` : ''}<li aria-current="page">${esc(short)}</li>`;
    setMeta({ title: it.title, description: it.excerpt });

    // previous / next in the same category (list is newest first)
    const same = items.filter((x) => x.cat === it.cat);
    const k = same.findIndex((x) => x.id === it.id);
    const newer = k > 0 ? same[k - 1] : null;
    const older = k >= 0 && k < same.length - 1 ? same[k + 1] : null;
    const minutes = Math.max(1, Math.round((it.words || 0) / 1100));
    const shareText = esc(it.title);
    const entry = items.find((x) => x.id === it.id);
    // the same article can be in a second category (see uniq() in core.js): show both category chips
    const isTwin = (x) => !!entry?.g && x.g === entry.g;
    const inCats = [it.cat, ...new Set(items.filter((x) => isTwin(x) && x.cat !== it.cat).map((x) => x.cat))];
    const others = uniq(same.filter((x) => x.id !== it.id && !isTwin(x)));
    // newsletter issues this article was published in: "2563-12" → ฉบับเดือนธันวาคม 2563
    const inIssues = newsletterHidden ? [] : (it.issues || []).map((iid) => { const [y, m] = iid.split('-').map(Number); return { id: iid, title: `ฉบับเดือน${TH_MONTHS[m - 1]} ${y}` }; });

    // info: true = a leaflet about the book (cover and details), for books without a full file on the old site
    // gated: members only (switch per file in the back office); the server checks it, the page only says so
    const membersOnly = (a) => a.gated && a.local && serverMode();
    const files = (it.attachments || []).map((a) => {
      const online = a.type === 'pdf' && a.local;
      const title = a.info ? `${a.name}: ${it.title}` : it.title;
      const notes = [a.info ? (it.section === 'english' ? 'Cover and details only, not the full book' : 'ปกและข้อมูลหนังสือ ไม่ใช่เนื้อหาทั้งเล่ม') : '', a.local ? 'ไฟล์ในระบบ' : 'ไฟล์บนเว็บไซต์เดิม', online ? 'อ่านออนไลน์ได้' : '',
        a.pages ? `${a.pages.toLocaleString('th-TH')} หน้า` : '', a.size ? fileSize(a.size) : '', membersOnly(a) ? 'สำหรับสมาชิก' : ''];
      return `<div class="attach">
        <span class="attach__icon">${esc(a.type.toUpperCase())}</span>
        <span class="attach__name">${esc(a.name)}<small>${notes.filter(Boolean).join(' · ')}</small></span>
        <span class="attach__actions">
          ${online ? `<a class="btn btn--outline btn--sm" href="flipbook.html?file=${encodeURIComponent(a.url)}&amp;title=${encodeURIComponent(title)}&amp;back=${encodeURIComponent(location.pathname + location.search)}">${icon(membersOnly(a) && !currentUser() ? 'lock' : 'book-open')} ${a.info ? 'อ่านออนไลน์' : 'อ่าน e-Book'}</a>` : ''}
          <a class="btn btn--primary btn--sm" href="${esc(a.url)}" data-download data-title="${esc(title)}" data-id="${esc(it.id)}">${icon('download')} ดาวน์โหลด</a>
        </span></div>`;
    }).join('');
    const anyMembersOnly = (it.attachments || []).some(membersOnly);

    art.innerHTML = `
      ${it.status === 'draft' ? `<p class="draft-note" role="status">${icon('lock')} ฉบับร่าง ยังไม่เผยแพร่ หน้านี้เห็นเฉพาะผู้ดูแลระบบที่เข้าสู่ระบบอยู่</p>` : ''}
      <header class="article__head">
        ${inCats.map((slug) => { const x = catOf(tax, slug); return `<a class="chip" href="${esc(x.url)}">${icon(CAT_ICON[slug] || 'file-text')} ${esc(x.th)}</a>`; }).join(' ')}
        <h1 class="article__title">${esc(it.title)}</h1>
        <div class="article__meta">
          ${it.date ? `<span class="meta-item">${icon('calendar')} ${thDate(it.date)}</span>` : ''}
          ${it.author ? `<span class="meta-item">${icon('user')} ${esc(it.author)}</span>` : ''}
          <span class="meta-item">${icon('clock')} อ่านประมาณ ${minutes} นาที</span>
        </div>
      </header>
      <div class="share-bar no-print">
        <span class="share-bar__label">แชร์</span>
        <a class="share-btn share-btn--fb" href="#" data-share="facebook" data-text="${shareText}" aria-label="แชร์ไปยัง Facebook">${icon('facebook')}</a>
        <a class="share-btn share-btn--line" href="#" data-share="line" data-text="${shareText}" aria-label="แชร์ไปยัง LINE">${icon('line')}</a>
        <a class="share-btn share-btn--x" href="#" data-share="x" data-text="${shareText}" aria-label="แชร์ไปยัง X">${icon('x-brand')}</a>
        <button class="share-btn share-btn--copy" type="button" data-copy-link aria-label="คัดลอกลิงก์">${icon('link')}</button>
        <button class="share-btn share-btn--print" type="button" data-print aria-label="พิมพ์หน้านี้">${icon('printer')}</button>
      </div>
      <div class="prose" data-prose></div>
      ${files ? `<section class="attach-box" aria-labelledby="att-h"><h2 id="att-h">${icon('file-text')} เอกสารแนบ</h2>${files}
        ${!currentUser() && anyMembersOnly ? `<p class="muted" style="margin:10px 0 0;font-size:.92rem">${icon('lock')} ไฟล์ที่เขียนว่า "สำหรับสมาชิก" ต้องเข้าสู่ระบบก่อนอ่านหรือดาวน์โหลด <a href="register.html?redirect=${encodeURIComponent(location.pathname + location.search)}">สมัครสมาชิกฟรี</a></p>` : ''}</section>` : ''}
      ${inIssues.length ? `<p class="no-print" style="margin-block:28px 0;text-align:center">${icon('newspaper')} เผยแพร่ในจดหมายข่าว ${inIssues.map((x) => `<a class="chip chip--gold" href="issue.html?id=${x.id}">${esc(x.title)}</a>`).join(' ')}</p>` : ''}
      ${it.oldUrl ? `<p class="muted no-print" style="font-size:.88rem;margin-block:22px 0;text-align:center">ต้นฉบับบนเว็บไซต์เดิม: <a href="${esc(it.oldUrl)}" target="_blank" rel="noopener">${esc(it.oldUrl.replace('https://', ''))}</a></p>` : ''}
      <nav class="post-nav no-print" aria-label="เรื่องอื่นในหมวด">
        ${older ? `<a href="${itemUrl(older)}"><small>${icon('chevron-left')} เรื่องก่อนหน้า</small><strong>${esc(older.title)}</strong></a>` : '<span></span>'}
        ${newer ? `<a class="next" href="${itemUrl(newer)}"><small>เรื่องถัดไป ${icon('chevron-right')}</small><strong>${esc(newer.title)}</strong></a>` : '<span></span>'}
      </nav>`;

    fillProse($('[data-prose]', art), it.html || '<p class="muted">ไม่มีเนื้อหา</p>', { english: it.section === 'english' });

    // the picture used in the lists can be a better copy of a picture in the text (orig): sharper, or without its empty
    // edge. Show the better copy here too. A cover opens its larger version, as the old site's "enlarge" pop-up did.
    art.querySelectorAll('.prose img').forEach((im) => {
      if (!entry || im.getAttribute('src') !== (entry.orig || entry.thumb)) return;
      const isCover = ['books', 'recommended-media', 'publications-en'].includes(it.cat);
      if (entry.orig) {
        im.src = entry.thumb;
        im.removeAttribute('width');
        im.removeAttribute('height');
        im.closest('a[href]')?.setAttribute('href', entry.thumb);
      }
      if (isCover) im.classList.add('img-cover');
      if (entry.thumbBig) im.dataset.full = entry.thumbBig;
    });

    // an article without its own picture: the real page it was published on, with a caption saying which page it is
    const pageBox = () => {
      if (!entry?.page || entry.thumb) return '';
      const [y, m] = (entry.pageOf || '').split('-').map(Number);
      const issue = entry.pageOf ? `จดหมายข่าวฉบับเดือน${TH_MONTHS[m - 1]} ${y}` : '';
      const caption = !issue ? 'หน้าของเรื่องนี้บนเว็บไซต์เดิม'
        : it.section === 'english' ? `${issue} ซึ่งลงเรื่องของเดือนเดียวกันเป็นภาษาไทย`
          : `${entry.pageNo > 1 ? `หน้า ${entry.pageNo} ` : 'หน้าแรก'}ของ${issue}`;
      const link = issue ? `href="issue.html?id=${esc(entry.pageOf)}"` : `href="${esc(it.oldUrl || itemUrl(it))}" target="_blank" rel="noopener"`;
      return `<figure class="side-box page-figure" lang="th"><h2>${issue ? 'หน้าจดหมายข่าว' : 'หน้าเว็บไซต์เดิม'}</h2>
        <a ${link} aria-label="${esc(caption)}">${pictureBox(entry)}</a><figcaption>${esc(caption)}</figcaption></figure>`;
    };

    // below the text: page picture, latest in category, then categories of this section and the member call-to-action
    const secCats = Object.values(tax.cats).filter((x) => x.section === it.section && x.count);
    const hasPage = !!entry?.page && !entry.thumb;
    const wide = secCats.length > 1 && !currentUser() ? '' : ' side-box--wide'; // only one of the two last boxes
    $('[data-aside]').innerHTML = `${pageBox()}
      <div class="side-box side-box--latest"><h2>ล่าสุดใน${esc(c.th)}</h2><ul class="side-list">${others.slice(0, hasPage ? 5 : 6).map((x) => sideItem(x, tax)).join('')}</ul></div>
      ${secCats.length > 1 ? `<div class="side-box side-box--cats${wide}"><h2>หมวด${esc(sec.th)}</h2><div class="chips">${secCats.map((x) => `<a class="chip" href="${esc(x.url)}"${x.slug === it.cat ? ' aria-current="true"' : ''}>${esc(x.th)} (${x.count.toLocaleString('th-TH')})</a>`).join('')}${it.section === 'newsletter' ? '<a class="chip" href="newsletter-archive.html">ฉบับย้อนหลัง</a>' : ''}</div></div>` : ''}
      ${!currentUser() ? `<div class="side-box side-box--join${wide}"><h2>สมัครสมาชิกฟรี</h2><p>ดาวน์โหลดจดหมายข่าว เอกสาร และสื่อการศึกษาได้ทันที พร้อมดูประวัติการดาวน์โหลดย้อนหลัง</p><a class="btn btn--gold btn--block" href="register.html?redirect=${encodeURIComponent(location.pathname + location.search)}">${icon('user-plus')} สมัครสมาชิก</a></div>` : ''}`;

    // related: 3 cards, or 4 when all pictures are upright covers or pages (they are narrow)
    const rel = [];
    for (const x of [...others.filter((o) => o.thumb), ...others.filter((o) => !o.thumb && o.page)]) {
      if (rel.length >= 3 && (rel.length >= 4 || [...rel, x].some((r) => shapeOf(r) < 0.6 || shapeOf(r) > 0.85))) break;
      rel.push(x);
    }
    if (rel.length) {
      $('[data-related-wrap]').hidden = false;
      $('[data-related]').innerHTML = rel.map((x) => card(x, tax, { showCat: false })).join('');
      fitRows($('[data-related]'));
    }
    reveal();
  }
} catch (err) {
  fail(art, err);
}
