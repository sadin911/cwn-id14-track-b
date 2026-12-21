// CH-05 · การปัดเศษ วันที่ และคิวของรายงาน (แทร็ก B · ดัดแปลงจาก ch04/ch05 ของแทร็ก A) — seed ผ่าน API แล้วอ่าน /report (Playwright) · /api/report · /api/report/csv
// อาร์กิวเมนต์: report (ข้อ 1–7) · queue (ข้อ 8) · ไม่ใส่ = ทั้งหมด
import { chromium, BASE, reset, pause, cookieOf, batch, api, results, waitFinal, jpg, sleep, log, dc, telemetry, SHOTS } from './common.mjs';
const only = process.argv[2];
const AD = await cookieOf('admin1');
import path from 'node:path';
const S = { U1: await cookieOf('staff1'), U2: await cookieOf('staff2') }; const R = await cookieOf('reviewer1');
const NAME = { OK: 'n10000_v700_g10700_m0_o', ALERT: 'n10000_v700_g10700_m2_a', WARN: 'n10000_v700_g10700_m1_w', INVALID: 'n10000_v700_g0_m0_i' };
async function seed(unit, spec) { // spec = {OK: n, ALERT: n, ...}
  const files = []; for (const [st, n] of Object.entries(spec)) for (let i = 0; i < n; i++) files.push(jpg(`${NAME[st]}_${unit}_${String(i).padStart(3, '0')}.jpg`));
  for (let i = 0; i < files.length; i += 30) { while ((await telemetry(AD)).pending > 165) await sleep(300); const r = await batch(S[unit], files.slice(i, i + 30)); if (r.status !== 201) log('  seed fail', r.status, r.json); }
  return files.length;
}
if (!only || only === 'report') {
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1100, height: 420 } });
await ctx.addCookies([{ name: 'hw_session', value: R.split('=')[1], url: BASE }]);
const page = await ctx.newPage();
async function uiRows(date) {
  await page.goto('/report');
  if (date !== undefined) await page.getByTestId('report-date').fill(date);
  await sleep(2600);
  return page.getByTestId('report-row').evaluateAll((els) => els.map((e) => `${e.dataset.unit}: rate=${e.dataset.okRate} alert=${e.dataset.alert} total=${e.dataset.total} ok/warn/alert/inv/err=${e.dataset.nOk}/${e.dataset.nWarn}/${e.dataset.nAlert}/${e.dataset.nInvalid}/${e.dataset.nError}`));
}
const csv = async (q = '') => (await api('GET', '/api/report/csv' + q, R)).text.trim().split('\n').join(' | ');

log('#1 x.x5: U1 = 1 OK + 15 ALERT (6.25) · U2 = 3 OK + 13 ALERT (18.75)');
await reset();
let n = (await seed('U1', { OK: 1, ALERT: 15 })) + (await seed('U2', { OK: 3, ALERT: 13 }));
await waitFinal(R, n);
log('  UI:', (await uiRows()).join(' || '));
log('  CSV:', await csv());
await page.screenshot({ path: path.join(SHOTS, 'ch05-01-report-rounding-6.3-18.8.png') });

log('\n#2a U1 = 107 OK + 27 ALERT (79.85 → 79.9) · U2 = 109 OK + 27 ALERT (80.15 → 80.1)');
await reset();
n = (await seed('U1', { OK: 107, ALERT: 27 })) + (await seed('U2', { OK: 109, ALERT: 27 }));
await waitFinal(R, n, 120000);
log('  UI:', (await uiRows()).join(' || '));
log('  CSV:', await csv());
log('#2b U1 = 4 OK + 1 ALERT (80.0)');
await reset();
n = await seed('U1', { OK: 4, ALERT: 1 });
await waitFinal(R, n);
log('  UI:', (await uiRows()).join(' || '));

log('\n#3 ค่าจริงใกล้ 80 ที่ปัดเป็น 80.0: U1 = 323 OK + 81 ALERT (79.950) · U2 = 403 OK + 101 ALERT (79.960)');
await reset();
n = (await seed('U1', { OK: 323, ALERT: 81 })) + (await seed('U2', { OK: 403, ALERT: 101 }));
await waitFinal(R, n, 180000);
log('  UI:', (await uiRows()).join(' || '));
log('  CSV:', await csv());
await page.screenshot({ path: path.join(SHOTS, 'ch05-03-report-79.95-79.96-not-red.png') });

log('\n#2c (ต่อ) U1 = 9 OK + 1 ALERT (90.0) เป็นข้อมูลตั้งต้นของข้อ 6');
await reset();
n = await seed('U1', { OK: 9, ALERT: 1 });
await waitFinal(R, n);
log('  UI:', (await uiRows()).join(' || '));

log('\n#6 แก้ผลเป็น INVALID / แก้กลับ / แก้รายการ ERROR (ต่อจาก 9 OK + 1 ALERT ของ U1)');
let rows = await results(R);
const alertRow = rows.find((r) => r.status === 'ALERT');
const ov = (id, status) => api('POST', `/api/items/${id}/override`, R, { json: { status, reason: 'สำรวจผลต่อรายงาน CH-05' } }).then((r) => r.status);
log('  ALERT → INVALID:', await ov(alertRow.id, 'INVALID'), '|', (await uiRows())[0]);
const okRow = rows.find((r) => r.status === 'OK');
log('  OK → INVALID อีก 1:', await ov(okRow.id, 'INVALID'), '|', (await uiRows())[0]);
log('  INVALID → ALERT (กลับค่าเดิม):', await ov(alertRow.id, 'ALERT'), '|', (await uiRows())[0]);
log('  INVALID → OK (กลับค่าเดิม):', await ov(okRow.id, 'OK'), '|', (await uiRows())[0]);
await batch(S.U1, [jpg('poison_n10000_v700_g10700_m0_e.jpg')]);
rows = await waitFinal(R, 11);
const errRow = rows.find((r) => r.status === 'ERROR');
log('  เพิ่ม poison → ERROR:', (await uiRows())[0]);
log('  ERROR → OK:', await ov(errRow.id, 'OK'), '|', (await uiRows())[0]);
log('  ERROR(แก้แล้ว) → ERROR? (ไม่อยู่ในรายการที่เลือกได้):', await ov(errRow.id, 'ERROR'));
log('  CSV:', await csv());

log('\n#4 ใกล้เที่ยงคืนเวลาไทย: แก้ created_at ของ 2 รายการด้วย psql (23:59:59 และ 00:00:00 เวลาไทย)');
await reset();
await seed('U1', { OK: 2 });
rows = await waitFinal(R, 2);
const [a, b] = rows.map((r) => r.id).sort((x, y) => x - y);
const sql = `UPDATE items SET created_at='2026-12-20 16:59:59.999+00' WHERE id=${a}; UPDATE items SET created_at='2026-12-20 17:00:00+00' WHERE id=${b};`;
log('  psql:', dc(`exec -T db psql -U hw -d hw -c "${sql}"`).trim().replace(/\n/g, ' '));
for (const d of ['2026-12-20', '2026-12-21']) { log(`  ${d} UI:`, (await uiRows(d))[0], '| API:', JSON.stringify((await api('GET', '/api/report?date=' + d, R)).json.rows[0]).slice(0, 80)); }

log('\n#5 เลือกวันที่ไม่มีข้อมูล');
log('  2026-01-01 UI:', (await uiRows('2026-01-01')).join(' || '));
await page.screenshot({ path: path.join(SHOTS, 'ch05-05-report-other-date-NA.png') });
const href = await page.getByTestId('report-export-csv').getAttribute('href');
log('  ลิงก์ CSV หลังเปลี่ยนวัน:', href);
log('  ล้างช่องวันที่ (ค่าว่าง) UI:', (await uiRows('')).join(' || '), '· ลิงก์ CSV:', await page.getByTestId('report-export-csv').getAttribute('href'));

log('\n#7 วันที่รูปแบบผิด');
for (const d of ['2026-13-45', '2026-02-30', '2026-2-3', 'abc', '20261221', "2026-12-21'", '0000-00-00', '9999-12-31']) {
  const r1 = await api('GET', '/api/report?date=' + encodeURIComponent(d), R); const r2 = await api('GET', '/api/report/csv?date=' + encodeURIComponent(d), R);
  log(`  ${d}: /api/report ${r1.status} ${r1.text.slice(0, 60)} · csv ${r2.status}`);
}
await browser.close();
}

if (!only || only === 'queue') {
const S1 = S.U1; const S2 = S.U2;
const files = (n, tag) => Array.from({ length: n }, (_, i) => jpg(`n10000_v700_g10700_m0_${tag}_${String(i).padStart(3, '0')}.jpg`));
async function fillTo(P) { let k = 0; while (k < P) { const n = Math.min(30, P - k); const r = await batch(S1, files(n, `f${k}`)); if (r.status !== 201) throw new Error('fill ' + r.status); k += n; } }
log('#8a P = 190 · staff1 กับ staff2 ส่งปกติชุดละ 8 พร้อมกัน (แยกกันผ่านได้ · รวมกันเกิน) · ทำ 5 รอบ');
for (let t = 0; t < 5; t++) {
  await reset(); await pause(true); await fillTo(190);
  const [a, b] = await Promise.all([batch(S1, files(8, `c1_${t}`)), batch(S2, files(8, `c2_${t}`))]);
  const p = (await telemetry(AD)).pending;
  log(`  รอบ ${t + 1}: staff1 ${a.status}${a.headers['retry-after'] ? ' RA=' + a.headers['retry-after'] : ''} · staff2 ${b.status}${b.headers['retry-after'] ? ' RA=' + b.headers['retry-after'] : ''} · pending หลัง = ${p}`);
}
log('  รอบพิเศษ: P = 190 · ส่งพร้อมกัน 10 คำขอ (staff1/staff2 สลับ) ชุดละ 2');
await reset(); await pause(true); await fillTo(190);
const rs = await Promise.all(Array.from({ length: 10 }, (_, i) => batch(i % 2 ? S2 : S1, files(2, `m${i}`))));
log('   สถานะ:', rs.map((r) => r.status).join(','), '· pending หลัง =', (await telemetry(AD)).pending);

log('\n#8b Retry-After ที่ P = 200');
await reset(); await pause(true); await fillTo(200);
for (const n of [1, 8, 9, 16, 17, 24, 25, 30]) { const r = await batch(S2, files(n, `ra${n}`)); log(`  n=${n} (P+n−200=${n}) → ${r.status} Retry-After=${r.headers['retry-after']} · ${r.json?.error ?? ''}`); }
log('  P = 195 · n=14 (เกิน 9):', await (async () => { await reset(); await pause(true); await fillTo(195); const r = await batch(S1, files(14, 'x')); return `${r.status} RA=${r.headers['retry-after']}`; })());
const r31 = await batch(S1, files(31, 'y'));
log('  P = 195 · n=31 (เกิน G1 ด้วย):', r31.status, r31.json?.error);
const ru = await batch(S1, files(5, 'urg'), true);
log('  P = 195 · ชุดด่วน 5:', ru.status, '· pending =', (await telemetry(AD)).pending);
// หน้าเว็บ: ข้อความ 429
const browser2 = await chromium.launch();
const ctx2 = await browser2.newContext({ baseURL: BASE, viewport: { width: 1000, height: 460 } });
await ctx2.addCookies([{ name: 'hw_session', value: S2.split('=')[1], url: BASE }]);
const page2 = await ctx2.newPage(); await page2.goto('/submit');
await page2.getByTestId('submit-files').setInputFiles(files(17, 'ui'));
await page2.getByTestId('submit-send').click();
await page2.getByTestId('submit-error').waitFor();
log('  หน้าเว็บ (P=195, n=17):', await page2.getByTestId('submit-error').innerText());
await page2.screenshot({ path: path.join(SHOTS, 'ch05-08-retry-after-ui.png') });
await browser2.close();

log('\n#8c P + n = 199 / 200 / 201 (P = 190)');
for (const n of [9, 10, 11]) { await reset(); await pause(true); await fillTo(190); const r = await batch(S1, files(n, `e${n}`)); log(`  P=190 n=${n} (P+n=${190 + n}) → ${r.status}${r.headers['retry-after'] ? ' Retry-After=' + r.headers['retry-after'] : ''} · pending หลัง = ${(await telemetry(AD)).pending}`); }
await reset();
}
