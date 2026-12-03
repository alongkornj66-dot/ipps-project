// Inbox (REQ-ADM-01): messages from "ติดต่อเรา" and answers of the satisfaction survey.
// A contact message is marked read when opened; staff answer by e-mail and mark it done. ?id= opens one message.
import { boot, api, esc, icon, num, thTime, ago, busy, toast, fail, confirmBox, pager, params, refreshBadges, $ } from '../admin.js';

const STATUS = { new: '<span class="a-chip a-chip--draft">ใหม่</span>', read: '<span class="a-chip a-chip--editor">อ่านแล้ว</span>', done: '<span class="a-chip a-chip--published">จัดการแล้ว</span>' };

boot({ title: 'กล่องข้อความ', perm: 'messages.read' }, async ({ main }) => {
  const state = { kind: params().get('kind') === 'survey' ? 'survey' : 'contact', status: params().get('status') || '', q: '', page: 1 };
  let openId = Number(params().get('id')) || 0;
  main.innerHTML = `
    <div class="a-tabs" role="group" aria-label="ประเภท" id="kinds"></div>
    <div class="a-toolbar">
      <div class="a-field a-field--grow"><label for="q">ค้นหา</label><input class="a-input" id="q" type="search" placeholder="ชื่อ อีเมล เรื่อง หรือข้อความ"></div>
      <div class="a-field"><label for="status">สถานะ</label><select class="a-select" id="status"><option value="">ทั้งหมด</option><option value="new">ใหม่</option><option value="read">อ่านแล้ว</option><option value="done">จัดการแล้ว</option></select></div>
    </div>
    <div id="survey"></div>
    <div class="a-split">
      <div><div id="list"></div><div id="pager"></div></div>
      <section class="a-card a-split__side" id="detail" hidden></section>
    </div>`;
  $('#status').value = state.status;

  let ticket = 0;
  async function load() {
    const mine = ++ticket;
    history.replaceState(null, '', `admin/messages.html?${new URLSearchParams(Object.entries({ kind: state.kind === 'survey' ? 'survey' : '', status: state.status, id: openId || '' }).filter(([, v]) => v))}`);
    $('#list').innerHTML = '<div class="a-skel" style="height:3rem"></div><div class="a-skel" style="height:3rem;margin-top:8px"></div>';
    const r = await api('messages', { query: { ...state, per_page: 25 } });
    if (mine !== ticket) return;
    const u = r.meta.unread || {};
    $('#kinds').innerHTML = [['contact', 'ข้อความติดต่อ', u.contact], ['survey', 'แบบประเมินความพึงพอใจ', 0]]
      .map(([k, t, n]) => `<button type="button" data-kind="${k}" aria-pressed="${k === state.kind}">${t}${n ? ` (ใหม่ ${num(n)})` : ''}</button>`).join('');
    $('#survey').innerHTML = state.kind === 'survey' && r.meta.survey?.length ? surveySummary(r.meta.survey) : '';
    $('#list').innerHTML = r.data.length ? `<ul class="a-inbox">${r.data.map((m) => state.kind === 'contact' ? `
      <li${m.id === openId ? ' aria-current="true"' : ''}><button type="button" data-open="${m.id}" class="${m.status === 'new' ? 'is-new' : ''}">
        <span class="a-inbox__top"><strong>${esc(m.name)}</strong><span class="a-help">${esc(ago(m.at))}</span></span>
        <span class="a-inbox__subject">${m.status === 'new' ? '<span class="a-dot" aria-label="ใหม่"></span>' : ''}${esc(m.subject)}</span>
        <span class="a-help a-inbox__body">${esc(m.body.slice(0, 140))}</span></button></li>` : `
      <li><div class="a-inbox__survey">
        <span class="a-inbox__top"><strong>${esc(m.subject || 'ไม่ระบุ')}</strong><span class="a-help">${esc(thTime(m.at))}</span></span>
        <span class="a-help">${(m.data.answers || []).map((a) => `${esc(a.q)} <strong>${a.score}</strong>/5`).join(' · ')}</span>
        ${m.body ? `<span>${esc(m.body)}</span>` : ''}
        <span><button class="a-btn a-btn--ghost a-btn--sm" type="button" data-del="${m.id}">${icon('x')} ลบ</button></span></div></li>`).join('')}</ul>`
      : `<p class="a-card a-empty">${icon('mail')} ${state.q || state.status ? 'ไม่พบข้อความที่ตรงกับการค้นหา' : 'ยังไม่มีข้อความ'}</p>`;
    $('#pager').replaceChildren(pager(r.meta, (p) => { state.page = p; load().catch(fail); }));
  }

  // average score per question: one bar each, the number written next to it (the bar only repeats it)
  const surveySummary = (rows) => `<section class="a-card" style="margin-bottom:18px" aria-labelledby="h-avg">
    <h2 id="h-avg">คะแนนเฉลี่ย (เต็ม 5)</h2>
    <ul class="a-bars">${rows.map((s) => `<li><span>${esc(s.q)}</span><span class="a-bars__track" aria-hidden="true"><span style="width:${(s.average / 5) * 100}%"></span></span>
      <span class="num">${s.average.toFixed(2)}</span></li>`).join('')}</ul>
    <p class="a-help" style="margin-top:10px">จากผู้ตอบ ${num(Math.max(...rows.map((s) => s.answers)))} คน</p></section>`;

  async function openMessage(id) {
    openId = id;
    const box = $('#detail');
    box.hidden = false;
    box.innerHTML = '<div class="a-skel" style="height:2rem"></div>';
    let m;
    try { m = (await api(`messages/${id}`)).data; } catch (e) { box.innerHTML = `<p class="a-alert" role="alert">${esc(e.message)}</p>`; return; }
    refreshBadges();
    const reply = `mailto:${m.email}?subject=${encodeURIComponent(`ตอบกลับ: ${m.subject}`)}&body=${encodeURIComponent(`\n\n---- ข้อความเดิม (${thTime(m.at)}) ----\n${m.body}`)}`;
    box.innerHTML = `
      <div class="a-file__row" style="align-items:flex-start"><h2 style="margin:0" tabindex="-1">${esc(m.subject)}</h2>
        <button class="a-btn a-btn--ghost a-btn--sm a-btn--icon" type="button" data-close aria-label="ปิดข้อความ">${icon('x')}</button></div>
      <p style="margin:6px 0 12px">${STATUS[m.status]} <span class="a-help" style="display:inline">${esc(thTime(m.at))}</span></p>
      <dl class="a-dl"><dt>จาก</dt><dd>${esc(m.name)}</dd><dt>อีเมล</dt><dd><a href="mailto:${esc(m.email)}">${esc(m.email)}</a></dd>
        ${m.phone ? `<dt>โทรศัพท์</dt><dd><a href="tel:${esc(m.phone)}">${esc(m.phone)}</a></dd>` : ''}
        ${m.member_id ? `<dt>สมาชิก</dt><dd><a href="admin/members.html?id=${m.member_id}">ดูข้อมูลสมาชิก</a></dd>` : ''}</dl>
      <div class="a-message">${esc(m.body)}</div>
      <div class="a-actions">
        <a class="a-btn" href="${esc(reply)}">${icon('mail')} ตอบทางอีเมล</a>
        ${m.status !== 'done' ? `<button class="a-btn a-btn--outline" type="button" data-status="done">${icon('check')} จัดการแล้ว</button>` : `<button class="a-btn a-btn--outline" type="button" data-status="new">ทำเป็นข้อความใหม่</button>`}
        <button class="a-btn a-btn--danger" type="button" data-del="${m.id}">${icon('x')} ลบ</button>
      </div>`;
    box.querySelector('h2').focus();
    box.querySelector('[data-close]').addEventListener('click', () => { box.hidden = true; openId = 0; load().catch(fail); });
    box.querySelector('[data-status]')?.addEventListener('click', async (e) => {
      try {
        await busy(e.currentTarget, () => api(`messages/${m.id}`, { method: 'PATCH', body: { status: e.currentTarget.dataset.status } }));
        toast('เปลี่ยนสถานะแล้ว'); refreshBadges(); await openMessage(m.id); await load();
      } catch (err) { fail(err); }
    });
    await load();
  }

  async function remove(id) {
    if (!(await confirmBox({ title: 'ลบข้อความนี้?', text: 'ลบถาวร กู้คืนไม่ได้', ok: 'ลบ', danger: true }))) return;
    try {
      await api(`messages/${id}`, { method: 'DELETE' });
      toast('ลบข้อความแล้ว');
      if (openId === id) { $('#detail').hidden = true; openId = 0; }
      refreshBadges(); await load();
    } catch (e) { fail(e); }
  }

  main.addEventListener('click', (e) => {
    const k = e.target.closest('[data-kind]');
    if (k) { state.kind = k.dataset.kind; state.page = 1; openId = 0; $('#detail').hidden = true; load().catch(fail); return; }
    const o = e.target.closest('[data-open]');
    if (o) { openMessage(Number(o.dataset.open)); return; }
    const d = e.target.closest('[data-del]');
    if (d) remove(Number(d.dataset.del));
  });
  $('#status').addEventListener('change', (e) => { state.status = e.target.value; state.page = 1; load().catch(fail); });
  let t;
  $('#q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); state.page = 1; load().catch(fail); }, 300); });
  await load();
  if (openId && state.kind === 'contact') await openMessage(openId);
});
