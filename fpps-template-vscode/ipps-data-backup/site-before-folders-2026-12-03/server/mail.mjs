// E-mail from the site (confirm address, new password, test). No packages: a small SMTP client on node:net / node:tls.
// Settings (environment variables, see README "ตั้งค่าอีเมล"):
//   SMTP_HOST, SMTP_PORT (587 = STARTTLS, 465 = TLS from the start), SMTP_USER, SMTP_PASS, SMTP_FROM, SMTP_FROM_NAME
//   SMTP_TLS_REJECT_UNAUTHORIZED=0 only for an internal mail server with its own certificate
// Without SMTP_HOST every e-mail is written to server/data/outbox/*.eml instead (open it with any mail program),
// and the log table "emails" says "saved". A password is never sent to a mail server without encryption.
import net from 'node:net';
import tls from 'node:tls';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DB_FILE } from './db.mjs';

export const MAIL = {
  host: process.env.SMTP_HOST || '',
  port: Number(process.env.SMTP_PORT || 587),
  user: process.env.SMTP_USER || '',
  pass: process.env.SMTP_PASS || '',
  from: process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@localhost',
  fromName: process.env.SMTP_FROM_NAME || 'สถาบันนโยบายศึกษา',
  rejectUnauthorized: process.env.SMTP_TLS_REJECT_UNAUTHORIZED !== '0',
};
MAIL.secure = process.env.SMTP_SECURE === '1' || MAIL.port === 465;
export const mailReady = () => !!MAIL.host;
export const OUTBOX = path.join(path.dirname(DB_FILE), 'outbox');
export const EMAIL_RE = /^[^\s@<>()",;:\\]+@[^\s@<>()",;:\\]+\.[^\s@<>()",;:\\]{2,}$/;

/* ── the message ──────────────────────────────────────────────────────────── */
const b64lines = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/.{76}/g, '$&\r\n');
// a header with Thai text: RFC 2047 words of at most 75 characters, never splitting a letter
function encodeHeader(s) {
  if (/^[\x20-\x7e]*$/.test(s)) return s;
  const words = [];
  let part = '';
  for (const ch of s) {
    if (Buffer.byteLength(part + ch) > 42) { words.push(part); part = ''; }
    part += ch;
  }
  if (part) words.push(part);
  return words.map((w) => `=?UTF-8?B?${Buffer.from(w).toString('base64')}?=`).join('\r\n ');
}
export function buildMessage({ to, subject, text, html }) {
  if (!EMAIL_RE.test(to)) throw new Error('bad recipient');
  const boundary = `ipps-${crypto.randomBytes(9).toString('hex')}`;
  const domain = MAIL.from.split('@')[1] || 'localhost';
  return [
    `From: ${encodeHeader(MAIL.fromName)} <${MAIL.from}>`,
    `To: <${to}>`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${domain}>`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`, 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64lines(text),
    `--${boundary}`, 'Content-Type: text/html; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64lines(html),
    `--${boundary}--`, '',
  ].join('\r\n');
}

/* ── SMTP ─────────────────────────────────────────────────────────────────── */
function smtpSession(socket) {
  let buf = '';
  let waiting = null;
  const replies = [];
  let failed = null;
  const feed = (d) => {
    buf += d.toString('utf8');
    let i;
    const lines = [];
    while ((i = buf.indexOf('\r\n')) >= 0) { lines.push(buf.slice(0, i)); buf = buf.slice(i + 2); }
    for (const line of lines) {
      (feed.cur ||= []).push(line);
      if (/^\d{3} /.test(line) || /^\d{3}$/.test(line)) { replies.push(feed.cur); feed.cur = null; }
    }
    if (waiting && replies.length) { const w = waiting; waiting = null; w.ok(replies.shift()); }
  };
  const onError = (e) => { failed = e; if (waiting) { const w = waiting; waiting = null; w.fail(e); } };
  const attach = (s) => { s.on('data', feed); s.on('error', onError); s.on('close', () => onError(new Error('mail server closed the connection'))); };
  attach(socket);
  const read = () => new Promise((ok, fail) => {
    if (replies.length) return ok(replies.shift());
    if (failed) return fail(failed);
    waiting = { ok, fail };
  });
  return {
    get socket() { return socket; },
    async expect(codes, line) {
      if (line !== undefined) socket.write(`${line}\r\n`);
      const r = await read();
      const code = Number(r.at(-1).slice(0, 3));
      if (!codes.includes(code)) throw new Error(`mail server: ${r.at(-1)}`.slice(0, 300));
      return r;
    },
    // STARTTLS: stop reading the plain socket before the TLS handshake starts on it, then read the TLS socket
    detach() { socket.removeListener('data', feed); buf = ''; },
    attachTo(next) { socket = next; attach(next); },
  };
}

async function smtpSend(to, raw) {
  const host = MAIL.host;
  const servername = net.isIP(host) ? undefined : host; // a name for TLS (not allowed for an IP address)
  const opts = { host, port: MAIL.port, servername, rejectUnauthorized: MAIL.rejectUnauthorized };
  const socket = MAIL.secure ? tls.connect(opts) : net.connect(opts);
  socket.setTimeout(20000, () => socket.destroy(new Error('mail server did not answer in 20 seconds')));
  const s = smtpSession(socket);
  try {
    const me = os.hostname().replace(/[^\w.-]/g, '') || 'localhost';
    await s.expect([220]);
    let caps = (await s.expect([250], `EHLO ${me}`)).join('\n');
    let encrypted = MAIL.secure;
    if (!encrypted && /STARTTLS/i.test(caps)) {
      await s.expect([220], 'STARTTLS');
      s.detach();
      const secure = tls.connect({ socket: s.socket, servername, rejectUnauthorized: MAIL.rejectUnauthorized });
      await new Promise((ok, fail) => { secure.once('secureConnect', ok); secure.once('error', fail); });
      s.attachTo(secure);
      encrypted = true;
      caps = (await s.expect([250], `EHLO ${me}`)).join('\n');
    }
    if (MAIL.user) {
      if (!encrypted) throw new Error('mail server offers no encryption (STARTTLS); the password is not sent');
      if (/AUTH[ =][^\n]*PLAIN/i.test(caps)) await s.expect([235], `AUTH PLAIN ${Buffer.from(`\0${MAIL.user}\0${MAIL.pass}`).toString('base64')}`);
      else {
        await s.expect([334], 'AUTH LOGIN');
        await s.expect([334], Buffer.from(MAIL.user).toString('base64'));
        await s.expect([235], Buffer.from(MAIL.pass).toString('base64'));
      }
    }
    await s.expect([250], `MAIL FROM:<${MAIL.from}>`);
    await s.expect([250, 251], `RCPT TO:<${to}>`);
    await s.expect([354], 'DATA');
    await s.expect([250], `${raw.replace(/\r\n\./g, '\r\n..')}\r\n.`);
    s.socket.write('QUIT\r\n');
  } finally {
    setTimeout(() => s.socket.destroy(), 500).unref();
  }
}

/* ── send (or keep in the outbox) and log ─────────────────────────────────── */
export async function sendMail(db, { to, subject, text, html, kind = '' }) {
  const raw = buildMessage({ to, subject, text, html });
  const log = (status, error = '') => db.prepare('insert into emails (to_addr, subject, kind, status, error) values (?, ?, ?, ?, ?)').run(to, subject, kind, status, String(error).slice(0, 500));
  if (!mailReady()) {
    fs.mkdirSync(OUTBOX, { recursive: true });
    const file = path.join(OUTBOX, `${new Date().toISOString().replace(/[:.]/g, '-')}-${kind || 'mail'}-${crypto.randomBytes(3).toString('hex')}.eml`);
    fs.writeFileSync(file, raw);
    log('saved');
    return { status: 'saved', file };
  }
  try {
    await smtpSend(to, raw);
    log('sent');
    return { status: 'sent' };
  } catch (e) {
    log('failed', e.message);
    console.error(`  e-mail to ${to} failed: ${e.message}`);
    return { status: 'failed', error: e.message };
  }
}

// the frame every e-mail of the site uses
export function mailBody({ hello, lines, button, url, after = [] }) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const text = [hello, '', ...lines, '', button ? `${button}: ${url}` : '', '', ...after, '', 'สถาบันนโยบายศึกษา (IPPS)'].join('\n');
  const html = `<!doctype html><html lang="th"><body style="margin:0;padding:24px;background:#f3f5f9;font-family:Tahoma,Arial,sans-serif;color:#1c2333">
<div style="max-width:560px;margin:auto;background:#fff;border-radius:10px;padding:28px">
<p style="margin:0 0 18px;font-size:18px;color:#2d378c"><strong>สถาบันนโยบายศึกษา</strong></p>
<p>${esc(hello)}</p>${lines.map((l) => `<p style="line-height:1.7">${esc(l)}</p>`).join('')}
${button ? `<p style="margin:26px 0"><a href="${esc(url)}" style="display:inline-block;padding:12px 22px;background:#2d378c;color:#fff;border-radius:6px;text-decoration:none">${esc(button)}</a></p>
<p style="font-size:13px;color:#5b6475;word-break:break-all">ถ้ากดปุ่มไม่ได้ ให้คัดลอกลิงก์นี้ไปเปิดในเบราว์เซอร์: ${esc(url)}</p>` : ''}
${after.map((l) => `<p style="font-size:13px;color:#5b6475;line-height:1.6">${esc(l)}</p>`).join('')}
</div></body></html>`;
  return { text, html };
}
