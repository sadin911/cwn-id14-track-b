// ตัวช่วยร่วมของสคริปต์สำรวจ D1 · ใช้ Playwright ที่ติดตั้งไว้ใน hw/test/e2e/node_modules (ไม่ได้ใช้ playwright-cli)
// ตัวแปร: BASE_URL (ค่าเริ่ม http://127.0.0.1:3430) · E2E_DIR (โฟลเดอร์ hw/test/e2e)
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const e2e = process.env.E2E_DIR || path.resolve(here, '../../../e2e');
const require = createRequire(path.join(e2e, 'package.json'));
export const { chromium } = require('playwright');
export const BASE = process.env.BASE_URL || 'http://127.0.0.1:3430';
export const PW = 'Hw-test-pass';
export const KEY = { 'X-Test-Key': 'hw-test-key' };
export const SHOTS = process.env.SHOT_DIR || path.resolve(here, '..');
export const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(60), Buffer.from([0xff, 0xd9])]);
export const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
export const png = (bytes) => Buffer.concat([PNG_HEAD, Buffer.alloc(bytes - 8)]);
export const jpg = (name) => ({ name, mimeType: 'image/jpeg', buffer: JPG });
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function testApi(p, body) {
  const r = await fetch(BASE + p, { method: 'POST', headers: { ...KEY, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return r.status;
}
export const reset = async () => { await testApi('/api/test/reset'); await testApi('/api/test/dispatcher', { paused: false }); };
export const pause = (paused) => testApi('/api/test/dispatcher', { paused });

// ล็อกอินผ่าน API คืนค่าคุกกี้ "hw_session=..."
export async function cookieOf(user, pw = PW) {
  const r = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: user, password: pw }) });
  const sc = r.headers.get('set-cookie') || '';
  return sc.split(';')[0];
}
export async function api(method, p, cookie, { json, form } = {}) {
  const headers = cookie ? { cookie } : {};
  let body;
  if (json) { headers['content-type'] = 'application/json'; body = JSON.stringify(json); }
  if (form) body = form;
  const r = await fetch(BASE + p, { method, headers, body, redirect: 'manual' });
  const text = await r.text();
  let j = null; try { j = JSON.parse(text); } catch {}
  return { status: r.status, headers: Object.fromEntries(r.headers), json: j, text };
}
export function formOf(files, urgent = false) {
  const fd = new FormData();
  if (urgent) fd.append('urgent', '1');
  for (const f of files) fd.append('files', new Blob([f.buffer], { type: f.mimeType }), f.name);
  return fd;
}
export const batch = (cookie, files, urgent = false) => api('POST', '/api/batches', cookie, { form: formOf(files, urgent) });
export async function results(cookie) { return (await api('GET', '/api/results', cookie)).json?.rows ?? []; }
export async function waitFinal(cookie, n, ms = 60000) {
  const FINAL = new Set(['OK', 'WARN', 'ALERT', 'INVALID', 'ERROR']);
  const t0 = Date.now();
  for (;;) {
    const rows = await results(cookie);
    if (rows.length >= n && rows.every((r) => FINAL.has(r.status))) return rows;
    if (Date.now() - t0 > ms) return rows;
    await sleep(500);
  }
}
export async function browserLogin(browser, user) {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1000, height: 640 } });
  const page = await ctx.newPage();
  await page.goto('/login');
  await page.getByTestId('login-username').fill(user);
  await page.getByTestId('login-password').fill(PW);
  await page.getByTestId('login-submit').click();
  await page.waitForURL((u) => !u.pathname.startsWith('/login'));
  return { ctx, page };
}
export const log = (...a) => console.log(...a);
// docker compose ของ hw/app (ตั้ง DC เพื่อเพิ่ม -f override ได้ · APP_DIR = hw/app)
import { execSync } from 'node:child_process';
export const APP_DIR = process.env.APP_DIR || path.resolve(here, '../../../../app');
export function dc(args, env = {}) {
  const cmd = `${process.env.DC || 'docker compose'} ${args}`;
  return execSync(cmd, { cwd: APP_DIR, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
}
export async function telemetry(cookie) { return (await api('GET', '/api/telemetry', cookie)).json; }
export async function waitHealth(ms = 180000) {
  const t0 = Date.now();
  for (;;) { try { const r = await fetch(BASE + '/api/health'); if (r.ok) return Date.now() - t0; } catch {} if (Date.now() - t0 > ms) return -1; await sleep(1000); }
}
// ค่าเริ่มต้นของ SESSION_SECRET ที่เขียนไว้ในซอร์ส (hw/app/web/lib/config.js) — อ่านจากไฟล์ ไม่คัดลอกค่ามาไว้ที่นี่ (ใช้ใน CH-02 ข้อ 4)
import fs from 'node:fs';
export const sourceDefaultSecret = () => fs.readFileSync(path.join(APP_DIR, 'web/lib/config.js'), 'utf8').match(/SESSION_SECRET \|\| '([^']+)'/)[1];
