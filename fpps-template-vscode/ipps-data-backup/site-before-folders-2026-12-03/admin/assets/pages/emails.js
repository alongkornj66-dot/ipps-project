// E-mail of the site: is a mail server set, send a test, and the log of every e-mail (confirm address, new password …).
// The mail server is set on the server computer (environment variables), not here: passwords never go through a web page.
import { boot, api, esc, icon, thTime, busy, toast, fail, showErrors, clearErrors, pager, $ } from '../admin.js';

const KIND = { verify: 'ยืนยันอีเมลสมาชิก', reset: 'ตั้งรหัสผ่านใหม่', test: 'ทดสอบ', notify: 'แจ้งข้อความใหม่' };
const STATUS = { sent: '<span class="a-chip a-chip--published">ส่งแล้ว</span>', saved: '<span class="a-chip a-chip--editor">เก็บในเครื่อง</span>', failed: '<span class="a-chip a-chip--suspended">ส่งไม่สำเร็จ</span>' };

boot({ title: 'อีเมลจากระบบ', perm: 'admins.manage' }, async ({ me, main }) => {
  main.innerHTML = `<div class="a-row" style="gap:20px;align-items:start;margin-bottom:20px">
      <section class="a-card" id="settings" aria-labelledby="h-set"><h2 id="h-set">การตั้งค่า</h2><div class="a-skel"></div></section>
      <section class="a-card" aria-labelledby="h-test"><h2 id="h-test">${icon('mail')} ส่งอีเมลทดสอบ</h2>
        <form id="f" novalidate><div class="a-field"><label for="to">ส่งไปที่</label><input class="a-input" id="to" name="to" type="email" value="${esc(me.email)}" required></div>
          <button class="a-btn" type="submit">${icon('mail')} ส่งอีเมลทดสอบ</button><p class="a-help" id="result" aria-live="polite" style="margin-top:10px"></p></form></section>
    </div>
    <section aria-labelledby="h-log"><h2 id="h-log" style="font-size:1.12rem">อีเมลที่ระบบส่ง (ล่าสุดก่อน)</h2>
      <div class="a-table-wrap"><table class="a-table"><caption class="sr-only">อีเมลที่ระบบส่ง</caption>
        <thead><tr><th scope="col">เวลา</th><th scope="col">ถึง</th><th scope="col">เรื่อง</th><th scope="col">ประเภท</th><th scope="col">ผล</th></tr></thead>
        <tbody id="rows"></tbody></table></div><div id="pager"></div></section>`;

  async function load(page = 1) {
    const r = await api('emails', { query: { page, per_page: 50 } });
    const s = r.meta.settings;
    $('#settings').innerHTML = `<h2 id="h-set">การตั้งค่า</h2>
      ${s.configured ? `<p class="a-note" style="margin-bottom:12px">${icon('check-circle')} <span>ตั้งค่าเซิร์ฟเวอร์อีเมลแล้ว ระบบส่งอีเมลจริง</span></p>`
        : `<p class="a-note a-note--warn" style="margin-bottom:12px">${icon('alert')} <span>ยังไม่ได้ตั้งค่าเซิร์ฟเวอร์อีเมล อีเมลทุกฉบับจึงยังไม่ถูกส่ง แต่เก็บไว้ในโฟลเดอร์ <code>${esc(s.outbox)}</code> บนเครื่องเซิร์ฟเวอร์ (เปิดดูด้วยโปรแกรมอีเมลได้)</span></p>`}
      <dl class="a-dl">
        <dt>เซิร์ฟเวอร์อีเมล</dt><dd>${s.host ? `${esc(s.host)}:${s.port} ${s.secure ? '(TLS)' : '(STARTTLS)'}` : 'ยังไม่ได้ตั้ง'}</dd>
        <dt>ผู้ใช้</dt><dd>${esc(s.user) || '–'}</dd><dt>ส่งในนาม</dt><dd>${esc(s.from)}</dd>
        <dt>ที่อยู่เว็บในลิงก์</dt><dd>${esc(s.site_url) || 'ตามที่อยู่ที่เปิดอยู่ (ตอนพัฒนา)'}</dd>
        <dt>แจ้งข้อความใหม่ไปที่</dt><dd>${esc(s.notify) || 'ไม่แจ้ง'}</dd>
      </dl>
      <details style="margin-top:14px"><summary>วิธีตั้งค่า (สำหรับผู้ดูแลเซิร์ฟเวอร์)</summary>
        <p class="a-help" style="margin-top:8px">ตั้งค่าเหล่านี้บนเครื่องเซิร์ฟเวอร์ก่อนเปิดเว็บ แล้วเปิดเว็บใหม่ ไม่ได้ตั้งผ่านหน้านี้ เพื่อไม่ให้รหัสผ่านอีเมลผ่านหน้าเว็บ</p>
        <pre class="a-pre">SMTP_HOST=smtp.example.com
SMTP_PORT=587            (465 = TLS ตั้งแต่ต้น)
SMTP_USER=no-reply@example.com
SMTP_PASS=รหัสผ่านอีเมล
SMTP_FROM=no-reply@example.com
SMTP_FROM_NAME=สถาบันนโยบายศึกษา
IPPS_SITE_URL=https://ที่อยู่เว็บจริง
IPPS_NOTIFY_EMAIL=อีเมลเจ้าหน้าที่ (ไม่บังคับ)</pre></details>`;
    $('#rows').innerHTML = r.data.length ? r.data.map((e) => `<tr><td class="nowrap">${esc(thTime(e.at))}</td><td>${esc(e.to_addr)}</td><td>${esc(e.subject)}</td>
      <td>${esc(KIND[e.kind] || e.kind)}</td><td>${STATUS[e.status] || esc(e.status)}${e.error ? `<br><span class="a-help">${esc(e.error)}</span>` : ''}</td></tr>`).join('')
      : `<tr><td colspan="5" class="a-empty">${icon('mail')} ระบบยังไม่ได้ส่งอีเมล</td></tr>`;
    $('#pager').replaceChildren(pager(r.meta, (p) => load(p).catch(fail)));
  }

  const f = $('#f');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors(f);
    busy(f.querySelector('[type=submit]'), async () => {
      try {
        const r = (await api('emails/test', { method: 'POST', body: { to: f.to.value.trim() } })).data;
        const text = r.status === 'sent' ? 'ส่งแล้ว ตรวจกล่องอีเมล (และโฟลเดอร์จดหมายขยะ)' : r.status === 'saved' ? `ยังไม่ได้ส่งจริง เก็บไว้ที่ ${r.file}` : `ส่งไม่สำเร็จ: ${r.error}`;
        $('#result').textContent = text;
        toast(text, { error: r.status === 'failed' });
        await load();
      } catch (err) { if (!showErrors(f, err)) fail(err); }
    });
  });
  await load();
});
