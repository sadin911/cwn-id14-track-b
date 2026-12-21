// TC ของกติกากลาง G1–G12 · บัญชี · Load balance · Failover (โหมดจำลอง)
const { execSync } = require('child_process');
const fs = require('fs'); const path = require('path');
const { test, expect, jpg, pngOfSize, many, reset, pause, login, submitUI, rows, rowData, settled, apiBatch, videoSaver } = require('./helpers');
const OUT = path.join(__dirname, '..', 'evidence');
const APP = path.join(__dirname, '..', '..', 'app');
test.beforeEach(async ({ request }) => reset(request));
test.afterEach(videoSaver(OUT));
const ok = 'n10000_v700_g10700_m0';

test('TC-AUTH-1 ล็อกอินได้ครบ 4 บัญชี ไปหน้าแรกของบทบาท · รหัสผิดเข้าไม่ได้', async ({ page }) => {
  for (const [u, url] of [['staff1', /\/submit/], ['staff2', /\/submit/], ['reviewer1', /\/results/], ['admin1', /\/telemetry/]]) {
    await login(page, u); await expect(page).toHaveURL(url);
    await page.getByTestId('logout').click(); await expect(page).toHaveURL(/\/login/);
  }
  await login(page, 'staff1', 'wrong-pass', false);
  await expect(page.getByTestId('login-error')).toBeVisible(); await expect(page).toHaveURL(/\/login/);
});
test('TC-AUTH-2 build-stamp แสดงทุกหน้า (tag · mode · commit · เวลา UTC)', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByTestId('build-stamp')).toContainText(/hw-14b-.*mock.*\d{4}-\d\d-\d\dT.*Z/);
});

test('TC-HEALTH-1 GET /api/health ตอบ 200 {"status":"ok"} โดยไม่ต้องล็อกอิน', async ({ page, request }) => {
  const r = await request.get('/api/health');
  expect(r.status()).toBe(200); expect(await r.json()).toEqual({ status: 'ok' });
  await page.goto('/api/health'); await expect(page.locator('body')).toContainText('"status":"ok"');
});
test('TC-G1-1 ชุด 30 รูปรับได้ ได้ผลครบ', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, many(30, ok));
  await expect(page.getByTestId('submit-ok')).toBeVisible();
  await page.goto('/results'); const d = await settled(page, 30); expect(d.every((r) => r.status === 'OK')).toBe(true);
});
test('TC-G1-2 ชุด 31 รูปถูกปฏิเสธทั้งชุด ไม่มีรายการถูกบันทึก', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, many(31, ok));
  await expect(page.getByTestId('submit-error')).toContainText('30');
  await page.goto('/results'); await expect(rows(page)).toHaveCount(0);
});
test('TC-G1-3 ไม่เลือกรูปเลยส่งไม่ได้', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, []);
  await expect(page.getByTestId('submit-error')).toBeVisible();
});
test('TC-G2-1 ไฟล์ขนาด 5×1024×1024 ไบต์พอดี รับได้', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, [pngOfSize('exact.png', 5 * 1024 * 1024)]);
  await expect(page.getByTestId('submit-ok')).toBeVisible();
});
test('TC-G2-2 ไฟล์เกิน 5 MB เพียง 1 ไบต์ ปฏิเสธ', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, [pngOfSize('over.png', 5 * 1024 * 1024 + 1)]);
  await expect(page.getByTestId('submit-error')).toContainText('5 MB');
});
test('TC-G2-4 ไฟล์ 5 MB − 1 ไบต์ (5,242,879) รับได้', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, [pngOfSize('under.png', 5 * 1024 * 1024 - 1)]);
  await expect(page.getByTestId('submit-ok')).toBeVisible();
  await page.goto('/results'); await settled(page, 1);
});
test('TC-G2-3 ไฟล์ผิดชนิดแม้ 1 ไฟล์ ปฏิเสธทั้งชุด', async ({ page }) => {
  await login(page, 'staff1');
  await submitUI(page, [jpg(ok), { name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') }, jpg(ok + '_b')]);
  await expect(page.getByTestId('submit-error')).toContainText('note.txt');
  await page.goto('/results'); await expect(rows(page)).toHaveCount(0);
});
test('TC-G3-1 ชุดด่วน 5 รูปรับได้ data-urgent=true', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, many(5, ok), { urgent: true });
  await expect(page.getByTestId('submit-ok')).toBeVisible();
  await page.goto('/results'); const d = await settled(page, 5); expect(d.every((r) => r.urgent === 'true')).toBe(true);
});
test('TC-G3-2 ชุดด่วน 6 รูปปฏิเสธทั้งชุด', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, many(6, ok), { urgent: true });
  await expect(page.getByTestId('submit-error')).toContainText('5');
  await page.goto('/results'); await expect(rows(page)).toHaveCount(0);
});
test('TC-G3-3 ชุดด่วน 1 รูป (ต่ำกว่าเพดาน 5) รับได้ data-urgent=true', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, many(1, ok), { urgent: true });
  await expect(page.getByTestId('submit-ok')).toBeVisible();
  await page.goto('/results'); const d = await settled(page, 1); expect(d[0].urgent).toBe('true');
});
test('TC-G4-1 ด่วนก่อนปกติแต่ไม่ติดกันเกิน 4 ขณะมีปกติรอ', async ({ page, request }) => {
  await login(page, 'staff1'); await pause(request, true);
  expect((await apiBatch(page, many(10, 'n10000_v700_g10700_m0_n'))).status()).toBe(201);
  expect((await apiBatch(page, many(5, 'n10000_v700_g10700_m0_u1'), true)).status()).toBe(201);
  expect((await apiBatch(page, many(5, 'n10000_v700_g10700_m0_u2'), true)).status()).toBe(201);
  await pause(request, false);
  await page.goto('/results'); const d = (await settled(page, 20)).sort((a, b) => a.seq - b.seq);
  const seq = d.map((r) => (r.urgent === 'true' ? 'U' : 'N')).join('');
  expect(seq).not.toMatch(/U{5}/);                  // ไม่มีด่วนติดกันเกิน 4 ขณะมีปกติรอ
  const third = seq.split('').reduce((acc, c, i) => { if (c === 'N' && acc.n < 3) { acc.n++; acc.i = i; } return acc; }, { n: 0, i: -1 }).i;
  expect(seq.slice(0, third).split('').filter((c) => c === 'U').length).toBe(10); // ด่วนครบ 10 ก่อนปกติรายการที่ 3
  expect(d.map((r) => +r.seq)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
});
async function pickOrder(page, request, normal, urgentBatches) { // หยุด Dispatcher → ส่งปกติก่อน แล้วด่วน → เปิด → ลำดับ U/N ตาม data-seq
  await login(page, 'staff1'); await pause(request, true);
  if (normal) expect((await apiBatch(page, many(normal, ok + '_n'))).status()).toBe(201);
  for (let b = 0; b < urgentBatches; b++) expect((await apiBatch(page, many(5, `${ok}_u${b}`), true)).status()).toBe(201);
  await pause(request, false);
  const n = normal + 5 * urgentBatches;
  await page.goto('/results'); const d = (await settled(page, n)).sort((a, b) => a.seq - b.seq);
  expect(d.map((r) => +r.seq)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
  return d.map((r) => (r.urgent === 'true' ? 'U' : 'N')).join('');
}
test('TC-G4-2 มีปกติรอ: ด่วนติดกัน 3 → ถัดไปยังเป็นด่วน · ติดกัน 4 → ถัดไปต้องเป็นปกติ (ปกติ 3 + ด่วน 5)', async ({ page, request }) => {
  expect(await pickOrder(page, request, 3, 1)).toBe('UUUUNUNN');
});
test('TC-G4-3 ไม่มีปกติรอ: ด่วนติดกันเกิน 4 ได้ (ปกติ 1 + ด่วน 10)', async ({ page, request }) => {
  expect(await pickOrder(page, request, 1, 2)).toBe('UUUUNUUUUUU');
});
test('TC-G5-1 fail2 ได้ผลปกติที่ครั้งที่ 3 · poison ได้ ERROR ครั้งที่ 3 · รายการอื่นไม่กระทบ', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, [jpg('fail2_' + ok), jpg('poison_' + ok), jpg(ok)]);
  await page.goto('/results'); const d = await settled(page, 3);
  const by = Object.fromEntries(d.map((r) => [r.item, r]));
  expect(by['fail2_' + ok + '.jpg']).toMatchObject({ status: 'OK', attempts: '3' });
  expect(by['poison_' + ok + '.jpg']).toMatchObject({ status: 'ERROR', attempts: '3' });
  expect(by[ok + '.jpg']).toMatchObject({ status: 'OK', attempts: '1' });
});
test('TC-G6-1 คิวปกติ 200 รับ · รายการที่ 201 ได้ 429 + Retry-After 60 · ชุดด่วนยังรับ', async ({ page, request }) => {
  await login(page, 'staff1'); await pause(request, true);
  for (let i = 0; i < 6; i++) expect((await apiBatch(page, many(30, `n10000_v700_g10700_m0_b${i}`))).status()).toBe(201);
  expect((await apiBatch(page, many(20, 'n10000_v700_g10700_m0_c'))).status()).toBe(201);   // P = 200 พอดี
  const r = await apiBatch(page, many(1, 'n10000_v700_g10700_m0_over'));                    // P + n = 201
  expect(r.status()).toBe(429); expect(r.headers()['retry-after']).toBe('60');
  expect((await apiBatch(page, many(2, 'n10000_v700_g10700_m0_u'), true)).status()).toBe(201);
  await submitUI(page, many(1, ok));                                                   // แสดงข้อความบนหน้าเว็บ
  await expect(page.getByTestId('submit-error')).toContainText('วินาที');
  await login(page, 'admin1'); await page.goto('/telemetry');
  await expect(page.getByTestId('telemetry-pending')).toHaveText('200');
});
test('TC-G6-2 P + n = 199 รับ · แล้ว P = 199 ส่ง 10 → 429 + Retry-After 120 (สูตร ⌈9 ÷ 8⌉ × 60)', async ({ page, request }) => {
  await login(page, 'staff1'); await pause(request, true);
  for (let i = 0; i < 6; i++) expect((await apiBatch(page, many(30, `${ok}_b${i}`))).status()).toBe(201);
  expect((await apiBatch(page, many(19, `${ok}_c`))).status()).toBe(201);                  // P + n = 180 + 19 = 199
  const r = await apiBatch(page, many(10, `${ok}_over`));                                    // P + n = 209
  expect(r.status()).toBe(429); expect(r.headers()['retry-after']).toBe('120');
  await submitUI(page, many(10, ok)); await expect(page.getByTestId('submit-error')).toContainText('120');
  await login(page, 'admin1'); await page.goto('/telemetry');
  await expect(page.getByTestId('telemetry-pending')).toHaveText('199');
});
test('TC-G8-1 แก้ผล: เหตุผล 9 ตัวอักษรไม่ได้ · 10 และ 11 ได้ · สถานะเดิมยังอยู่ · ผู้ส่งแก้ไม่ได้', async ({ page, browser }) => {
  await login(page, 'staff1'); await submitUI(page, [jpg('n10000_v700_g10700_m2')]);
  await page.goto('/results'); await settled(page, 1);
  await expect(page.getByTestId('override-open')).toHaveCount(0);            // ผู้ส่งงานไม่เห็นปุ่ม
  await page.getByTestId('logout').click(); await login(page, 'reviewer1'); await page.goto('/results'); await settled(page, 1);
  const open = async () => { await page.getByTestId('override-open').first().click(); };
  await open(); await page.getByTestId('override-status').selectOption('OK');
  await page.getByTestId('override-reason').fill(' abcdefghi ');            // ตัดช่องว่างแล้ว 9 ตัว
  await page.getByTestId('override-submit').click(); await expect(page.getByTestId('override-error')).toBeVisible();
  await page.getByTestId('override-reason').fill('abcdefghij');              // 10 ตัว
  await page.getByTestId('override-submit').click();
  await expect(rows(page).first()).toHaveAttribute('data-status', 'OK');
  await expect(rows(page).first()).toHaveAttribute('data-original-status', 'ALERT');
  await open(); await page.getByTestId('override-status').selectOption('WARN');
  await page.getByTestId('override-reason').fill('abcdefghijk');             // 11 ตัว
  await page.getByTestId('override-submit').click();
  await expect(rows(page).first()).toHaveAttribute('data-status', 'WARN');
  await expect(rows(page).first()).toHaveAttribute('data-original-status', 'ALERT');
});

async function seed(page, request, { ok: nOk, alert = 0, invalid = 0, warn = 0, error = 0, who = 'staff1' }) {
  await login(page, who);
  const f = [...many(nOk, 'n10000_v700_g10700_m0_o'), ...many(alert, 'n10000_v700_g10700_m2_a'), ...many(invalid, 'n10000_v700_g0_m0_i'), ...many(warn, 'n10000_v700_g10700_m1_w'), ...many(error, 'poison_n10000_v700_g10700_m0_e')];
  for (let i = 0; i < f.length; i += 30) expect((await apiBatch(page, f.slice(i, i + 30))).status()).toBe(201);
  await page.goto('/results'); await settled(page, f.length);
  await page.getByTestId('logout').click(); await login(page, 'reviewer1'); await page.goto('/report');
}
const rep = (page, unit) => page.locator(`[data-testid=report-row][data-unit=${unit}]`);
test('TC-G9-1 อัตราปกติ 80.0 พอดี ไม่แดง · INVALID ไม่นับ · U2 ไม่มีงานแสดง NA', async ({ page, request }) => {
  await seed(page, request, { ok: 4, alert: 1, invalid: 3 });
  await expect(rep(page, 'U1')).toHaveAttribute('data-ok-rate', '80.0'); await expect(rep(page, 'U1')).toHaveAttribute('data-alert', 'none');
  await expect(rep(page, 'U1')).toHaveAttribute('data-total', '8'); await expect(rep(page, 'U1')).toHaveAttribute('data-n-invalid', '3');
  await expect(rep(page, 'U2')).toHaveAttribute('data-ok-rate', 'NA'); await expect(rep(page, 'U2')).toHaveAttribute('data-alert', 'none');
});
test('TC-G10-1 อัตราปกติ 79.9 (ต่ำกว่า 80.0) แดง', async ({ page, request }) => {
  await seed(page, request, { ok: 107, alert: 27 });
  await expect(rep(page, 'U1')).toHaveAttribute('data-ok-rate', '79.9'); await expect(rep(page, 'U1')).toHaveAttribute('data-alert', 'red');
});
test('TC-G10-2 อัตราปกติ 81.8 (สูงกว่า 80.0) ไม่แดง · ปัดครึ่งขึ้น 1/16 → 6.3', async ({ page, request }) => {
  await seed(page, request, { ok: 9, alert: 2 });
  await expect(rep(page, 'U1')).toHaveAttribute('data-ok-rate', '81.8'); await expect(rep(page, 'U1')).toHaveAttribute('data-alert', 'none');
  await reset(request); await seed(page, request, { ok: 1, alert: 15 });
  await expect(rep(page, 'U1')).toHaveAttribute('data-ok-rate', '6.3');
});
test('TC-G10-3 อัตราปกติ 80.1 (สูงกว่า 80.0 เพียง 0.1) ไม่แดง · 109 ÷ 136 = 80.147 → 80.1', async ({ page, request }) => {
  await seed(page, request, { ok: 109, alert: 27 });
  await expect(rep(page, 'U1')).toHaveAttribute('data-ok-rate', '80.1'); await expect(rep(page, 'U1')).toHaveAttribute('data-alert', 'none');
});
test('TC-G9-3 ERROR ไม่นับในตัวหารแต่แสดงจำนวน: 4 OK + 1 ALERT + 2 ERROR + 1 INVALID → 80.0 · error 2 (หน้าและ CSV)', async ({ page, request }) => {
  await seed(page, request, { ok: 4, alert: 1, error: 2, invalid: 1 });
  const u1 = rep(page, 'U1');
  await expect(u1).toHaveAttribute('data-ok-rate', '80.0'); await expect(u1).toHaveAttribute('data-alert', 'none');
  await expect(u1).toHaveAttribute('data-total', '8'); await expect(u1).toHaveAttribute('data-n-error', '2'); await expect(u1).toHaveAttribute('data-n-invalid', '1');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('report-export-csv').click()]);
  const lines = fs.readFileSync(await dl.path(), 'utf8').trim().split('\n');
  expect(lines[1].split(',').slice(1)).toEqual(['U1', '8', '4', '0', '1', '1', '2', '80.0']);
});
test('TC-G9-2 อัตราปกติเปลี่ยนตามการแก้ผล (ใช้สถานะหลังแก้)', async ({ page, request }) => {
  await seed(page, request, { ok: 9, alert: 1 });
  await expect(rep(page, 'U1')).toHaveAttribute('data-ok-rate', '90.0');
  await page.goto('/results'); await page.locator('[data-testid=result-row][data-status=ALERT]').getByTestId('override-open').click();
  await page.getByTestId('override-status').selectOption('OK'); await page.getByTestId('override-reason').fill('ตรวจเทียบภาพต้นฉบับแล้วระบบนับผิด');
  await page.getByTestId('override-submit').click(); await expect(page.locator('[data-testid=result-row][data-status=ALERT]')).toHaveCount(0);
  await page.goto('/report'); await expect(rep(page, 'U1')).toHaveAttribute('data-ok-rate', '100.0');
});
test('TC-G11-1 ปุ่ม CSV: คอลัมน์ถูกต้องและตัวเลขตรงกับตารางรายงาน', async ({ page, request }) => {
  await seed(page, request, { ok: 4, alert: 1, warn: 2, invalid: 1 });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('report-export-csv').click()]);
  const lines = fs.readFileSync(await dl.path(), 'utf8').trim().split('\n');
  expect(lines[0]).toBe('date,unit,total,ok,warn,alert,invalid,error,ok_rate');
  const u1 = lines[1].split(','); expect(u1.slice(1)).toEqual(['U1', '8', '4', '2', '1', '1', '0', '57.1']);
  await expect(rep(page, 'U1')).toHaveAttribute('data-ok-rate', '57.1'); await expect(rep(page, 'U1')).toHaveAttribute('data-total', '8');
  expect(lines[2].split(',').slice(1)).toEqual(['U2', '0', '0', '0', '0', '0', '0', 'NA']);
});
test('TC-G12-1 สิทธิ์: staff2 ไม่เห็นของ U1 · admin1 ส่ง/แก้/ดูผลไม่ได้ · staff1 เปิด /telemetry ไม่ได้ · reviewer1 เห็นทั้งสองหน่วย', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, [jpg(ok)]); await page.goto('/results'); await settled(page, 1);
  await page.goto('/telemetry'); await expect(page).toHaveURL(/\/login/);
  await page.goto('/report'); await expect(page).toHaveURL(/\/login/);
  await page.getByTestId('logout').click(); await login(page, 'staff2'); await page.goto('/results'); await expect(rows(page)).toHaveCount(0);
  await submitUI(page, [jpg(ok)]); await page.goto('/results'); await settled(page, 1);
  await page.getByTestId('logout').click(); await login(page, 'reviewer1'); await page.goto('/results'); await settled(page, 2);
  expect(new Set((await rowData(page)).map((r) => r.unit))).toEqual(new Set(['U1', 'U2']));
  await page.getByTestId('logout').click(); await login(page, 'admin1');
  await page.goto('/submit'); await expect(page).toHaveURL(/\/login/);
  expect((await page.request.post('/api/batches', { multipart: { files: jpg(ok) } })).status()).toBe(403);
  expect((await page.request.get('/api/results')).status()).toBe(403);
  expect((await page.request.post('/api/items/1/override', { data: { status: 'OK', reason: 'abcdefghijkl' } })).status()).toBe(403);
});
test('TC-G12-2 สิทธิ์ reviewer1: /submit และ POST /api/batches ไม่ได้ · /telemetry เปิดได้ตาม DESIGN §7.4 (ข้อกำหนดไม่ชัด EXP-10)', async ({ page }) => {
  await login(page, 'reviewer1');
  await page.goto('/submit'); await expect(page).toHaveURL(/\/login/);
  expect((await page.request.post('/api/batches', { multipart: { files: jpg(ok) } })).status()).toBe(403);
  expect((await page.request.get('/api/report')).status()).toBe(200);
  expect((await page.request.get('/api/telemetry')).status()).toBe(200);
  await page.goto('/telemetry'); await expect(page).toHaveURL(/\/telemetry/); await expect(page.getByTestId('telemetry-pending')).toBeVisible();
});
test('TC-G12-3 สิทธิ์ staff: API รายงาน/telemetry/แก้ผล 403 · ภาพแผนกตัวเอง 200 · staff2 ดึงภาพของ U1 ไม่ได้ (404)', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, [jpg(ok)]); await page.goto('/results'); await settled(page, 1);
  const id = (await (await page.request.get('/api/results')).json()).rows[0].id;
  const img = await page.request.get(`/api/items/${id}/image`);
  expect(img.status()).toBe(200); expect(img.headers()['content-type']).toBe('image/jpeg');
  for (const u of ['/api/report', '/api/report/csv', '/api/telemetry', `/api/items/${id}/override`]) expect((await page.request.get(u)).status(), u).toBe(403);
  expect((await page.request.post(`/api/items/${id}/override`, { data: { status: 'OK', reason: 'abcdefghijkl' } })).status()).toBe(403);
  await page.getByTestId('logout').click(); await login(page, 'staff2');
  const x = await page.request.get(`/api/items/${id}/image`);
  expect(x.status()).toBe(404); expect(x.headers()['content-type']).not.toContain('image');   // ไม่ส่งภาพ และไม่บอกว่ามีรายการนี้
  expect((await (await page.request.get('/api/results')).json()).rows).toHaveLength(0);
  await page.goto('/results'); await expect(rows(page)).toHaveCount(0);
});
test('TC-G12-4 สิทธิ์ admin1: /results /report ไม่ได้ · API 403 · ไม่ล็อกอิน: ทุกหน้า → /login · ทุก API → 401', async ({ page, request }) => {
  await login(page, 'admin1');
  for (const u of ['/results', '/report']) { await page.goto(u); await expect(page).toHaveURL(/\/login/); }
  for (const u of ['/api/report', '/api/report/csv', '/api/items/1/image', '/api/items/1/override']) expect((await page.request.get(u)).status(), u).toBe(403);
  await page.goto('/telemetry'); await page.getByTestId('logout').click(); await expect(page).toHaveURL(/\/login/);
  for (const u of ['/submit', '/results', '/report', '/telemetry']) { await page.goto(u); await expect(page).toHaveURL(/\/login/); }
  for (const u of ['/api/results', '/api/report', '/api/report/csv', '/api/telemetry', '/api/items/1/image', '/api/items/1/override']) expect((await request.get(u)).status(), u).toBe(401);
  expect((await request.post('/api/batches', { multipart: { files: jpg(ok) } })).status()).toBe(401);
  expect((await request.post('/api/items/1/override', { data: { status: 'OK', reason: 'abcdefghijkl' } })).status()).toBe(401);
});
test('TC-LB-1 ส่ง 30 รายการ → upstream 2 แถว data-count>0 ทั้งคู่ และ nginx_access.log มี upstream 2 ที่อยู่', async ({ page }) => {
  fs.writeFileSync(path.join(APP, 'logs', 'nginx_access.log'), '');
  await login(page, 'staff1'); await submitUI(page, many(30, ok)); await page.goto('/results'); await settled(page, 30);
  await page.getByTestId('logout').click(); await login(page, 'admin1'); await page.goto('/telemetry');
  await expect(page.getByTestId('upstream-row')).toHaveCount(2);
  for (const c of await page.getByTestId('upstream-row').evaluateAll((e) => e.map((x) => +x.dataset.count))) expect(c).toBeGreaterThan(0);
  const addrs = new Set(fs.readFileSync(path.join(APP, 'logs', 'nginx_access.log'), 'utf8').trim().split('\n').map((l) => l.split('|')[2]));
  expect(addrs.size).toBe(2);
});
test('TC-FAIL-1 หยุด mock-ai-1 → รอ 10 วินาที → ส่ง 20 รายการ ได้ผลสุดท้ายไม่ใช่ ERROR ครบ', async ({ page }) => {
  try {
    execSync('docker compose stop mock-ai-1', { cwd: APP, stdio: 'ignore' });
    await page.waitForTimeout(10000);
    await login(page, 'staff1'); await submitUI(page, many(20, ok)); await page.goto('/results');
    const d = await settled(page, 20); expect(d.filter((r) => r.status === 'ERROR')).toHaveLength(0);
    await page.getByTestId('logout').click(); await login(page, 'admin1'); await page.goto('/telemetry');
    await expect(page.locator('[data-testid=upstream-row][data-state=down]')).toHaveCount(1);
  } finally { execSync('docker compose start mock-ai-1', { cwd: APP, stdio: 'ignore' }); }
});
