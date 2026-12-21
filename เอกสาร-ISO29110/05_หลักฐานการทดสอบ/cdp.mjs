// Small headless-Chrome helper for checks on the TEST server (5191). import { open } from './cdp.mjs'
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os'; // the Chrome profile goes to the temp folder, not next to the evidence
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const dir = path.dirname(fileURLToPath(import.meta.url)); // real path, also for Thai folder names
export const B = process.env.UAT_BASE || 'http://localhost:5191';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function open({ port = 9364, width = 1440, height = 900, mobile = false } = {}) {
  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(os.tmpdir(), 'ipps-uat-chrome-' + port)}`, 'about:blank'], { stdio: 'ignore' });
  let list;
  for (let i = 0; i < 50; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (list.find((t) => t.type === 'page')) break; } catch {} await sleep(200); }
  const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const wait = new Map(); const errors = []; const dialogs = [];
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 300));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
    if (m.method === 'Page.javascriptDialogOpening') { dialogs.push(m.params.type + ' ' + m.params.message); cmd('Page.handleJavaScriptDialog', { accept: true }); }
  });
  await cmd('Page.enable'); await cmd('Runtime.enable');
  const size = (w, h, mob = false) => cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: mob });
  await size(width, height, mobile);
  const ev = async (expr) => { const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.result?.exceptionDetails) return { evalError: r.result.exceptionDetails.exception?.description?.slice(0, 300) }; return r.result?.result?.value; };
  const go = async (url, ms = 1500) => { await cmd('Page.navigate', { url: url.startsWith('http') ? url : B + url }); await sleep(ms); };
  const shot = async (name, full = false) => {
    let extra = {};
    if (full) { const h = await ev('Math.min(document.documentElement.scrollHeight, 4000)'); const w = await ev('innerWidth'); extra = { clip: { x: 0, y: 0, width: w, height: h, scale: 1 }, captureBeyondViewport: true }; }
    const r = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 82, ...extra });
    fs.writeFileSync(path.join(dir, name), Buffer.from(r.result.data, 'base64'));
    return path.join(dir, name);
  };
  const login = async () => { await go('/admin/login.html', 1200); return ev(`fetch('api/v1/admin/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(${JSON.stringify({ email: process.env.UAT_ADMIN_EMAIL, password: process.env.UAT_ADMIN_PASS })})}).then(r=>r.status)`); };
  const key = async (k, mods = 0) => { for (const type of ['keyDown', 'keyUp']) await cmd('Input.dispatchKeyEvent', { type, key: k, code: k.length === 1 ? 'Key' + k.toUpperCase() : k, modifiers: mods, windowsVirtualKeyCode: k.length === 1 ? k.toUpperCase().charCodeAt(0) : ({ Enter: 13, Escape: 27, ArrowDown: 40, Tab: 9 })[k] }); };
  const close = () => { ws.close(); chrome.kill(); };
  return { cmd, ev, go, shot, login, key, size, close, errors, dialogs };
}
