// Videos on the site: a YouTube clip, or the institute's own MP4 (plays everywhere, also in VS Code's browser).
import { boot, api, esc, icon, busy, toast, fail, confirmBox, showErrors, clearErrors, upload, dropZone, LIMITS, $ } from '../admin.js';

// "https://youtu.be/ID", "https://www.youtube.com/watch?v=ID", ".../embed/ID", ".../shorts/ID" or just ID → ID
export function youtubeId(text) {
  const s = String(text || '').trim();
  if (/^[\w-]{6,20}$/.test(s)) return s;
  try {
    const u = new URL(s);
    if (/youtu\.be$/.test(u.hostname)) return u.pathname.slice(1).split('/')[0];
    if (u.searchParams.get('v')) return u.searchParams.get('v');
    const m = u.pathname.match(/\/(embed|shorts|live|v)\/([\w-]{6,20})/);
    if (m) return m[2];
  } catch { /* not an address */ }
  return s;
}

boot({ title: 'วิดีโอ', perm: 'videos.write' }, async ({ main }) => {
  let list = [];
  main.innerHTML = `
    <p class="a-note" style="margin-bottom:18px">${icon('info')} <span>ใส่ลิงก์ YouTube หรืออัปโหลดไฟล์วิดีโอของสถาบัน (MP4 แบบ H.264) ถ้ามีไฟล์ เว็บจะเล่นไฟล์นั้นแทน YouTube และยังมีปุ่ม "ดูบน YouTube" ให้ด้วย</span></p>
    <div class="a-row" style="gap:20px;align-items:start">
      <section class="a-card" aria-labelledby="h-list"><h2 id="h-list">วิดีโอบนเว็บไซต์</h2><div id="list"></div></section>
      <section class="a-card" aria-labelledby="h-form"><h2 id="h-form">เพิ่มวิดีโอ</h2>
        <form id="f" novalidate>
          <input type="hidden" name="id">
          <div class="a-field"><label for="title">ชื่อวิดีโอ <span class="req" aria-hidden="true">*</span></label><input class="a-input" id="title" name="title" maxlength="300" required></div>
          <div class="a-field"><label for="youtube_id">ลิงก์หรือรหัสคลิป YouTube</label>
            <input class="a-input" id="youtube_id" name="youtube_id" placeholder="https://www.youtube.com/watch?v=…" aria-describedby="yt-help">
            <p class="a-help" id="yt-help">วางลิงก์จากแถบที่อยู่ของ YouTube ได้เลย</p></div>
          <div class="a-field"><span class="a-label">ไฟล์วิดีโอของสถาบัน (ถ้ามี)</span>
            <input type="hidden" name="file">
            <div id="file-now" class="a-help"></div>
            <div class="a-drop" id="drop">${icon('video')}<span>ลากไฟล์มาวาง หรือกดเพื่อเลือก</span><span class="a-help">${LIMITS.video.text} ไม่เกิน 1 GB</span></div>
            <div class="a-progress" id="progress" hidden><span></span></div></div>
          <div class="a-actions"><button class="a-btn" type="submit">${icon('check')} <span id="submit-text">เพิ่มวิดีโอ</span></button>
            <button class="a-btn a-btn--ghost" type="button" id="cancel" hidden>ยกเลิกการแก้ไข</button></div>
        </form></section>
    </div>`;
  const f = $('#f');

  async function load() {
    list = (await api('videos')).data;
    $('#list').innerHTML = list.length ? `<ol class="a-files">${list.map((v, i) => `<li class="a-file" data-id="${v.id}">
      <div class="a-video-row">
        ${v.thumb ? `<img src="${esc(v.thumb)}" alt="" loading="lazy" width="120" height="90">` : `<span class="a-thumb__none">${icon('video')}</span>`}
        <div><strong class="a-file__name">${esc(v.title)}</strong>
          <span class="a-file__meta">${v.youtube_id ? `YouTube: <a href="https://www.youtube.com/watch?v=${encodeURIComponent(v.youtube_id)}" target="_blank" rel="noopener">${esc(v.youtube_id)}</a>` : ''}${v.youtube_id && v.file ? ' · ' : ''}${v.file ? `ไฟล์: <a href="${esc(v.file)}" target="_blank" rel="noopener">${esc(v.file.split('/').pop())}</a>` : ''}</span></div>
      </div>
      <div class="a-file__row"><span>
        <button class="a-btn a-btn--ghost a-btn--sm a-btn--icon" type="button" data-move="-1"${i === 0 ? ' disabled' : ''} aria-label="ย้ายขึ้น">${icon('chevron-up')}</button>
        <button class="a-btn a-btn--ghost a-btn--sm a-btn--icon" type="button" data-move="1"${i === list.length - 1 ? ' disabled' : ''} aria-label="ย้ายลง">${icon('chevron-down')}</button></span>
        <span><button class="a-btn a-btn--outline a-btn--sm" type="button" data-edit>${icon('edit')} แก้ไข</button>
        <button class="a-btn a-btn--danger a-btn--sm" type="button" data-remove>${icon('x')} ลบ</button></span></div></li>`).join('')}</ol>`
      : '<p class="a-empty">ยังไม่มีวิดีโอ</p>';
  }

  function edit(v) {
    clearErrors(f);
    f.id.value = v?.id || ''; f.title.value = v?.title || ''; f.youtube_id.value = v?.youtube_id || ''; f.file.value = v?.file || '';
    $('#h-form').textContent = v ? 'แก้ไขวิดีโอ' : 'เพิ่มวิดีโอ';
    $('#submit-text').textContent = v ? 'บันทึก' : 'เพิ่มวิดีโอ';
    $('#cancel').hidden = !v;
    showFile();
    if (v) f.title.focus();
  }
  function showFile() {
    $('#file-now').innerHTML = f.file.value ? `${icon('video')} ${esc(f.file.value.split('/').pop())} <button class="a-btn a-btn--ghost a-btn--sm" type="button" id="file-x">${icon('x')} เอาไฟล์ออก</button>` : '';
    $('#file-x')?.addEventListener('click', () => { f.file.value = ''; showFile(); });
  }

  dropZone($('#drop'), { accept: 'video/mp4,video/webm', onFiles: ([file]) => {
    const bar = $('#progress');
    bar.hidden = false;
    upload(file, 'video', (p) => { bar.firstElementChild.style.width = `${p * 100}%`; })
      .then((up) => { f.file.value = up.url; showFile(); toast('อัปโหลดวิดีโอแล้ว กดบันทึกเพื่อใช้ไฟล์นี้'); if (!f.title.value) f.title.value = file.name.replace(/\.[^.]+$/, ''); })
      .catch(fail).finally(() => { bar.hidden = true; bar.firstElementChild.style.width = '0'; });
  } });

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors(f);
    const body = { title: f.title.value.trim(), youtube_id: youtubeId(f.youtube_id.value), file: f.file.value };
    busy(f.querySelector('[type=submit]'), async () => {
      try {
        if (f.id.value) await api(`videos/${f.id.value}`, { method: 'PATCH', body });
        else await api('videos', { method: 'POST', body });
        toast(f.id.value ? 'บันทึกแล้ว' : 'เพิ่มวิดีโอแล้ว');
        edit(null); await load();
      } catch (err) { if (!showErrors(f, err)) fail(err); }
    });
  });
  $('#cancel').addEventListener('click', () => edit(null));

  $('#list').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    const li = e.target.closest('[data-id]');
    if (!btn || !li) return;
    const i = list.findIndex((v) => String(v.id) === li.dataset.id);
    const v = list[i];
    try {
      if (btn.matches('[data-edit]')) edit(v);
      else if (btn.matches('[data-remove]')) {
        if (!(await confirmBox({ title: 'ลบวิดีโอนี้?', text: `"${v.title}" จะไม่แสดงบนเว็บอีก`, ok: 'ลบ', danger: true }))) return;
        await busy(btn, () => api(`videos/${v.id}`, { method: 'DELETE' }));
        toast('ลบวิดีโอแล้ว'); if (String(f.id.value) === String(v.id)) edit(null); await load();
      } else if (btn.dataset.move) {
        const j = i + Number(btn.dataset.move);
        const order = list.map((x) => x.id);
        [order[i], order[j]] = [order[j], order[i]];
        await busy(btn, async () => { for (const [pos, vid] of order.entries()) await api(`videos/${vid}`, { method: 'PATCH', body: { sort: pos } }); });
        await load();
      }
    } catch (err) { fail(err); }
  });

  edit(null);
  await load();
});
