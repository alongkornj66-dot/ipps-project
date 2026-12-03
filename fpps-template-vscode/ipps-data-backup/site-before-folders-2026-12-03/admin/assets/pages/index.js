// Overview: how much content there is, what needs attention (drafts) and the latest changes.
// The full report dashboard (members, downloads) comes with phase 3 (REQ-RPT-01).
import { boot, api, esc, icon, num, ago, can, ACTION_TH, targetLink } from '../admin.js';

boot({ title: 'ภาพรวม', perm: 'content.read' }, async ({ me, main }) => {
  main.innerHTML = '<div class="a-stats">' + '<div class="a-stat"><div class="a-skel" style="width:60%"></div><div class="a-skel" style="height:2rem;margin-top:10px"></div></div>'.repeat(4) + '</div>';
  const d = (await api('overview')).data;
  const max = Math.max(1, ...d.sections.map((s) => s.n));
  main.innerHTML = `
    <p style="margin:0 0 18px">สวัสดีคุณ${esc(me.first_name || '')} · วันนี้มีอะไรให้ทำ ดูได้จากหน้านี้</p>
    <div class="a-stats">
      <div class="a-stat"><div class="a-stat__label">เนื้อหาที่เผยแพร่แล้ว</div><div class="a-stat__value">${num(d.items.published)}</div><div class="a-stat__note">เรื่อง (นับทุกหมวด)</div></div>
      <a class="a-stat" href="admin/items.html?status=draft" style="text-decoration:none"><div class="a-stat__label">ฉบับร่าง</div><div class="a-stat__value">${num(d.items.drafts)}</div><div class="a-stat__note">ยังไม่แสดงบนเว็บ ${d.items.drafts ? '· กดเพื่อดู' : ''}</div></a>
      <div class="a-stat"><div class="a-stat__label">ไฟล์ให้ดาวน์โหลด</div><div class="a-stat__value">${num(d.files)}</div><div class="a-stat__note">เฉพาะสมาชิก ${num(d.members_only_files)} ไฟล์</div></div>
      <div class="a-stat"><div class="a-stat__label">ผู้ดูแลระบบที่ใช้งานอยู่</div><div class="a-stat__value">${num(d.staff)}</div><div class="a-stat__note">บัญชี</div></div>
    </div>
    ${d.people ? `<div class="a-stats">
      <a class="a-stat" href="admin/members.html" style="text-decoration:none"><div class="a-stat__label">สมาชิกเว็บไซต์</div><div class="a-stat__value">${num(d.people.members)}</div><div class="a-stat__note">ใหม่ ${num(d.people.new_members_30)} คนใน 30 วัน</div></a>
      <a class="a-stat" href="admin/reports.html?range=30" style="text-decoration:none"><div class="a-stat__label">ดาวน์โหลด 30 วัน</div><div class="a-stat__value">${num(d.people.downloads_30)}</div><div class="a-stat__note">ครั้ง · ดูรายงานเต็ม</div></a>
      <a class="a-stat" href="admin/messages.html" style="text-decoration:none"><div class="a-stat__label">ข้อความติดต่อใหม่</div><div class="a-stat__value">${num(d.people.new_messages)}</div><div class="a-stat__note">ยังไม่ได้เปิดอ่าน</div></a>
    </div>` : ''}
    <div class="a-actions" style="margin-bottom:22px;max-width:640px">
      ${can(me, 'content.write') ? `<a class="a-btn" href="admin/item.html">${icon('edit')} เพิ่มเนื้อหาใหม่</a>` : ''}
      <a class="a-btn a-btn--outline" href="admin/items.html">${icon('list')} ดูเนื้อหาทั้งหมด</a>
      <a class="a-btn a-btn--outline" href="index.html" target="_blank" rel="noopener">${icon('external')} เปิดหน้าเว็บไซต์</a>
    </div>
    <div class="a-row" style="gap:20px;align-items:start">
      <section class="a-card" aria-labelledby="h-sec">
        <h2 id="h-sec">เนื้อหาที่เผยแพร่ แยกตามส่วนของเว็บ</h2>
        <ul class="a-bars">
          ${d.sections.map((s) => `<li><a href="admin/items.html?section=${encodeURIComponent(s.slug)}">${esc(s.th)}</a>
            <span class="a-bars__track" aria-hidden="true"><span style="width:${(s.n / max) * 100}%"></span></span><span class="num">${num(s.n)}</span></li>`).join('')}
        </ul>
      </section>
      <section class="a-card" aria-labelledby="h-recent">
        <h2 id="h-recent">แก้ไขล่าสุด</h2>
        ${d.recent.length ? `<ul class="a-feed">${d.recent.map((r) => `<li>
          <span class="a-feed__what">${esc(ACTION_TH[r.action] || r.action)} · ${targetLink(r.action, r.target, r.title)}</span>
          <span class="a-feed__who">${esc(r.first_name || r.email || 'ระบบ')} · <time datetime="${esc(r.at)}">${esc(ago(r.at))}</time></span></li>`).join('')}</ul>`
          : `<p class="a-empty">ยังไม่มีการแก้ไขเนื้อหา</p>`}
      </section>
    </div>`;
});
