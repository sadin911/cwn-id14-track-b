// vast_backcheck.mp4 (ขั้นที่ 7 ลำดับ 4) — อัดภายใน 60 นาทีหลังลบเครื่อง: หน้า Billing (รายการของ instance) → หน้า Instances ที่ว่าง
// มุมจอมีนาฬิกา UTC + nonce + ป้ายเครื่อง · เบลออีเมล ยอดเงินคงเหลือ และ key ด้วย blur.js ทุก 0.5 วินาที
// usage: node backcheck.mjs --state ~/.cwn/vast_state.json --nonce <nonce> --tag <tag> --instance <id> --out DIR
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH || '../../test/e2e/node_modules/playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const STATE = arg('state'), NONCE = arg('nonce'), TAG = arg('tag'), INST = arg('instance', ''), OUT = arg('out');
const BLUR = fs.readFileSync(new URL('./blur.js', import.meta.url), 'utf8');
const overlay = `(() => { const go = () => { if (!document.body) return setTimeout(go, 100);
  const d = document.createElement('div'); d.id = 'hw-clock';
  d.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483647;background:rgba(15,20,25,.88);color:#4cc2ff;font:600 15px ui-monospace,Menlo,monospace;padding:8px 12px;border-radius:6px;pointer-events:none';
  document.body.appendChild(d); const p = (n) => String(n).padStart(2, '0');
  setInterval(() => { const t = new Date(); d.textContent = t.getUTCFullYear() + '-' + p(t.getUTCMonth() + 1) + '-' + p(t.getUTCDate()) + ' ' + p(t.getUTCHours()) + ':' + p(t.getUTCMinutes()) + ':' + p(t.getUTCSeconds()) + ' UTC · nonce ${NONCE} · ${TAG}'; }, 200);
  setInterval(() => { try { (0, eval)(${JSON.stringify(BLUR)}); } catch (e) {} }, 500); }; go(); })();`;
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1280, height: 720 }, recordVideo: { dir: OUT, size: { width: 1280, height: 720 } } });
await ctx.addInitScript(overlay);
const page = await ctx.newPage();
await page.goto('https://cloud.vast.ai/billing/', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(6000);
const th = page.getByText('Transaction History').first();
await th.scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(1500);
if (INST) await page.getByText(INST).first().scrollIntoViewIfNeeded().catch(() => {});
await page.waitForTimeout(9000);
await page.goto('https://cloud.vast.ai/instances/', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(9000);
const v = page.video(); await ctx.close(); const webm = path.join(OUT, 'vast_backcheck.webm'); fs.renameSync(await v.path(), webm);
console.log('saved', webm); await browser.close();
