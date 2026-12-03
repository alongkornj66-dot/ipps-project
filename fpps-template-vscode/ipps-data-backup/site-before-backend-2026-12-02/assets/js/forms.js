// Form helpers: inline validation messages, password show/hide and strength meter.
import { $, $$, icon } from './core.js';
import { passwordLevel } from './auth.js';

// rules: { fieldName: (value, element) => boolean }. Marks fields, links the error text, focuses the first problem.
export function validate(form, rules) {
  let first = null;
  for (const [name, test] of Object.entries(rules)) {
    const el = form.elements[name];
    if (!el) continue;
    const ok = test(el.type === 'checkbox' ? el.checked : el.value, el);
    const field = el.closest('.field');
    field?.classList.toggle('field--invalid', !ok);
    el.setAttribute('aria-invalid', String(!ok));
    const err = field?.querySelector('.field__error');
    if (err) {
      if (!err.id) err.id = `${el.id || name}-err`;
      if (!ok) el.setAttribute('aria-describedby', err.id); else el.removeAttribute('aria-describedby');
    }
    if (!ok && !first) first = el;
  }
  if (first) first.focus();
  return !first;
}
export function setError(form, name, message) {
  const el = form.elements[name];
  const field = el?.closest('.field');
  if (!field) return;
  const err = field.querySelector('.field__error');
  if (err && message) err.textContent = message;
  field.classList.add('field--invalid');
  el.setAttribute('aria-invalid', 'true');
  el.focus();
}

// Clear an error as soon as the visitor fixes the field
export function liveClear(form) {
  form.addEventListener('input', (e) => {
    const field = e.target.closest('.field--invalid');
    if (field) { field.classList.remove('field--invalid'); e.target.setAttribute('aria-invalid', 'false'); }
  });
  form.addEventListener('change', (e) => {
    const field = e.target.closest('.field--invalid');
    if (field) { field.classList.remove('field--invalid'); e.target.setAttribute('aria-invalid', 'false'); }
  });
}

// <div class="pw-wrap"><input type="password"></div> → adds a show/hide button
export function passwordToggles(root = document) {
  $$('.pw-wrap', root).forEach((w) => {
    const input = $('input', w);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-icon pw-toggle';
    b.setAttribute('aria-label', 'แสดงรหัสผ่าน');
    b.innerHTML = icon('eye');
    b.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.setAttribute('aria-label', show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
      b.setAttribute('aria-pressed', String(show));
    });
    w.append(b);
  });
}
export function strengthMeter(input, meter, label) {
  const names = ['', 'อ่อนมาก', 'พอใช้', 'ดี', 'แข็งแรง'];
  input.addEventListener('input', () => {
    const lv = passwordLevel(input.value);
    meter.dataset.level = String(lv);
    if (label) label.textContent = lv ? `ความปลอดภัยของรหัสผ่าน: ${names[lv]}` : 'อย่างน้อย 8 ตัวอักษร มีตัวอักษรภาษาอังกฤษและตัวเลข';
  });
}
