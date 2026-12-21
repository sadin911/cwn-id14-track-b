// CH-04 (แทร็ก B · ดัดแปลงจากสคริปต์ของแทร็ก A) ข้อ 1 · 2 · 6 — หยุด mock-ai ทั้งสองตัว / เปิดกลับระหว่างลองซ้ำ / data-state
import { reset, cookieOf, batch, results, waitFinal, jpg, sleep, log, dc, telemetry } from './common.mjs';
const ck = await cookieOf('staff1'); const ad = await cookieOf('admin1');
const brief = (rows) => rows.map((r) => `${r.name.replace('n10000_v700_g10700_m0_', '')}:${r.status}/a${r.attempts}/${r.upstream ?? '-'}/${(r.error ?? '').slice(0, 20)}`).join(' ');

log('#1 หยุดทั้งสองตัวแล้วส่ง 3 รายการ');
await reset();
dc('stop mock-ai-0 mock-ai-1');
let t0 = Date.now();
await batch(ck, [0, 1, 2].map((i) => jpg(`n10000_v700_g10700_m0_both_${i}.jpg`)));
let rows = await waitFinal(ck, 3, 90000);
log('  ใช้เวลา', Date.now() - t0, 'ms:', brief(rows));
log('  telemetry:', JSON.stringify(await telemetry(ad)));

log('\n#2 หยุดทั้งสองตัว ส่ง 30 รายการ แล้วเปิด mock-ai-0 กลับทันที');
await reset();
t0 = Date.now();
await batch(ck, Array.from({ length: 30 }, (_, i) => jpg(`n10000_v700_g10700_m0_mid_${String(i).padStart(2, '0')}.jpg`)));
await sleep(300);
dc('start mock-ai-0');
log('  start mock-ai-0 หลังส่ง', Date.now() - t0, 'ms');
rows = await waitFinal(ck, 30, 120000);
const cnt = {}; for (const r of rows) { const k = `${r.status}/a${r.attempts}`; cnt[k] = (cnt[k] || 0) + 1; }
log('  ใช้เวลา', Date.now() - t0, 'ms · สรุป', JSON.stringify(cnt));
log('  ตัวอย่าง:', brief(rows.slice(0, 6)));
log('  telemetry:', JSON.stringify(await telemetry(ad)));

log('\n#2b รอ 12 วินาที (เกิน fail_timeout 10s) แล้วส่งใหม่ 6 รายการ (mock-ai-1 ยังหยุด)');
await sleep(12000);
await reset();
await batch(ck, Array.from({ length: 6 }, (_, i) => jpg(`n10000_v700_g10700_m0_after_${i}.jpg`)));
rows = await waitFinal(ck, 6);
log('  ', brief(rows));
log('  telemetry:', JSON.stringify(await telemetry(ad)));

log('\n#6 เปิด mock-ai-1 กลับ แล้วส่ง 20 รายการ ดู data-state');
dc('start mock-ai-1');
await sleep(3000);
await batch(ck, Array.from({ length: 20 }, (_, i) => jpg(`n10000_v700_g10700_m0_back_${i}.jpg`)));
await waitFinal(ck, 26);
log('  telemetry ทันที:', JSON.stringify(await telemetry(ad)));
await sleep(31000);
log('  telemetry หลัง 31 วินาที (ไม่มีงาน):', JSON.stringify(await telemetry(ad)));
