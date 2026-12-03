// Uploads (REQ-FILE-01): pictures for the editor, documents for downloads, videos. A file is accepted only when both
// its extension and its first bytes match the kind; it is stored under uploads/cms/<year>/<month>/ with a new name
// (the original name is kept in the database and shown to visitors).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ApiError } from './http.mjs';
import { SITE_DIR } from './db.mjs';

const MB = 1024 * 1024;
const zip = (b) => b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04; // docx, pptx, xlsx
const ole = (b) => b.subarray(0, 4).toString('hex') === 'd0cf11e0'; // doc, ppt, xls
export const KINDS = {
  image: { max: 15 * MB, types: {
    jpg: ['image/jpeg', (b) => b[0] === 0xff && b[1] === 0xd8], jpeg: ['image/jpeg', (b) => b[0] === 0xff && b[1] === 0xd8],
    png: ['image/png', (b) => b.subarray(0, 4).toString('hex') === '89504e47'], gif: ['image/gif', (b) => b.subarray(0, 4).toString() === 'GIF8'],
    webp: ['image/webp', (b) => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP'] } },
  document: { max: 150 * MB, types: {
    pdf: ['application/pdf', (b) => b.subarray(0, 4).toString() === '%PDF'],
    docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', zip], pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation', zip],
    xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', zip],
    doc: ['application/msword', ole], ppt: ['application/vnd.ms-powerpoint', ole], xls: ['application/vnd.ms-excel', ole] } },
  video: { max: 1024 * MB, types: {
    mp4: ['video/mp4', (b) => b.subarray(4, 8).toString() === 'ftyp'], webm: ['video/webm', (b) => b.subarray(0, 4).toString('hex') === '1a45dfa3'] } },
};

export function saveUpload(req, kind, originalName) {
  const spec = KINDS[kind];
  if (!spec) throw new ApiError(422, 'validation_error', 'ไม่รู้จักชนิดไฟล์', [{ field: 'kind', message: 'ใช้ image, document หรือ video' }]);
  const ext = path.extname(originalName || '').slice(1).toLowerCase();
  const type = spec.types[ext];
  if (!type) throw new ApiError(415, 'unsupported_type', `รับเฉพาะไฟล์ ${Object.keys(spec.types).join(', ')}`);
  const declared = Number(req.headers['content-length'] || 0);
  if (declared > spec.max) throw new ApiError(413, 'too_large', `ไฟล์ใหญ่เกิน ${Math.round(spec.max / MB)} MB`);
  const d = new Date();
  const dir = path.join(SITE_DIR, 'uploads', 'cms', String(d.getFullYear()), String(d.getMonth() + 1).padStart(2, '0'));
  fs.mkdirSync(dir, { recursive: true });
  const name = `${d.toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(5).toString('hex')}.${ext}`;
  const file = path.join(dir, name);
  const temp = file + '.part';
  return new Promise((resolve, reject) => {
    const out = fs.createWriteStream(temp);
    let size = 0, head = Buffer.alloc(0), failed = null;
    const fail = (e) => { if (failed) return; failed = e; req.unpipe?.(out); out.destroy(); fs.promises.rm(temp, { force: true }).finally(() => reject(e)); };
    req.on('data', (c) => {
      size += c.length;
      if (head.length < 16) head = Buffer.concat([head, c]).subarray(0, 16);
      if (size > spec.max) fail(new ApiError(413, 'too_large', `ไฟล์ใหญ่เกิน ${Math.round(spec.max / MB)} MB`));
      else if (!out.write(c)) { req.pause(); out.once('drain', () => req.resume()); }
    });
    req.on('end', () => {
      if (failed) return;
      out.end(() => {
        if (!size) return fail(new ApiError(422, 'validation_error', 'ไฟล์ว่างเปล่า'));
        if (!type[1](head)) return fail(new ApiError(415, 'unsupported_type', 'เนื้อไฟล์ไม่ตรงกับนามสกุลไฟล์'));
        fs.renameSync(temp, file);
        resolve({ path: path.relative(SITE_DIR, file).split(path.sep).join('/'), mime: type[0], size, ext });
      });
    });
    req.on('error', fail);
  });
}

// width and height from the file header (so every picture frame can take the picture's shape)
export function imageSize(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const b = Buffer.alloc(64 * 1024);
    const n = fs.readSync(fd, b, 0, b.length, 0);
    if (b.subarray(0, 4).toString('hex') === '89504e47') return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    if (b.subarray(0, 3).toString() === 'GIF') return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
    if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') {
      const t = b.subarray(12, 16).toString();
      if (t === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      if (t === 'VP8L') { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
      if (t === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      for (let i = 2; i < n - 9;) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch { /* unreadable */ } finally { if (fd !== undefined) fs.closeSync(fd); }
  return null;
}

// Text from the editor: staff are trusted, but scripts and event handlers never belong in content.
const VIDEO_HOSTS = /^https:\/\/(www\.)?(youtube(-nocookie)?\.com\/embed\/|player\.vimeo\.com\/video\/|google\.com\/maps)/i;
export function cleanHtml(html) {
  let s = String(html || '');
  s = s.replace(/<\s*(script|style|object|applet|form|textarea|select|button|noscript|template)\b[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  s = s.replace(/<\s*\/?\s*(script|style|object|applet|embed|meta|link|base|form|input|button|textarea|select|frame|frameset|noscript|template)\b[^>]*>/gi, '');
  s = s.replace(/<\s*iframe\b[^>]*>[\s\S]*?<\s*\/\s*iframe\s*>|<\s*iframe\b[^>]*\/?>/gi, (m) => {
    const src = /\ssrc\s*=\s*["']([^"']+)["']/i.exec(m)?.[1] || '';
    return VIDEO_HOSTS.test(src) ? m.replace(/\s(srcdoc|on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '') : '';
  });
  s = s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  s = s.replace(/\s(href|src|action|formaction|xlink:href|background|poster)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi, (m, attr, _q, a, b, c) => {
    const v = (a ?? b ?? c ?? '').replace(/[\u0000- ]/g, '').toLowerCase();
    const ok = !/^[a-z][a-z0-9+.-]*:/.test(v) || /^(https?|mailto|tel):/.test(v) || (/^data:image\/(png|jpe?g|gif|webp);/.test(v) && attr.toLowerCase() === 'src');
    return ok ? m : '';
  });
  return s.trim();
}
