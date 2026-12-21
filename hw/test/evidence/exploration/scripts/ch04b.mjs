// CH-04 (แทร็ก B · ดัดแปลงจากสคริปต์ของแทร็ก A) ข้อ 1 (ภาพ /telemetry) · 2 (ซ้ำแบบรอพ้น fail_timeout) · 6 (data-state กลับเป็น up เมื่อมีงานไหลผ่าน)
import { chromium, BASE, reset, cookieOf, batch, waitFinal, jpg, sleep, log, dc, telemetry, SHOTS } from './common.mjs';
import path from 'node:path';
const ck = await cookieOf('staff1'); const ad = await cookieOf('admin1');
const sum = (rows) => { const c = {}; for (const r of rows) { const k = `${r.status}/a${r.attempts}`; c[k] = (c[k] || 0) + 1; } return JSON.stringify(c); };

log('#1 ภาพ /telemetry หลังทั้งสองตัวล้ม');
await reset();
dc('stop mock-ai-0 mock-ai-1');
await batch(ck, [jpg('n10000_v700_g10700_m0_down.jpg')]);
const r1 = await waitFinal(ck, 1);
log('  ', r1.map((r) => `${r.status}/a${r.attempts}/upstream=${r.upstream}/${r.error}`).join(' '));
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1000, height: 560 } });
await ctx.addCookies([{ name: 'hw_session', value: ad.split('=')[1], url: BASE }]);
const page = await ctx.newPage(); await page.goto('/telemetry'); await sleep(2000);
log('  upstream-row:', JSON.stringify(await page.getByTestId('upstream-row').evaluateAll((els) => els.map((e) => ({ ...e.dataset })))));
await page.screenshot({ path: path.join(SHOTS, 'ch04-01-telemetry-phantom-ai-row.png') });

log('\n#2 เปิดทั้งสองตัวกลับ · ส่ง 8 รายการที่ 1, 5, 12 วินาทีหลังเปิด');
dc('start mock-ai-0 mock-ai-1');
const t0 = Date.now();
for (const wait of [1000, 5000, 12000]) {
  await sleep(t0 + wait - Date.now());
  await reset();
  await batch(ck, Array.from({ length: 8 }, (_, i) => jpg(`n10000_v700_g10700_m0_rec_${i}.jpg`)));
  log(`  +${wait / 1000}s:`, sum(await waitFinal(ck, 8)));
}

log('\n#6 หยุด mock-ai-1 → ส่ง 10 → เปิดกลับ → รอ 12 วินาที → ส่ง 20');
await sleep(12000);
await reset();
dc('stop mock-ai-1');
await sleep(1000);
await batch(ck, Array.from({ length: 10 }, (_, i) => jpg(`n10000_v700_g10700_m0_s_${i}.jpg`)));
log('  ระหว่างหยุด:', sum(await waitFinal(ck, 10)), JSON.stringify((await telemetry(ad)).upstreams));
dc('start mock-ai-1');
await sleep(3000);
log('  เปิดกลับ 3 วินาที (ไม่มีงาน):', JSON.stringify((await telemetry(ad)).upstreams));
await sleep(9000);
await batch(ck, Array.from({ length: 20 }, (_, i) => jpg(`n10000_v700_g10700_m0_r_${i}.jpg`)));
log('  หลังส่ง 20:', sum(await waitFinal(ck, 30)), JSON.stringify((await telemetry(ad)).upstreams));
await page.goto('/telemetry'); await sleep(1500);
log('  upstream-row:', JSON.stringify(await page.getByTestId('upstream-row').evaluateAll((els) => els.map((e) => ({ ...e.dataset })))));
await browser.close();
