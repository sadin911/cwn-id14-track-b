// ภาพหลักฐานเพิ่ม (แทร็ก B): (ก) /results หลังรีสตาร์ต web (รันต่อจาก ch04c.mjs 3 ทันที) · (ข) /report ด้วยคุกกี้ปลอมที่ลงนามด้วยค่าเริ่มต้นในซอร์ส
import { chromium, BASE, cookieOf, sleep, SHOTS, log, sourceDefaultSecret } from './common.mjs';
import crypto from 'node:crypto';
import path from 'node:path';
const browser = await chromium.launch();
const which = process.argv[2];
if (!which || which === 'stuck') {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1100, height: 620 } });
  await ctx.addCookies([{ name: 'hw_session', value: (await cookieOf('staff1')).split('=')[1], url: BASE }]);
  const p = await ctx.newPage(); await p.goto('/results'); await sleep(2000);
  log('stuck rows:', await p.locator('[data-testid=result-row][data-status=PROCESSING]').count());
  await p.screenshot({ path: path.join(SHOTS, 'ch04-03-stuck-processing-after-web-restart.png') });
}
if (!which || which === 'forged') {
  const pl = Buffer.from(JSON.stringify({ u: 'reviewer1', t: Date.now() })).toString('base64url');
  const v = pl + '.' + crypto.createHmac('sha256', sourceDefaultSecret()).update(pl).digest('hex');
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1000, height: 520 } });
  await ctx.addCookies([{ name: 'hw_session', value: v, url: BASE }]);
  const p = await ctx.newPage(); await p.goto('/report'); await sleep(1500);
  log('forged → url', new URL(p.url()).pathname, '· report-row', await p.getByTestId('report-row').count());
  await p.screenshot({ path: path.join(SHOTS, 'ch02-04-forged-cookie-opens-report.png') });
}
await browser.close();
