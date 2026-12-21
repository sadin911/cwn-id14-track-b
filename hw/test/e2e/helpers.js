const { test, expect } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const PW = 'Hw-test-pass'; const KEY = { 'X-Test-Key': 'hw-test-key' };
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(60), Buffer.from([0xff, 0xd9])]);
const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const jpg = (name) => ({ name: name.endsWith('.jpg') ? name : `${name}.jpg`, mimeType: 'image/jpeg', buffer: JPG });
const pngOfSize = (name, bytes) => ({ name, mimeType: 'image/png', buffer: Buffer.concat([PNG_HEAD, Buffer.alloc(bytes - 8)]) });
const many = (n, base) => Array.from({ length: n }, (_, i) => jpg(`${base}_${String(i).padStart(3, '0')}`));

async function reset(request) {
  await request.post('/api/test/reset', { headers: KEY });
  await request.post('/api/test/dispatcher', { headers: KEY, data: { paused: false } });
}
async function pause(request, paused) { await request.post('/api/test/dispatcher', { headers: KEY, data: { paused } }); }
async function login(page, user, pw = PW, wait = true) {
  await page.goto('/login');
  await page.getByTestId('login-username').fill(user);
  await page.getByTestId('login-password').fill(pw);
  await page.getByTestId('login-submit').click();
  if (wait) await page.waitForURL((u) => !u.pathname.startsWith('/login'));
}
async function submitUI(page, files, { urgent = false } = {}) {
  await page.goto('/submit');
  if (files.length) await page.getByTestId('submit-files').setInputFiles(files);
  if (urgent) await page.getByTestId('submit-urgent').check();
  await page.getByTestId('submit-send').click();
}
const rows = (page) => page.getByTestId('result-row');
async function rowData(page) {
  return page.getByTestId('result-row').evaluateAll((els) => els.map((e) => ({ ...e.dataset, text: e.innerText })));
}
const FINAL = new Set(['OK', 'WARN', 'ALERT', 'INVALID', 'ERROR']);
async function settled(page, n) { // รอจนครบ n แถวและทุกแถวมีสถานะสุดท้าย
  await expect.poll(async () => { const d = await rowData(page); return d.length === n && d.every((r) => FINAL.has(r.status)); }, { timeout: 90000, intervals: [500] }).toBe(true);
  return rowData(page);
}
// ส่ง 1 ไฟล์ผ่านหน้าเว็บ แล้วคืนสถานะ
async function statusOf(page, name) {
  await login(page, 'staff1');
  await submitUI(page, [jpg(name)]);
  await expect(page.getByTestId('submit-ok')).toBeVisible();
  await page.goto('/results');
  const d = await settled(page, 1);
  return d[0].status;
}
// API ส่งชุด (ใช้ session ของ page)
async function apiBatch(page, files, urgent = false) {
  const ck = (await page.context().cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
  const fd = new FormData();
  if (urgent) fd.append('urgent', '1');
  for (const f of files) fd.append('files', new Blob([f.buffer], { type: f.mimeType }), f.name);
  const r = await fetch((process.env.BASE_URL || 'http://127.0.0.1:3430') + '/api/batches', { method: 'POST', body: fd, headers: { cookie: ck } });
  return { status: () => r.status, headers: () => Object.fromEntries(r.headers) };
}
function videoSaver(outDir) {
  return async ({ page }, info) => {
    const v = page.video(); await page.waitForTimeout(1200); await page.close();   // ให้ภาพสุดท้ายของวิดีโอเห็นผลที่ตรวจแล้ว
    if (v) { const dir = process.env.EVIDENCE_DIR || outDir; fs.mkdirSync(dir, { recursive: true }); await v.saveAs(path.join(dir, `${info.title.split(' ')[0]}.webm`)); }
  };
}
module.exports = { test, expect, PW, KEY, JPG, jpg, pngOfSize, many, reset, pause, login, submitUI, rows, rowData, settled, statusOf, apiBatch, videoSaver };
