// survey.html — satisfaction survey (reference: แบบประเมินความพึงพอใจ, floating button)
import '../shell.js';
import { $, $$, esc, icon } from '../core.js';
import { openModal } from '../ui.js';

const QUESTIONS = [
  'ความสะดวกในการค้นหาข้อมูล',
  'ความถูกต้องและครบถ้วนของเนื้อหา',
  'ความสวยงามและการจัดวางหน้าเว็บ',
  'ความเร็วในการเปิดหน้าเว็บ',
  'ความพึงพอใจโดยรวม',
];
const LABELS = ['', 'น้อยที่สุด', 'น้อย', 'ปานกลาง', 'มาก', 'มากที่สุด'];
const box = $('[data-questions]');
box.innerHTML = QUESTIONS.map((q, i) => `<fieldset class="q-row" style="border:0;margin:0;padding:16px 0">
    <legend style="float:left;font-family:var(--font-head);font-size:1.05rem;padding:0;margin-right:16px">${i + 1}. ${esc(q)}</legend>
    <div class="rating">${[5, 4, 3, 2, 1].map((n) => `<input type="radio" id="q${i}-${n}" name="q${i}" value="${n}" required><label for="q${i}-${n}" title="${LABELS[n]}">${icon('star')}<span class="sr-only">${n} คะแนน (${LABELS[n]})</span></label>`).join('')}</div>
  </fieldset>`).join('');

const form = $('[data-survey]');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const missing = QUESTIONS.findIndex((_, i) => !form.querySelector(`input[name="q${i}"]:checked`));
  const err = $('[data-survey-err]');
  if (missing >= 0) {
    err.hidden = false;
    err.textContent = `กรุณาให้คะแนนข้อ ${missing + 1}: ${QUESTIONS[missing]}`;
    form.querySelector(`input[name="q${missing}"]`).focus();
    return;
  }
  err.hidden = true;
  const answers = QUESTIONS.map((q, i) => ({ q, score: Number(form.querySelector(`input[name="q${i}"]:checked`).value) }));
  // REQ-ADM-01: answers go to the back office (inbox → แบบประเมิน)
  const btn = form.querySelector('[type=submit]');
  btn.disabled = true;
  let ok = false;
  try {
    const res = await fetch('api/v1/messages', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
      body: JSON.stringify({ kind: 'survey', answers, who: form.elements.who.value, comment: form.elements.comment.value.trim() }) });
    ok = res.ok && (res.headers.get('content-type') || '').includes('json');
  } catch { /* below */ }
  btn.disabled = false;
  if (!ok) {
    err.hidden = false;
    err.textContent = 'ส่งแบบประเมินไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
    return;
  }
  form.reset();
  $$('input[type=radio]', form).forEach((r) => (r.checked = false));
  openModal({ title: 'ขอบคุณสำหรับการประเมิน', iconName: 'check-circle', iconType: 'ok', body: '<p class="center">ความคิดเห็นของท่านช่วยให้สถาบันฯ ปรับปรุงเว็บไซต์ให้ดียิ่งขึ้น</p>', actions: [{ label: 'กลับหน้าแรก', href: 'index.html' }, { label: 'ปิด', cls: 'btn--outline' }] });
});
