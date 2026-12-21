// ล็อกอิน Vast.ai ด้วยตัวเอง 1 ครั้ง แล้วเก็บ storage state ไว้นอก repository (chmod 600) · ห้าม commit · ห้ามคัดลอกขึ้นเครื่องที่เช่า
// usage: node login.mjs ~/.cwn/vast_state.json   → เบราว์เซอร์เปิดขึ้น ให้ล็อกอินเอง เมื่อเห็นหน้า Instances สคริปต์จะบันทึกแล้วปิดเอง
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH || '../../test/e2e/node_modules/playwright');
const out = process.argv[2] || path.join(process.env.HOME, '.cwn', 'vast_state.json');
fs.mkdirSync(path.dirname(out), { recursive: true, mode: 0o700 });
const browser = await chromium.launch({ headless: false });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
await page.goto('https://cloud.vast.ai/instances/');
console.log(`ล็อกอินในหน้าต่างที่เปิดขึ้น (รอได้สูงสุด 10 นาที) · บันทึกทันที: touch ${out}.save`);
const t0 = Date.now();
while (Date.now() - t0 < 600000) {
  await page.waitForTimeout(3000);
  const loggedIn = await page.evaluate(() => !document.querySelector('input[type="password"]') && /instances/i.test(location.href)
    && /\$\s?\d|credit|balance|billing/i.test(document.body.innerText)).catch(() => false);
  if (loggedIn && Date.now() - t0 > 15000) break;
  if (fs.existsSync(out + '.save')) { fs.unlinkSync(out + '.save'); break; }   // touch <out>.save เพื่อบันทึกทันที
}
await ctx.storageState({ path: out }); fs.chmodSync(out, 0o600);
console.log('บันทึก storage state แล้ว:', out);
await browser.close();
