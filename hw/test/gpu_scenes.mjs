// ฉาก GPU 3 ไฟล์ (ขั้นที่ 6) — รันบนเครื่องเรา ขณะเว็บโหมด GPU เปิดที่ :3430 และ tunnel ไป NGINX บนเครื่องที่เช่า
//   node gpu_scenes.mjs e2e      → gpu-e2e.webm      : staff1 ส่ง 10 รายการแรกของ ORDER → รอผล → admin1 เปิด /telemetry
//   node gpu_scenes.mjs load     → gpu-load.webm     : admin1 ดู /telemetry 18 วินาที ขณะ staff1 ป้อนงานผ่านเว็บต่อเนื่อง
//   node gpu_scenes.mjs failover → gpu-failover.webm : เหมือน load แต่เริ่มตามเวลาที่กำหนด (--at <epoch ms>) ยาว 20 วินาที
// env: NONCE · SEED_PASSWORD · HIDDEN_DIR (ภาพชุดวัดผลลับบนเครื่องเรา) · BASE_URL (http://127.0.0.1:3430) · OUT (evidence/webm_gpu)
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
const require = createRequire(import.meta.url);
const { chromium } = require('./e2e/node_modules/playwright');
const scene = process.argv[2]; const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = process.env.BASE_URL || 'http://127.0.0.1:3430', PW = process.env.SEED_PASSWORD, NONCE = process.env.NONCE, HID = process.env.HIDDEN_DIR;
const OUT = process.env.OUT || 'evidence/webm_gpu';
if (!PW || !NONCE || !HID) { console.error('ต้องตั้ง SEED_PASSWORD · NONCE · HIDDEN_DIR'); process.exit(1); }
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const ids = fs.readFileSync(path.join(HID, 'manifest.csv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')[0]);
const ORDER = [...ids].sort((a, b) => (sha(`${NONCE}:${a}`) < sha(`${NONCE}:${b}`) ? -1 : 1));
const file = (id) => ({ name: `${id}.jpg`, mimeType: 'image/jpeg', buffer: fs.readFileSync(path.join(HID, `${id}.jpg`)) });
const log = (...a) => console.log(new Date().toISOString(), ...a);

async function login(page, user) {
  await page.goto(BASE + '/login'); await page.getByTestId('login-username').fill(user);
  await page.getByTestId('login-password').fill(PW); await page.getByTestId('login-submit').click();
  await page.waitForURL((u) => !u.pathname.startsWith('/login'));
}
async function cookieOf(browser, user) { const c = await browser.newContext(); const p = await c.newPage(); await login(p, user); const ck = (await c.cookies()).map((x) => `${x.name}=${x.value}`).join('; '); await c.close(); return ck; }
async function batch(ck, ids) {
  const fd = new FormData(); for (const id of ids) { const f = file(id); fd.append('files', new Blob([f.buffer], { type: f.mimeType }), f.name); }
  const r = await fetch(BASE + '/api/batches', { method: 'POST', body: fd, headers: { cookie: ck } }); return r.status;
}
function feeder(ck, stopAt) {   // ป้อนงานผ่านเว็บ 3 รายการทุก 1.5 วินาที (วนตาม ORDER) จนถึง stopAt
  let i = 10; return (async () => { while (Date.now() < stopAt) { const s = await batch(ck, [0, 1, 2].map((k) => ORDER[(i + k) % ORDER.length])); i += 3; if (s !== 201 && s !== 200) log('feeder', s); await new Promise((r) => setTimeout(r, 1500)); } })();
}

const browser = await chromium.launch();
const rec = async () => { const c = await browser.newContext({ viewport: { width: 1100, height: 680 }, recordVideo: { dir: OUT + '/raw', size: { width: 1100, height: 680 } } }); return [c, await c.newPage()]; };
fs.mkdirSync(OUT, { recursive: true });
let ctx, page;
if (scene === 'e2e') {
  [ctx, page] = await rec();
  await login(page, 'staff1'); await page.goto(BASE + '/submit');
  await page.getByTestId('submit-files').setInputFiles(ORDER.slice(0, 10).map(file)); await page.getByTestId('submit-send').click();
  await page.getByTestId('submit-ok').waitFor(); log('ส่ง 10 รายการ', ORDER.slice(0, 10).join(' '));
  await page.goto(BASE + '/results');
  const FINAL = ['OK', 'WARN', 'ALERT', 'INVALID', 'ERROR'];
  for (let t = 0; t < 90; t++) {
    const d = await page.getByTestId('result-row').evaluateAll((els) => els.map((e) => ({ ...e.dataset })));
    if (d.length >= 10 && d.every((r) => FINAL.includes(r.status))) { log('ผล', JSON.stringify(d.map((r) => [r.status, r.requestId || r.request_id]))); break; }
    await page.waitForTimeout(1000); if (t % 5 === 4) await page.reload();
  }
  await page.waitForTimeout(1500); await page.getByTestId('logout').click(); await login(page, 'admin1');
  await page.goto(BASE + '/telemetry'); await page.waitForTimeout(3500);
} else if (scene === 'load' || scene === 'failover') {
  const at = Number(arg('at', Date.now())), dur = scene === 'load' ? 18000 : 20000;
  const ck = await cookieOf(browser, 'staff1');
  [ctx, page] = await rec(); await login(page, 'admin1'); await page.goto(BASE + '/telemetry');
  while (Date.now() < at) await page.waitForTimeout(200);
  log('เริ่มฉาก', scene); const f = feeder(ck, Date.now() + dur);
  const end = Date.now() + dur; while (Date.now() < end) { await page.waitForTimeout(1000); }
  await f;
} else { console.error('scene: e2e | load | failover'); process.exit(1); }
const v = page.video(); await page.waitForTimeout(800); await ctx.close();
fs.renameSync(await v.path(), path.join(OUT, `gpu-${scene}.webm`)); log('บันทึก', path.join(OUT, `gpu-${scene}.webm`));
await browser.close();
