// survey.html — satisfaction survey (reference: แบบประเมินความพึงพอใจ, floating button)
import '../shell.js';
import { $, $$, esc, icon, store } from '../core.js';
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
form.addEventListener('submit', (e) => {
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
  const all = store.get('survey', []);
  all.unshift({ answers, who: form.elements.who.value, comment: form.elements.comment.value.trim(), at: new Date().toISOString() });
  store.set('survey', all.slice(0, 50));
  form.reset();
  $$('input[type=radio]', form).forEach((r) => (r.checked = false));
  openModal({ title: 'ขอบคุณสำหรับการประเมิน', iconName: 'check-circle', iconType: 'ok', body: '<p class="center">ความคิดเห็นของท่านช่วยให้สถาบันฯ ปรับปรุงเว็บไซต์ให้ดียิ่งขึ้น</p>', actions: [{ label: 'กลับหน้าแรก', href: 'index.html' }, { label: 'ปิด', cls: 'btn--outline' }] });
});
