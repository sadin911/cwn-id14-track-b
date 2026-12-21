// จับภาพ timelapse ทุก 20 วินาที (ขั้นที่ 4 ของระบบหลักฐาน) — รันบนเครื่องเรา
//  1) เปิดหน้า Instances ของ Vast.ai ด้วย storage state ของตัวเอง → ฉีด blur.js → บันทึก shots/vast.jpg (ช่อง 1 ของ dashboard)
//  2) จับหน้า dashboard 1280×720 เป็น JPEG quality 70 → frames/<phase>_NNNN.jpg (เฉพาะ phase ที่กำหนด เช่น train · eval)
//  3) คัดลอกภาพขึ้นเครื่องที่เช่าทันทีด้วย --copy (คำสั่ง shell ที่มี {file})
// usage: node capture.mjs --dashboard http://127.0.0.1:8090 --shots DIR --frames DIR --state ~/.cwn/vast_state.json \
//          --copy "scp -P 12345 -i ~/.ssh/vast_key {file} root@HOST:evidence/evidence/live/timelapse/frames/" [--phases train,eval] [--interval 20]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { exec } from 'child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH || '../../test/e2e/node_modules/playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const DASH = arg('dashboard', 'http://127.0.0.1:8090'), SHOTS = arg('shots'), FRAMES = arg('frames'), STATE = arg('state', '');
const COPY = arg('copy', ''), PHASES = arg('phases', 'train,eval').split(','), EVERY = Number(arg('interval', '20')) * 1000;
const ONCE = process.argv.includes('--once');
if (!SHOTS || !FRAMES) { console.error('ต้องมี --shots และ --frames'); process.exit(1); }
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(FRAMES, { recursive: true });
const BLUR = fs.readFileSync(new URL('./blur.js', import.meta.url), 'utf8');
const log = (...a) => console.log(new Date().toISOString(), ...a);

const browser = await chromium.launch();
const dash = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
await dash.goto(DASH);
let vast = null;
if (STATE && fs.existsSync(STATE)) {
  vast = await (await browser.newContext({ storageState: STATE, viewport: { width: 1280, height: 720 } })).newPage();
  await vast.goto('https://cloud.vast.ai/instances/', { waitUntil: 'domcontentloaded' });
} else log('ไม่มี storage state ของ Vast.ai → ช่อง 1 จะว่าง');

const count = {}; for (const p of PHASES) count[p] = fs.readdirSync(FRAMES).filter((f) => f.startsWith(p + '_')).length;
async function cycle() {
  const t = Date.now();
  if (vast) {
    try {
      await vast.reload({ waitUntil: 'domcontentloaded' }); await vast.waitForTimeout(3500);
      const n = await vast.evaluate(BLUR);
      await vast.screenshot({ path: path.join(SHOTS, 'vast.tmp.jpg'), type: 'jpeg', quality: 70 });
      fs.renameSync(path.join(SHOTS, 'vast.tmp.jpg'), path.join(SHOTS, 'vast.jpg'));
      if (/login|signin/i.test(vast.url())) log('⚠ Vast.ai เด้งไปหน้า login: storage state หมดอายุ');
      else log(`vast.jpg (เบลอ ${n} จุด)`);
    } catch (e) { log('vast:', e.message.split('\n')[0]); }
  }
  await dash.waitForTimeout(2500);   // ให้ dashboard โหลด vast.jpg และ /status รอบล่าสุด
  const phase = await dash.locator('#phase').textContent().catch(() => '-');
  if (PHASES.includes(phase)) {
    count[phase] += 1; const name = `${phase}_${String(count[phase]).padStart(4, '0')}.jpg`, file = path.join(FRAMES, name);
    await dash.screenshot({ path: file, type: 'jpeg', quality: 70 });
    const kb = Math.round(fs.statSync(file).size / 1024);
    log(`${name} ${kb} KB${kb > 150 ? ' ⚠ เกิน 150 KB' : ''}`);
    if (COPY) exec(COPY.replaceAll('{file}', file), (err) => err && log('copy ล้ม:', name, err.message.split('\n')[0]));
  } else log(`phase=${phase} → ไม่จับเฟรม`);
  return Date.now() - t;
}
do { const used = await cycle(); if (!ONCE) await new Promise((r) => setTimeout(r, Math.max(0, EVERY - used))); } while (!ONCE);
await browser.close();
