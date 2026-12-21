// CH-02 · สิทธิ์ตามบทบาท (แทร็ก B) — เรียก API ตรงด้วยคุกกี้ของแต่ละบทบาท + เปิดหน้าเว็บด้วย Playwright · ดัดแปลงจากสคริปต์ของแทร็ก A
import { chromium, reset, pause, cookieOf, api, batch, results, waitFinal, jpg, sleep, SHOTS, BASE, log, sourceDefaultSecret } from './common.mjs';
import crypto from 'node:crypto';
import path from 'node:path';
await reset();
const C = {};
for (const u of ['staff1', 'staff2', 'reviewer1', 'admin1']) C[u] = await cookieOf(u);
// seed: U1 2 รายการ · U2 2 รายการ
await batch(C.staff1, [jpg('n10000_v700_g10700_m0_u1a.jpg'), jpg('n10000_v700_g10800_m0_u1b.jpg')]);
await batch(C.staff2, [jpg('n10000_v700_g10700_m0_u2a.jpg'), jpg('n10000_v700_g10700_m0_u2b.jpg')]);
const all = await waitFinal(C.reviewer1, 4);
const u1 = all.filter((r) => r.unit === 'U1'); const u2 = all.filter((r) => r.unit === 'U2');
log('seed:', all.map((r) => `${r.id}:${r.unit}:${r.status}`).join(' '));
const id1 = u1[0].id;

log('\n#1 /api/items/<id>/image');
for (const u of ['staff1', 'staff2', 'reviewer1', 'admin1']) { const r = await api('GET', `/api/items/${id1}/image`, C[u]); log(`  ${u} -> U1 item ${id1}:`, r.status, r.headers['content-type']); }
log('  ไม่ล็อกอิน:', (await api('GET', `/api/items/${id1}/image`)).status);
for (const bad of ['999999', 'abc', '-1', '1.5']) { const r = await api('GET', `/api/items/${bad}/image`, C.staff1); log(`  staff1 id=${bad}:`, r.status, r.text.slice(0, 80)); }

log('\n#2 GET /api/items/<id>/override (ประวัติ)');
await api('POST', `/api/items/${u1[0].id}/override`, C.reviewer1, { json: { status: 'OK', reason: 'ทดลองแก้เพื่อสำรวจสิทธิ์' } });
for (const u of ['staff1', 'staff2', 'reviewer1', 'admin1']) { const r = await api('GET', `/api/items/${id1}/override`, C[u]); log(`  ${u}:`, r.status, JSON.stringify(r.json).slice(0, 140)); }
log('  reviewer1 POST id=abc:', JSON.stringify(await api('POST', '/api/items/abc/override', C.reviewer1, { json: { status: 'OK', reason: 'ทดลองแก้เพื่อสำรวจสิทธิ์' } }).then((r) => [r.status, r.json])));
log('  reviewer1 POST id=999999:', JSON.stringify(await api('POST', '/api/items/999999/override', C.reviewer1, { json: { status: 'OK', reason: 'ทดลองแก้เพื่อสำรวจสิทธิ์' } }).then((r) => [r.status, r.json])));
log('  reviewer1 GET id=abc:', (await api('GET', '/api/items/abc/override', C.reviewer1)).status);

log('\n#3 /telemetry');
const browser = await chromium.launch();
for (const u of ['staff1', 'staff2', 'reviewer1', 'admin1', null]) {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1000, height: 640 } });
  if (u) await ctx.addCookies([{ name: 'hw_session', value: C[u].split('=')[1], url: BASE }]);
  const page = await ctx.newPage();
  const out = [];
  for (const p of ['/', '/submit', '/results', '/report', '/telemetry']) { await page.goto(p); out.push(`${p}→${new URL(page.url()).pathname}`); }
  log(`  [#3/#5] ${u ?? 'ไม่ล็อกอิน'}:`, out.join(' '));
  if (u === 'reviewer1') { await page.goto('/telemetry'); await sleep(1500); await page.screenshot({ path: path.join(SHOTS, 'ch02-03-reviewer1-telemetry.png') }); }
  const apis = [];
  for (const p of ['/api/results', '/api/report', '/api/report/csv', '/api/telemetry']) apis.push(`${p}=${(await api('GET', p, u ? C[u] : undefined)).status}`);
  log('       API:', apis.join(' '));
  await ctx.close();
}

log('\n#4 คุกกี้ถูกแก้ / หลังออกจากระบบ');
const [p, s] = C.staff1.split('=')[1].split('.');
const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
log('  payload ของคุกกี้ staff1:', JSON.stringify(payload));
const swapped = Buffer.from(JSON.stringify({ ...payload, u: 'reviewer1' })).toString('base64url') + '.' + s;
log('  เปลี่ยน u เป็น reviewer1 แต่ใช้ลายเซ็นเดิม:', (await api('GET', '/api/results', 'hw_session=' + swapped)).status);
log('  ลายเซ็นตัดตัวท้าย:', (await api('GET', '/api/results', 'hw_session=' + p + '.' + s.slice(0, -1) + '0')).status);
log('  ค่าขยะ:', (await api('GET', '/api/results', 'hw_session=garbage')).status);
// ลองลงนามด้วยค่าเริ่มต้นของ SESSION_SECRET ที่อยู่ในซอร์ส (lib/config.js) — compose ไม่ได้ส่ง SESSION_SECRET
const secret = sourceDefaultSecret();
const forgeP = Buffer.from(JSON.stringify({ u: 'reviewer1', t: Date.now() })).toString('base64url');
const forged = 'hw_session=' + forgeP + '.' + crypto.createHmac('sha256', secret).update(forgeP).digest('hex');
const fr = await api('GET', '/api/results', forged);
log('  คุกกี้ปลอม reviewer1 ลงนามด้วยค่าเริ่มต้นในซอร์ส:', fr.status, 'role=', fr.json?.role, 'rows=', fr.json?.rows?.length);
const lo = await api('POST', '/api/logout', C.staff2);
log('  logout staff2:', lo.status, 'set-cookie:', lo.headers['set-cookie']);
log('  ใช้คุกกี้ staff2 เดิมหลัง logout -> /api/results:', (await api('GET', '/api/results', C.staff2)).status);
const oldP = Buffer.from(JSON.stringify({ u: 'staff1', t: 0 })).toString('base64url');
log('  คุกกี้ t=0 (ปี 1970) ลงนามถูก:', (await api('GET', '/api/results', 'hw_session=' + oldP + '.' + crypto.createHmac('sha256', secret).update(oldP).digest('hex'))).status);

log('\n#6 แก้ผลรายการ QUEUED/PROCESSING');
await pause(true);
const q = await batch(C.staff1, [jpg('n10000_v700_g10700_m0_q.jpg')]);
const qrow = (await results(C.reviewer1)).find((r) => r.name === 'n10000_v700_g10700_m0_q.jpg');
log('  สถานะ:', qrow.status, '-> POST override:', JSON.stringify(await api('POST', `/api/items/${qrow.id}/override`, C.reviewer1, { json: { status: 'OK', reason: 'ทดลองแก้ตอนยังอยู่ในคิว' } }).then((r) => [r.status, r.json])));
const bctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1000, height: 640 } });
await bctx.addCookies([{ name: 'hw_session', value: C.reviewer1.split('=')[1], url: BASE }]);
const bp = await bctx.newPage(); await bp.goto('/results'); await sleep(1500);
const rowsUI = await bp.getByTestId('result-row').evaluateAll((els) => els.map((e) => ({ item: e.dataset.item, st: e.dataset.status, btn: !!e.querySelector('[data-testid=override-open]') })));
log('  ปุ่ม override-open บน /results:', JSON.stringify(rowsUI));
await pause(false);
await browser.close();
