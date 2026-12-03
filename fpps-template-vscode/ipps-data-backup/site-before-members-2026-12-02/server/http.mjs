// Small HTTP helpers for the API: JSON replies in one format, errors, cookies, request limits.
// Replies: success { data, meta? }; error { error: { code, message, details? } } with a fitting status code.

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
export const notFound = (what = 'ไม่พบข้อมูล') => new ApiError(404, 'not_found', what);
export const invalid = (details, message = 'ข้อมูลไม่ถูกต้อง') => new ApiError(422, 'validation_error', message, details);

const SECURITY = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' };

export function send(res, status, body, headers = {}) {
  if (res.headersSent) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY, ...headers });
  res.end(status === 204 ? undefined : JSON.stringify(body));
}

export function sendError(res, err) {
  if (err instanceof ApiError) return send(res, err.status, { error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) } }, err.status === 429 && err.details?.retryAfter ? { 'Retry-After': String(err.details.retryAfter) } : {});
  console.error('  API error:', err); // details stay in the server log, never in the reply
  return send(res, 500, { error: { code: 'server_error', message: 'ระบบขัดข้อง กรุณาลองใหม่อีกครั้ง' } });
}

export function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const parts = []; let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new ApiError(413, 'too_large', 'ข้อมูลใหญ่เกินกำหนด')); req.destroy(); return; }
      parts.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(parts)));
    req.on('error', reject);
  });
}

export async function readJson(req, limit = 5 * 1024 * 1024) {
  const buf = await readBody(req, limit);
  if (!buf.length) return {};
  try { const v = JSON.parse(buf.toString('utf8')); if (v && typeof v === 'object') return v; } catch { /* below */ }
  throw new ApiError(400, 'bad_json', 'รูปแบบข้อมูลไม่ถูกต้อง');
}

export function cookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) { try { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } catch { /* skip */ } }
  }
  return out;
}

export function cookie(name, value, { maxAge, secure = false, path = '/' } = {}) {
  return [`${name}=${encodeURIComponent(value)}`, `Path=${path}`, 'HttpOnly', 'SameSite=Lax', secure ? 'Secure' : '',
    maxAge != null ? `Max-Age=${Math.floor(maxAge)}` : ''].filter(Boolean).join('; ');
}

export const isHttps = (req) => req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https' || process.env.IPPS_HTTPS === '1';
export const clientIp = (req) => (process.env.IPPS_TRUST_PROXY === '1' && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '';
export const isLocal = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);

// Changes must come from this site's own pages (protects the cookies against other sites)
export function checkSameOrigin(req) {
  const origin = req.headers.origin || req.headers.referer;
  if (!origin) { if (req.headers['x-requested-with'] === 'fetch') return; throw new ApiError(403, 'bad_origin', 'คำขอนี้ไม่ได้มาจากหน้าเว็บของระบบ'); }
  let host;
  try { host = new URL(origin).host; } catch { host = ''; }
  if (host !== req.headers.host) throw new ApiError(403, 'bad_origin', 'คำขอนี้ไม่ได้มาจากหน้าเว็บของระบบ');
}

// Simple in-memory limit (e.g. 10 login attempts in 15 minutes per address and e-mail)
export class RateLimiter {
  constructor() { this.hits = new Map(); }
  check(key, max, windowMs) {
    const t = Date.now();
    const list = (this.hits.get(key) || []).filter((x) => t - x < windowMs);
    if (list.length >= max) throw new ApiError(429, 'too_many_requests', 'ลองหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่', { retryAfter: Math.ceil((windowMs - (t - list[0])) / 1000) });
    list.push(t);
    this.hits.set(key, list);
    if (this.hits.size > 5000) for (const [k, v] of this.hits) if (!v.some((x) => t - x < windowMs)) this.hits.delete(k);
  }
  reset(key) { this.hits.delete(key); }
}

export function pageArgs(url, { perPage = 20, maxPerPage = 200 } = {}) {
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
  const per = Math.min(maxPerPage, Math.max(1, Number(url.searchParams.get('per_page')) || perPage));
  return { page, per, offset: (page - 1) * per };
}
export const pageMeta = (total, { page, per }) => ({ total, page, per_page: per, total_pages: Math.max(1, Math.ceil(total / per)) });
