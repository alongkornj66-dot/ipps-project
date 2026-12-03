// Add or edit one piece of content (REQ-CMS-01/02, REQ-FILE-01/02).
//   admin/item.html            → new item (?cat= picks the category)
//   admin/item.html?id=<id>    → edit
// Only the fields that changed are sent, together with the time of the version that was opened, so the server can
// refuse a save that would overwrite somebody else's newer save (409 edited_elsewhere).
import { boot, api, esc, icon, num, thDate, thTime, ago, can, busy, toast, fail, confirmBox, showErrors, clearErrors, statusChip,
  upload, dropZone, fmtSize, guardUnsaved, setTitle, refreshNav, params, $, $$, LIMITS } from '../admin.js';
import { makeEditor, prepareHtml } from '../editor.js';

const FIELDS = ['title', 'cat', 'date', 'author', 'excerpt', 'thumb', 'html'];

boot({ title: 'แก้ไขเนื้อหา', perm: 'content.read' }, async ({ me, main }) => {
  const tax = (await api('categories')).data;
  const catTh = Object.fromEntries(tax.cats.map((c) => [c.slug, c.th]));
  const canWrite = can(me, 'content.write');
  const canPublish = can(me, 'content.publish') && (me.role === 'admin' || me.settings?.editorCanPublish);
  const canDelete = can(me, 'content.delete');

  let id = params().get('id') || '';
  let item = null; // what the server has (after the last load / save)
  if (id) item = (await api(`items/${encodeURIComponent(id)}`)).data;
  else if (!canWrite) throw new Error('บัญชีนี้เพิ่มเนื้อหาไม่ได้');
  const blank = { title: '', cat: tax.cats.some((c) => c.slug === params().get('cat')) ? params().get('cat') : '', date: new Date().toISOString().slice(0, 10), author: '', excerpt: '', thumb: '', html: '', status: 'draft', attachments: [], copies: [], page: '', ar: null };
  item ||= blank;
  setTitle(id ? 'แก้ไขเนื้อหา' : 'เพิ่มเนื้อหาใหม่');

  const catSelect = tax.sections.map((s) => `<optgroup label="${esc(s.th)}">${tax.cats.filter((c) => c.section === s.slug)
    .map((c) => `<option value="${esc(c.slug)}">${esc(c.th)}</option>`).join('')}</optgroup>`).join('');

  main.innerHTML = `
    <p style="margin:0 0 14px"><a href="admin/items.html">${icon('chevron-left')} เนื้อหาทั้งหมด</a></p>
    <form class="a-edit" id="f" novalidate>
      <div class="a-edit__main">
        <div id="notes"></div>
        <div class="a-card">
          <div class="a-field"><label for="title">ชื่อเรื่อง <span class="req" aria-hidden="true">*</span></label>
            <input class="a-input" id="title" name="title" required maxlength="300" style="font-family:var(--font-head);font-size:1.15rem"></div>
          <div class="a-row">
            <div class="a-field"><label for="cat">หมวด <span class="req" aria-hidden="true">*</span></label>
              <select class="a-select" id="cat" name="cat" required><option value="">เลือกหมวด</option>${catSelect}</select></div>
            <div class="a-field"><label for="date">วันที่</label>
              <input class="a-input" id="date" name="date" type="date" aria-describedby="date-be">
              <p class="a-help" id="date-be"></p></div>
            <div class="a-field"><label for="author">ผู้เขียน</label>
              <input class="a-input" id="author" name="author" maxlength="200" autocomplete="off"></div>
          </div>
          <div class="a-field"><label for="excerpt">เรื่องย่อ</label>
            <textarea class="a-textarea" id="excerpt" name="excerpt" maxlength="1000" rows="3" aria-describedby="excerpt-help"></textarea>
            <p class="a-help" id="excerpt-help">แสดงใต้ชื่อเรื่องในหน้ารายการ · เว้นว่างไว้ได้ ระบบจะใช้ข้อความช่วงต้นของเนื้อหา</p></div>
          <div class="a-field" style="margin-bottom:0"><span class="a-label" id="html-label">เนื้อหา</span>
            <textarea id="html" name="html" aria-labelledby="html-label"></textarea>
            <p class="a-help">วางข้อความจาก Word ได้เลย หัวข้อ รายการ และตารางจะคงอยู่ · รูปที่วางหรือลากใส่จะอัปโหลดให้ตอนบันทึก</p></div>
        </div>
        <section class="a-card" aria-labelledby="h-files">
          <h2 id="h-files">${icon('download')} ไฟล์ให้ดาวน์โหลด</h2>
          <div id="files"></div>
        </section>
      </div>
      <aside class="a-edit__side">
        <section class="a-card" aria-labelledby="h-pub">
          <h2 id="h-pub">การเผยแพร่</h2>
          <p id="status" style="margin:0 0 12px"></p>
          <div id="copies"></div>
          <div class="a-actions" id="actions"></div>
          <p class="a-saved" id="saved" aria-live="polite" style="margin:12px 0 0"></p>
        </section>
        <section class="a-card" aria-labelledby="h-pic">
          <h2 id="h-pic">รูปประจำเรื่อง</h2>
          <div class="a-pic" id="pic"></div>
        </section>
        <section class="a-card" aria-labelledby="h-rev" id="rev-card" hidden>
          <h2 id="h-rev">${icon('history')} ประวัติการแก้ไข</h2>
          <div id="revs"><button class="a-btn a-btn--outline a-btn--sm" type="button" id="load-revs">ดูฉบับก่อนหน้า</button></div>
        </section>
      </aside>
    </form>
    ${canWrite ? `<div class="a-savebar"><span class="a-saved" id="saved-m"></span><button class="a-btn" type="submit" form="f">${icon('check')} บันทึก</button></div>` : ''}`;

  const f = $('#f');
  const state = {}; // current values of the fields
  let saved = {};   // values as last saved (to send only what changed)
  let editor;

  /* ── fill the form from item ── */
  function fill() {
    for (const k of FIELDS) state[k] = item[k] ?? '';
    saved = { ...state, status: item.status };
    f.title.value = state.title; f.cat.value = state.cat; f.date.value = state.date; f.author.value = state.author; f.excerpt.value = state.excerpt;
    // the editor may tidy old markup a little when it loads it; that is not a change made by the user
    if (editor) { editor.value = state.html; saved.html = editor.value; }
    showDateBE(); drawStatus(); drawCopies(); drawPic(); drawFiles(); drawNotes();
    $('#rev-card').hidden = !id;
    if (!canWrite) $$('input, select, textarea', f).forEach((el) => { el.disabled = true; });
  }
  const showDateBE = () => { $('#date-be').textContent = f.date.value ? `บนเว็บแสดงเป็น ${thDate(f.date.value)}` : 'ไม่มีวันที่: เรื่องจะอยู่ท้ายรายการ'; };

  const read = () => ({ ...state, title: f.title.value.trim(), cat: f.cat.value, date: f.date.value, author: f.author.value.trim(), excerpt: f.excerpt.value.trim(), html: editor ? editor.value : state.html });
  const changes = () => { const now = read(); return Object.fromEntries(FIELDS.filter((k) => (now[k] ?? '') !== (saved[k] ?? '')).map((k) => [k, now[k]])); };
  const dirty = () => canWrite && Object.keys(changes()).length > 0;
  const markDirty = () => {
    const text = dirty() ? 'มีการแก้ไขที่ยังไม่บันทึก' : savedText();
    $('#saved').textContent = text;
    if ($('#saved-m')) $('#saved-m').textContent = text;
  };
  const savedText = () => (id ? `บันทึกล่าสุด ${ago(item.updated_at)}` : 'ยังไม่ได้บันทึก');

  function drawNotes() {
    const n = [];
    if (item.status === 'draft' && id) n.push(`<p class="a-note a-note--warn">${icon('lock')} ฉบับร่าง: ผู้เข้าชมยังไม่เห็นเรื่องนี้ · ดูตัวอย่างได้จากปุ่ม "ดูตัวอย่าง"</p>`);
    if (!canWrite) n.push(`<p class="a-note">${icon('info')} บัญชีนี้ดูได้อย่างเดียว</p>`);
    $('#notes').innerHTML = n.length ? `<div style="display:grid;gap:10px;margin-bottom:16px">${n.join('')}</div>` : '';
  }

  function drawStatus() {
    $('#status').innerHTML = id ? `${statusChip(item.status)} <span class="a-help" style="display:inline">${item.created_at ? `· สร้างเมื่อ ${thTime(item.created_at)}` : ''}</span>` : `<span class="a-chip a-chip--draft">${icon('edit')} เรื่องใหม่</span>`;
    const a = [];
    if (canWrite) {
      a.push(`<button class="a-btn" type="submit" data-act="save">${icon('check')} ${id ? 'บันทึก' : 'บันทึกฉบับร่าง'}</button>`);
      if (item.status !== 'published' && canPublish) a.push(`<button class="a-btn a-btn--outline" type="button" data-act="publish">${icon('globe')} ${id ? 'เผยแพร่' : 'บันทึกและเผยแพร่'}</button>`);
      if (item.status === 'published' && id) a.push(`<button class="a-btn a-btn--outline" type="button" data-act="unpublish">${icon('lock')} ซ่อน (กลับเป็นฉบับร่าง)</button>`);
    }
    if (id) a.push(`<a class="a-btn a-btn--ghost" href="content.html?id=${encodeURIComponent(id)}${item.status === 'draft' ? '&preview=1' : ''}" target="_blank" rel="noopener" data-act="view">${icon('eye')} ${item.status === 'draft' ? 'ดูตัวอย่าง' : 'ดูบนเว็บไซต์'}</a>`);
    if (id && canDelete) a.push(`<button class="a-btn a-btn--danger" type="button" data-act="delete">${icon('x')} ลบเรื่องนี้</button>`);
    if (canWrite && item.status !== 'published' && !canPublish) a.push(`<p class="a-help">บัญชีผู้แก้ไขเนื้อหาเผยแพร่เองไม่ได้ บันทึกฉบับร่างไว้ แล้วแจ้งผู้ดูแลระบบสูงสุดให้เผยแพร่</p>`);
    $('#actions').innerHTML = a.join('');
    markDirty();
  }

  function drawCopies() {
    const box = $('#copies');
    if (!(item.copies?.length > 1)) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="a-note" style="margin-bottom:12px;display:block">
      <p style="margin:0 0 6px">${icon('link')} เรื่องเดียวกันนี้อยู่ใน ${item.copies.length} หมวด:</p>
      <ul style="margin:0 0 6px;padding-left:20px">${item.copies.map((c) => `<li>${c.id === id ? `<strong>${esc(catTh[c.cat] || c.cat)}</strong> (ที่เปิดอยู่)` : `<a href="admin/item.html?id=${encodeURIComponent(c.id)}">${esc(catTh[c.cat] || c.cat)}</a>`}</li>`).join('')}</ul>
      <label class="a-switch"><input type="checkbox" id="apply-copies" checked> แก้ไขทุกหมวดพร้อมกัน</label>
      <p class="a-help" style="color:inherit">ไฟล์ให้ดาวน์โหลดใช้ร่วมกันทุกหมวดเสมอ</p></div>`;
  }

  /* ── picture ── */
  function drawPic() {
    const src = state.thumb || item.page || '';
    const fromPage = !state.thumb && item.page;
    $('#pic').innerHTML = `
      <div class="a-pic__frame">${src ? `<img src="${esc(src)}" alt="รูปประจำเรื่อง">` : `<div class="a-pic__empty">${icon('image')}<br>ยังไม่มีรูป · หน้าเว็บจะแสดงกล่องสีประจำหมวดแทน</div>`}</div>
      ${fromPage ? `<p class="a-help">ตอนนี้ใช้ภาพหน้าจดหมายข่าวที่เรื่องนี้ลงพิมพ์ อัปโหลดรูปใหม่เพื่อใช้แทนได้</p>` : ''}
      ${canWrite ? `<div class="a-drop" id="pic-drop">${icon('image')}<span>${state.thumb ? 'เปลี่ยนรูป' : 'อัปโหลดรูป'}: ลากไฟล์มาวาง หรือกดเพื่อเลือก</span><span class="a-help">${LIMITS.image.text} ไม่เกิน ${LIMITS.image.max} MB · รูปแสดงเต็มภาพตามสัดส่วนจริง ไม่ถูกตัด</span></div>
      <div class="a-progress" id="pic-progress" hidden><span></span></div>
      ${state.thumb ? `<button class="a-btn a-btn--ghost a-btn--sm" type="button" id="pic-remove">${icon('x')} เอารูปออก</button>` : ''}` : ''}`;
    if (!canWrite) return;
    dropZone($('#pic-drop'), { accept: 'image/jpeg,image/png,image/gif,image/webp', onFiles: ([file]) => {
      const bar = $('#pic-progress');
      bar.hidden = false;
      upload(file, 'image', (p) => { bar.firstElementChild.style.width = `${p * 100}%`; })
        .then((up) => { state.thumb = up.url; drawPic(); markDirty(); toast('อัปโหลดรูปแล้ว กด "บันทึก" เพื่อใช้รูปนี้'); })
        .catch((e) => { bar.hidden = true; fail(e); });
    } });
    $('#pic-remove')?.addEventListener('click', () => { state.thumb = ''; drawPic(); markDirty(); });
  }

  /* ── files to download (attachments) ── */
  function drawFiles() {
    const box = $('#files');
    if (!id) { box.innerHTML = `<p class="a-help">บันทึกเรื่องนี้ก่อน (เป็นฉบับร่างก็ได้) แล้วจึงแนบไฟล์ได้</p>`; return; }
    const list = item.attachments || [];
    box.innerHTML = `
      ${list.length ? `<ol class="a-files">${list.map((a, i) => `<li class="a-file" data-aid="${a.id}">
        <div class="a-file__row">
          <span class="a-file__name">${icon('file-text')} ไฟล์ที่ ${i + 1}
            <span class="a-file__meta">${esc((a.type || '').toUpperCase())}${a.size ? ` · ${fmtSize(a.size)}` : ''}${a.pages ? ` · ${num(a.pages)} หน้า` : ''}${a.local ? '' : ' · ไฟล์อยู่ที่เว็บเดิม'}${a.info ? ' · แผ่นพับ/เอกสารข้อมูล' : ''}</span></span>
          <a class="a-btn a-btn--ghost a-btn--sm" href="${esc(a.url)}" target="_blank" rel="noopener">${icon('external')} เปิดดูไฟล์</a>
        </div>
        <div class="a-field" style="margin:0"><label for="an-${a.id}" class="a-help">ชื่อที่ผู้เข้าชมเห็น</label>
          <input class="a-input" id="an-${a.id}" data-name value="${esc(a.name)}" maxlength="200"${canWrite ? '' : ' disabled'}></div>
        <div class="a-file__row">
          <label class="a-switch"><input type="checkbox" data-gated${a.gated ? ' checked' : ''}${canWrite ? '' : ' disabled'}> เฉพาะสมาชิก (ต้องเข้าสู่ระบบก่อนดาวน์โหลด)</label>
          ${canWrite ? `<span>
            <button class="a-btn a-btn--ghost a-btn--sm a-btn--icon" type="button" data-move="-1"${i === 0 ? ' disabled' : ''} aria-label="ย้ายขึ้น">${icon('chevron-up')}</button>
            <button class="a-btn a-btn--ghost a-btn--sm a-btn--icon" type="button" data-move="1"${i === list.length - 1 ? ' disabled' : ''} aria-label="ย้ายลง">${icon('chevron-down')}</button>
            <button class="a-btn a-btn--danger a-btn--sm" type="button" data-remove>${icon('x')} เอาออก</button></span>` : ''}
        </div></li>`).join('')}</ol>` : `<p class="a-help">ยังไม่มีไฟล์</p>`}
      ${canWrite ? `<div class="a-drop" id="file-drop" style="margin-top:12px">${icon('download')}<span>เพิ่มไฟล์: ลากมาวาง หรือกดเพื่อเลือก (เลือกได้หลายไฟล์)</span>
        <span class="a-help">${LIMITS.document.text} ไม่เกิน ${LIMITS.document.max} MB · ไฟล์ใหม่ตั้งเป็น "เฉพาะสมาชิก" ไว้ก่อน</span></div><div id="file-progress"></div>` : ''}`;
    if (!canWrite) return;
    dropZone($('#file-drop'), { accept: '.pdf,.docx,.pptx,.xlsx,.doc,.ppt,.xls', multiple: true, onFiles: addFiles });
  }

  async function addFiles(files) {
    const box = $('#file-progress');
    for (const file of files) {
      const row = document.createElement('div');
      row.style.margin = '10px 0 0';
      row.innerHTML = `<p class="a-help">${esc(file.name)}</p><div class="a-progress"><span></span></div>`;
      box.append(row);
      try {
        const up = await upload(file, 'document', (p) => { row.querySelector('.a-progress span').style.width = `${p * 100}%`; });
        const name = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || file.name;
        item = (await api(`items/${encodeURIComponent(id)}/attachments`, { method: 'POST', body: { url: up.url, name, gated: true } })).data;
        toast(`แนบไฟล์ "${file.name}" แล้ว`);
      } catch (e) { fail(e); }
      row.remove();
    }
    afterServerChange();
  }
  // attachments are saved at once (item now holds the server's newer "last saved" time, used by the next save)
  function afterServerChange() { drawFiles(); drawStatus(); }

  $('#files').addEventListener('change', async (e) => {
    const li = e.target.closest('[data-aid]');
    if (!li) return;
    const aid = li.dataset.aid;
    const body = e.target.matches('[data-gated]') ? { gated: e.target.checked } : e.target.matches('[data-name]') ? { name: e.target.value.trim() } : null;
    if (!body) return;
    try {
      item = (await api(`attachments/${aid}`, { method: 'PATCH', body })).data;
      toast(body.gated === undefined ? 'เปลี่ยนชื่อไฟล์แล้ว' : body.gated ? 'ตั้งเป็นเฉพาะสมาชิกแล้ว' : 'ตั้งให้ทุกคนดาวน์โหลดได้แล้ว');
      afterServerChange();
    } catch (err) { fail(err); drawFiles(); }
  });
  $('#files').addEventListener('click', async (e) => {
    const li = e.target.closest('[data-aid]');
    const btn = e.target.closest('button');
    if (!li || !btn) return;
    const list = item.attachments;
    const i = list.findIndex((a) => String(a.id) === li.dataset.aid);
    try {
      if (btn.matches('[data-remove]')) {
        if (!(await confirmBox({ title: 'เอาไฟล์นี้ออก?', text: `"${list[i].name}" จะไม่แสดงให้ดาวน์โหลดแล้ว (ย้อนกลับได้จากประวัติการแก้ไข)`, ok: 'เอาออก', danger: true }))) return;
        const r = await busy(btn, () => api(`attachments/${list[i].id}`, { method: 'DELETE' }));
        if (!r) return;
        item = r.data;
        toast('เอาไฟล์ออกแล้ว');
      } else if (btn.dataset.move) {
        const j = i + Number(btn.dataset.move);
        if (j < 0 || j >= list.length) return;
        const order = list.map((a) => a.id);
        [order[i], order[j]] = [order[j], order[i]];
        const r = await busy(btn, () => api(`items/${encodeURIComponent(id)}/attachments/order`, { method: 'PUT', body: { ids: order } }));
        if (!r) return;
        item = r.data;
        toast('ย้ายลำดับไฟล์แล้ว');
      } else return;
      afterServerChange();
    } catch (err) { fail(err); }
  });

  /* ── revisions ── */
  $('#rev-card').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.id === 'load-revs') {
      const revs = (await busy(btn, () => api(`items/${encodeURIComponent(id)}/revisions`))).data;
      $('#revs').innerHTML = revs.length ? `<ul class="a-revs">${revs.map((r) => `<li><span>${esc(thTime(r.saved_at))}<br><span class="a-help">${esc(r.saved_by)} · ${r.status === 'published' ? 'เผยแพร่' : 'ร่าง'} · ${num(r.words)} ตัวอักษร</span></span>
        ${canWrite ? `<button class="a-btn a-btn--outline a-btn--sm" type="button" data-rev="${r.id}">ใช้ฉบับนี้</button>` : ''}</li>`).join('')}</ul>
        <p class="a-help" style="margin-top:8px">แต่ละฉบับคือเนื้อหาก่อนการบันทึกครั้งนั้น</p>` : '<p class="a-help">ยังไม่มีฉบับก่อนหน้า</p>';
      return;
    }
    if (btn.dataset.rev) {
      if (!(await confirmBox({ title: 'ย้อนกลับไปใช้ฉบับนี้?', text: 'เนื้อหา ไฟล์แนบ และสถานะจะกลับเป็นแบบฉบับนั้น ฉบับปัจจุบันจะถูกเก็บไว้ในประวัติ ย้อนกลับมาได้อีก', ok: 'ย้อนกลับ' }))) return;
      try {
        item = (await busy(btn, () => api(`items/${encodeURIComponent(id)}/revisions/${btn.dataset.rev}/restore`, { method: 'POST' }))).data;
        fill(); toast('ย้อนกลับไปฉบับที่เลือกแล้ว');
        $('#revs').innerHTML = '<button class="a-btn a-btn--outline a-btn--sm" type="button" id="load-revs">ดูฉบับก่อนหน้า</button>';
      } catch (err) { fail(err); }
    }
  });

  /* ── save / publish / delete ── */
  async function save(status, btn) {
    clearErrors(f);
    const v = read();
    if (!v.title) { showErrors(f, { details: [{ field: 'title', message: 'กรุณากรอกชื่อเรื่อง' }] }); return; }
    if (!v.cat) { showErrors(f, { details: [{ field: 'cat', message: 'กรุณาเลือกหมวด' }] }); return; }
    await busy(btn, async () => {
      try {
        const body = id ? changes() : Object.fromEntries(FIELDS.map((k) => [k, v[k]]));
        if (body.html !== undefined) body.html = await prepareHtml(body.html, (s) => { $('#saved').textContent = s; });
        if (status && status !== item.status) body.status = status;
        if (id && !Object.keys(body).length) { toast('ไม่มีอะไรเปลี่ยน'); return; }
        if (id) {
          body.updated_at = item.updated_at;
          body.apply_to_copies = $('#apply-copies') ? $('#apply-copies').checked : true;
          item = (await api(`items/${encodeURIComponent(id)}`, { method: 'PATCH', body })).data;
        } else {
          item = (await api('items', { method: 'POST', body })).data;
          id = item.id;
          history.replaceState(null, '', `admin/item.html?id=${encodeURIComponent(id)}`);
          setTitle('แก้ไขเนื้อหา');
          refreshNav();
        }
        fill();
        toast(body.status === 'published' ? 'เผยแพร่แล้ว ผู้เข้าชมเห็นเรื่องนี้แล้ว' : body.status === 'draft' ? 'ซ่อนแล้ว เรื่องนี้กลับเป็นฉบับร่าง' : 'บันทึกแล้ว');
      } catch (e) {
        if (e.code === 'edited_elsewhere') {
          const reload = await confirmBox({ title: 'มีคนบันทึกเรื่องนี้ไปก่อนแล้ว', text: 'ถ้าโหลดฉบับล่าสุด สิ่งที่คุณแก้ไว้จะหายไป ควรคัดลอกข้อความที่แก้เก็บไว้ก่อน', ok: 'โหลดฉบับล่าสุด', cancel: 'ยังไม่โหลด' });
          if (reload) { item = (await api(`items/${encodeURIComponent(id)}`)).data; fill(); }
          return;
        }
        if (!showErrors(f, e)) fail(e);
        markDirty();
      }
    });
  }

  f.addEventListener('submit', (e) => { e.preventDefault(); save('', e.submitter || $('[data-act="save"]')); });
  $('#actions').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'publish') save('published', btn);
    else if (act === 'unpublish') {
      if (await confirmBox({ title: 'ซ่อนเรื่องนี้จากหน้าเว็บ?', text: 'เรื่องจะกลับเป็นฉบับร่าง ผู้เข้าชมจะไม่เห็นจนกว่าจะเผยแพร่อีกครั้ง', ok: 'ซ่อน' })) save('draft', btn);
    } else if (act === 'view' && dirty()) toast('หน้าที่เปิดแสดงฉบับที่บันทึกล่าสุด ยังไม่รวมสิ่งที่แก้อยู่');
    else if (act === 'delete') {
      const others = item.copies?.length > 1 ? ` (ลบเฉพาะในหมวด "${catTh[item.cat] || item.cat}" หมวดอื่นยังอยู่)` : '';
      if (!(await confirmBox({ title: 'ลบเรื่องนี้?', text: `"${item.title}" จะย้ายไปถังขยะ${others} กู้คืนได้จากเมนูถังขยะ`, ok: 'ลบ', danger: true }))) return;
      try {
        await busy(btn, () => api(`items/${encodeURIComponent(id)}`, { method: 'DELETE' }));
        saved = read(); // nothing left to lose
        toast('ย้ายไปถังขยะแล้ว');
        setTimeout(() => location.assign('admin/items.html'), 600);
      } catch (err) { fail(err); }
    }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && canWrite) { e.preventDefault(); save('', $('[data-act="save"]')); }
  });
  f.addEventListener('input', markDirty);
  f.date.addEventListener('input', showDateBE);
  guardUnsaved(dirty);

  fill();
  editor = await makeEditor(f.html, { onChange: markDirty });
  editor.value = state.html;
  if (!canWrite) editor.setReadOnly(true);
  saved.html = editor.value; // the editor may tidy the old markup a little; that is not a change by the user
  markDirty();
  if (!id) f.title.focus();
});
