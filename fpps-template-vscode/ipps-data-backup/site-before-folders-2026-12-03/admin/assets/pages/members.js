// Website members (REQ-MEM-01): list, search, one member's details and download history, suspend / allow again,
// confirm by hand, send the confirmation e-mail again, delete. ?id= opens one member.
import { boot, api, esc, icon, num, thTime, busy, toast, fail, confirmBox, pager, params, refreshBadges, $ } from '../admin.js';

const STATUS = {
  active: '<span class="a-chip a-chip--published">ใช้งานได้</span>',
  pending: '<span class="a-chip a-chip--draft">รอยืนยันอีเมล</span>',
  suspended: '<span class="a-chip a-chip--suspended">ระงับ</span>',
};

boot({ title: 'สมาชิก', perm: 'members.manage' }, async ({ main }) => {
  const state = { q: params().get('q') || '', status: params().get('status') || '', page: 1 };
  let openId = Number(params().get('id')) || 0;
  main.innerHTML = `
    <div class="a-toolbar">
      <div class="a-field a-field--grow"><label for="q">ค้นหาสมาชิก</label><input class="a-input" id="q" type="search" placeholder="ชื่อ นามสกุล อีเมล หรือหน่วยงาน" value="${esc(state.q)}"></div>
    </div>
    <div class="a-tabs" role="group" aria-label="สถานะ" id="tabs"></div>
    <div class="a-split">
      <div>
        <p class="sr-only" id="note" aria-live="polite"></p>
        <div class="a-table-wrap"><table class="a-table"><caption class="sr-only">รายชื่อสมาชิก</caption>
          <thead><tr><th scope="col">สมาชิก</th><th scope="col" class="opt">หน่วยงาน / อาชีพ</th><th scope="col" class="opt">สมัครเมื่อ</th><th scope="col">สถานะ</th><th scope="col" class="num">ดาวน์โหลด</th></tr></thead>
          <tbody id="rows"></tbody></table></div>
        <div id="pager"></div>
      </div>
      <section class="a-card a-split__side" id="detail" aria-live="polite" hidden></section>
    </div>`;

  let ticket = 0;
  async function load() {
    const mine = ++ticket;
    history.replaceState(null, '', `admin/members.html?${new URLSearchParams(Object.entries({ ...state, id: openId || '' }).filter(([k, v]) => v && !(k === 'page' && v === 1)))}`);
    $('#rows').innerHTML = `<tr><td colspan="5">${'<div class="a-skel" style="margin:10px 0"></div>'.repeat(4)}</td></tr>`;
    const r = await api('members', { query: { q: state.q, status: state.status, page: state.page, per_page: 25 } });
    if (mine !== ticket) return;
    const c = r.meta.counts || {};
    const all = (c.active || 0) + (c.pending || 0) + (c.suspended || 0);
    $('#tabs').innerHTML = [['', `ทั้งหมด (${num(all)})`], ['active', `ใช้งานได้ (${num(c.active)})`], ['pending', `รอยืนยันอีเมล (${num(c.pending)})`], ['suspended', `ระงับ (${num(c.suspended)})`]]
      .map(([s, t]) => `<button type="button" data-status="${s}" aria-pressed="${s === state.status}">${t}</button>`).join('');
    $('#note').textContent = `พบ ${num(r.meta.total)} คน`;
    $('#rows').innerHTML = r.data.length ? r.data.map((m) => `<tr data-id="${m.id}"${m.id === openId ? ' aria-current="true"' : ''}>
      <td><button class="a-linkbtn" type="button" data-open="${m.id}">${esc(`${m.first_name} ${m.last_name}`.trim() || m.email)}</button><br><span class="a-help">${esc(m.email)}</span></td>
      <td class="opt">${esc(m.org)}<br><span class="a-help">${esc(m.occupation)}</span></td>
      <td class="nowrap opt">${esc(thTime(m.created_at))}</td>
      <td>${STATUS[m.status] || esc(m.status)}</td>
      <td class="num">${num(m.downloads)}</td></tr>`).join('')
      : `<tr><td colspan="5" class="a-empty">${icon('users')} ${state.q || state.status ? 'ไม่พบสมาชิกที่ตรงกับการค้นหา' : 'ยังไม่มีสมาชิก'}</td></tr>`;
    $('#pager').replaceChildren(pager(r.meta, (p) => { state.page = p; load().catch(fail); }));
  }

  async function openMember(id) {
    openId = id;
    const box = $('#detail');
    box.hidden = false;
    box.innerHTML = '<div class="a-skel" style="height:2rem"></div><div class="a-skel" style="margin-top:12px"></div><div class="a-skel" style="margin-top:12px"></div>';
    document.querySelectorAll('#rows tr').forEach((tr) => tr.toggleAttribute('aria-current', Number(tr.dataset.id) === id));
    history.replaceState(null, '', `admin/members.html?${new URLSearchParams(Object.entries({ ...state, id }).filter(([k, v]) => v && !(k === 'page' && v === 1)))}`);
    let m;
    try { m = (await api(`members/${id}`)).data; } catch (e) { box.innerHTML = `<p class="a-alert" role="alert">${esc(e.message)}</p>`; return; }
    box.innerHTML = `
      <div class="a-file__row" style="align-items:flex-start"><h2 style="margin:0">${esc(`${m.first_name} ${m.last_name}`.trim())}</h2>
        <button class="a-btn a-btn--ghost a-btn--sm a-btn--icon" type="button" data-close aria-label="ปิดรายละเอียด">${icon('x')}</button></div>
      <p style="margin:6px 0 14px">${STATUS[m.status]}</p>
      <dl class="a-dl">
        <dt>อีเมล</dt><dd><a href="mailto:${esc(m.email)}">${esc(m.email)}</a></dd>
        <dt>หน่วยงาน</dt><dd>${esc(m.org) || '–'}</dd><dt>อาชีพ</dt><dd>${esc(m.occupation) || '–'}</dd>
        <dt>โทรศัพท์</dt><dd>${m.phone ? `<a href="tel:${esc(m.phone)}">${esc(m.phone)}</a>` : '–'}</dd><dt>จังหวัด</dt><dd>${esc(m.province) || '–'}</dd>
        <dt>รับข่าวสาร</dt><dd>${m.wants_news ? 'รับ' : 'ไม่รับ'}</dd>
        <dt>สมัครเมื่อ</dt><dd>${esc(thTime(m.created_at))}</dd><dt>ยืนยันอีเมล</dt><dd>${m.verified_at ? esc(thTime(m.verified_at)) : 'ยังไม่ยืนยัน'}</dd>
        <dt>เข้าระบบล่าสุด</dt><dd>${m.last_login_at ? esc(thTime(m.last_login_at)) : '–'}</dd>
      </dl>
      <div class="a-actions" style="margin:16px 0">
        ${m.status === 'pending' ? `<button class="a-btn a-btn--outline a-btn--sm" type="button" data-act="resend">${icon('mail')} ส่งอีเมลยืนยันอีกครั้ง</button>
          <button class="a-btn a-btn--outline a-btn--sm" type="button" data-act="active">${icon('check')} ยืนยันให้</button>` : ''}
        ${m.status === 'active' ? `<button class="a-btn a-btn--outline a-btn--sm" type="button" data-act="suspended">${icon('lock')} ระงับ</button>` : ''}
        ${m.status === 'suspended' ? `<button class="a-btn a-btn--outline a-btn--sm" type="button" data-act="active">${icon('check')} เปิดใช้งาน</button>` : ''}
        <button class="a-btn a-btn--danger a-btn--sm" type="button" data-act="delete">${icon('x')} ลบสมาชิก</button>
      </div>
      <h3 style="font-size:1rem">ประวัติการดาวน์โหลด (${num(m.downloads_total)} ครั้ง)</h3>
      ${m.downloads.length ? `<ul class="a-revs">${m.downloads.map((d) => `<li><span>${d.item_id ? `<a href="content.html?id=${encodeURIComponent(d.item_id)}" target="_blank" rel="noopener">${esc(d.title)}</a>` : esc(d.title)}
        <br><span class="a-help">${esc(thTime(d.at))}</span></span></li>`).join('')}</ul>${m.downloads_total > m.downloads.length ? `<p class="a-help">แสดง ${num(m.downloads.length)} ครั้งล่าสุด</p>` : ''}`
        : '<p class="a-help">ยังไม่เคยดาวน์โหลด</p>'}`;
    box.querySelector('[data-close]').addEventListener('click', () => { box.hidden = true; openId = 0; document.querySelectorAll('#rows tr').forEach((tr) => tr.removeAttribute('aria-current')); load().catch(fail); });
    box.querySelector('.a-actions').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      try {
        if (act === 'resend') { const r = await busy(btn, () => api(`members/${m.id}/resend`, { method: 'POST' })); if (r) toast(r.data.mail === 'failed' ? 'ส่งอีเมลไม่สำเร็จ ดูเมนู "อีเมลจากระบบ"' : 'ส่งอีเมลยืนยันอีกครั้งแล้ว', { error: r.data.mail === 'failed' }); return; }
        if (act === 'suspended' && !(await confirmBox({ title: `ระงับ ${m.email}?`, text: 'สมาชิกจะถูกออกจากระบบทันที เข้าสู่ระบบและดาวน์โหลดไฟล์สำหรับสมาชิกไม่ได้ จนกว่าจะเปิดใช้งานอีกครั้ง', ok: 'ระงับ', danger: true }))) return;
        if (act === 'delete') {
          if (!(await confirmBox({ title: `ลบสมาชิก ${m.email}?`, text: 'ลบข้อมูลส่วนตัวของสมาชิกออกถาวร กู้คืนไม่ได้ (จำนวนการดาวน์โหลดในรายงานยังนับอยู่ แต่ไม่มีชื่อ)', ok: 'ลบถาวร', danger: true }))) return;
          await busy(btn, () => api(`members/${m.id}`, { method: 'DELETE' }));
          toast('ลบสมาชิกแล้ว'); $('#detail').hidden = true; openId = 0;
        } else {
          await busy(btn, () => api(`members/${m.id}`, { method: 'PATCH', body: { status: act } }));
          toast(act === 'suspended' ? 'ระงับสมาชิกแล้ว' : 'เปิดใช้งานแล้ว');
          await openMember(m.id);
        }
        refreshBadges();
        await load();
      } catch (err) { fail(err); }
    });
    box.querySelector('h2').setAttribute('tabindex', '-1');
    if (window.matchMedia('(max-width: 1100px)').matches) box.scrollIntoView({ behavior: 'smooth' });
  }

  $('#rows').addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openMember(Number(b.dataset.open)); });
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-status]'); if (b) { state.status = b.dataset.status; state.page = 1; load().catch(fail); } });
  let t;
  $('#q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); state.page = 1; load().catch(fail); }, 300); });
  await load();
  if (openId) await openMember(openId);
});
