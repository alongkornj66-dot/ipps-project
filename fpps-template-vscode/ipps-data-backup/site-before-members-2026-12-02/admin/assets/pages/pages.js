// Text pages (about IPPS in Thai and English). ?slug= picks the page.
import { boot, api, esc, icon, busy, toast, fail, ago, guardUnsaved, confirmBox, params, $ } from '../admin.js';
import { makeEditor, prepareHtml } from '../editor.js';

const PAGES = [
  { slug: 'about', th: 'เกี่ยวกับ IPPS (ภาษาไทย)', where: 'หน้าเกี่ยวกับเรา และส่วนแนะนำในหน้าแรก', view: 'about.html' },
  { slug: 'about-en', th: 'About IPPS (ภาษาอังกฤษ)', where: 'หน้า English', view: 'english.html' },
  { slug: 'contact-old', th: 'ข้อความติดต่อจากเว็บเดิม', where: 'เก็บไว้อ้างอิง ยังไม่แสดงบนเว็บ', view: '' },
];

boot({ title: 'หน้าเกี่ยวกับเรา', perm: 'pages.write' }, async ({ main }) => {
  let page = PAGES.find((p) => p.slug === params().get('slug')) || PAGES[0];
  main.innerHTML = `
    <div class="a-tabs" role="group" aria-label="เลือกหน้า">${PAGES.map((p) => `<button type="button" data-slug="${p.slug}">${esc(p.th)}</button>`).join('')}</div>
    <form class="a-card" id="f" novalidate>
      <p class="a-help" id="where" style="margin-bottom:14px"></p>
      <div class="a-field"><label for="title">หัวเรื่องของหน้า</label><input class="a-input" id="title" name="title" maxlength="300"></div>
      <div class="a-field"><span class="a-label" id="html-label">เนื้อหา</span><textarea id="html" name="html" aria-labelledby="html-label"></textarea></div>
      <div class="a-actions" style="max-width:520px">
        <button class="a-btn" type="submit">${icon('check')} บันทึก</button>
        <a class="a-btn a-btn--ghost" id="view" target="_blank" rel="noopener">${icon('eye')} ดูบนเว็บไซต์</a>
      </div>
      <p class="a-saved" id="saved" aria-live="polite" style="margin-top:12px"></p>
    </form>`;
  const f = $('#f');
  const editor = await makeEditor(f.html, { onChange: () => mark(), height: 620 });
  let saved = { title: '', html: editor.value }; // an empty editor still holds a little markup
  let info = null;
  const dirty = () => f.title.value.trim() !== saved.title || editor.value !== saved.html;
  const mark = () => { $('#saved').textContent = dirty() ? 'มีการแก้ไขที่ยังไม่บันทึก' : info?.updated_at ? `บันทึกล่าสุด ${ago(info.updated_at)}` : ''; };
  guardUnsaved(dirty);

  async function open(p, first = false) {
    if (!first && dirty() && !(await confirmBox({ title: 'ยังไม่ได้บันทึก', text: 'สิ่งที่แก้ในหน้านี้จะหายไป ถ้าเปลี่ยนไปหน้าอื่นตอนนี้', ok: 'เปลี่ยนหน้าโดยไม่บันทึก', danger: true }))) {
      main.querySelectorAll('[data-slug]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.slug === page.slug)));
      return;
    }
    page = p;
    history.replaceState(null, '', `admin/pages.html?slug=${p.slug}`);
    main.querySelectorAll('[data-slug]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.slug === p.slug)));
    $('#where').innerHTML = `${icon('info')} ใช้ที่: ${esc(p.where)}`;
    const view = $('#view');
    view.hidden = !p.view; view.href = p.view || '#';
    info = (await api(`pages/${p.slug}`)).data;
    f.title.value = info.title || '';
    editor.value = info.html || '';
    saved = { title: f.title.value.trim(), html: editor.value };
    mark();
  }
  main.querySelector('.a-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-slug]'); if (b) open(PAGES.find((p) => p.slug === b.dataset.slug)).catch(fail); });
  f.addEventListener('input', mark);
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    busy(f.querySelector('[type=submit]'), async () => {
      try {
        const html = await prepareHtml(editor.value, (s) => { $('#saved').textContent = s; });
        info = (await api(`pages/${page.slug}`, { method: 'PUT', body: { title: f.title.value.trim(), html } })).data;
        editor.value = info.html;
        saved = { title: f.title.value.trim(), html: editor.value };
        mark();
        toast('บันทึกแล้ว หน้าเว็บแสดงข้อความใหม่แล้ว');
      } catch (err) { fail(err); }
    });
  });
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); f.requestSubmit(); } });
  await open(page, true);
});
