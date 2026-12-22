// TC ช่องว่างที่รู้ (TC-GAP-1..5) · โหมดจำลอง · ไม่แก้กติกา/data-testid/ข้อความ API เดิม
const path = require('path');
const { test, expect, KEY, JPG, jpg, reset, pause, login, submitUI, rowData, settled, apiBatch, videoSaver } = require('./helpers');
const OUT = path.join(__dirname, '..', 'evidence');
test.beforeEach(async ({ request }) => reset(request));
test.afterEach(videoSaver(OUT));
const ok = 'n10000_v700_g10700_m0';
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

test('TC-GAP-1 Test API ไม่มี X-Test-Key หรือ key ผิด ถูกปฏิเสธ 403 · key ถูกใช้ได้ · ข้อมูลไม่ถูกล้างโดยคำขอที่ถูกปฏิเสธ', async ({ page, request }) => {
  await login(page, 'staff1');
  await pause(request, true);
  expect((await apiBatch(page, [jpg(ok)])).status()).toBe(201);
  for (const ep of ['/api/test/reset', '/api/test/dispatcher']) {
    expect((await request.post(ep, { data: { paused: false } })).status(), `${ep} ไม่มี key`).toBe(403);
    expect((await request.post(ep, { headers: { 'X-Test-Key': 'wrong-key' }, data: { paused: false } })).status(), `${ep} key ผิด`).toBe(403);
    expect((await request.post(ep, { headers: { 'X-Test-Key': '' }, data: { paused: false } })).status(), `${ep} key ว่าง`).toBe(403);
  }
  const rs = await page.request.get('/api/results');                       // รายการยังอยู่ = reset ที่ถูกปฏิเสธไม่ได้ล้าง
  expect((await rs.json()).rows).toHaveLength(1);
  expect((await request.post('/api/test/dispatcher', { headers: KEY, data: { paused: false } })).status()).toBe(200);
});

test('TC-GAP-2 ไฟล์นามสกุล .jpg แต่เนื้อหาเป็น PDF ถูกปฏิเสธ 400 ทั้งชุด · ไม่มีรายการถูกบันทึก', async ({ page }) => {
  await login(page, 'staff1');
  const fake = { name: 'fake.jpg', mimeType: 'image/jpeg', buffer: PDF };
  const apiRes = async (files) => {
    const ck = (await page.context().cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
    const fd = new FormData();
    for (const f of files) fd.append('files', new Blob([f.buffer], { type: f.mimeType }), f.name);
    return fetch((process.env.BASE_URL || 'http://127.0.0.1:3430') + '/api/batches', { method: 'POST', body: fd, headers: { cookie: ck } });
  };
  const r = await apiRes([jpg(ok), fake]);                                  // ปนกับไฟล์ดี: ปฏิเสธทั้งชุด
  expect(r.status).toBe(400);
  expect((await r.json()).error).toContain('fake.jpg');
  expect((await apiRes([fake])).status).toBe(400);
  await submitUI(page, [fake]);                                             // ผ่านหน้าเว็บ
  await expect(page.getByTestId('submit-error')).toBeVisible();
  await expect(page.getByTestId('submit-ok')).toHaveCount(0);
  expect((await (await page.request.get('/api/results')).json()).rows).toHaveLength(0);
});

test('TC-GAP-3 แก้ผลรายการที่ยัง QUEUED ได้ 409 · ข้อความเดิม · ไม่มีประวัติแก้ · แก้ได้เมื่อเสร็จ', async ({ page, browser, request }) => {
  await login(page, 'staff1'); await pause(request, true);
  expect((await apiBatch(page, [jpg(ok)])).status()).toBe(201);
  const rev = await (await browser.newContext({ baseURL: process.env.BASE_URL || 'http://127.0.0.1:3430' })).newPage();
  await login(rev, 'reviewer1');
  const item = (await (await rev.request.get('/api/results')).json()).rows[0];
  expect(item.status).toBe('QUEUED');
  const body = { status: 'OK', reason: 'abcdefghijkl' };
  const r = await rev.request.post(`/api/items/${item.id}/override`, { data: body });
  expect(r.status()).toBe(409);
  expect((await r.json()).error).toBe('แก้ผลได้เมื่อรายการประมวลผลเสร็จแล้วเท่านั้น');
  expect((await (await rev.request.get(`/api/items/${item.id}/override`)).json()).rows).toHaveLength(0);
  expect((await (await rev.request.get('/api/results')).json()).rows[0].status).toBe('QUEUED');
  await pause(request, false);                                              // ปล่อยให้เสร็จแล้วแก้ได้
  await expect.poll(async () => (await (await rev.request.get('/api/results')).json()).rows[0].status, { timeout: 60000 }).toBe('OK');
  expect((await rev.request.post(`/api/items/${item.id}/override`, { data: { status: 'WARN', reason: 'abcdefghijkl' } })).status()).toBe(200);
  await rev.context().close();
});

test('TC-GAP-4 เลือก report-date วันอื่นแล้วได้ 0 รายการทั้งสองหน่วย · วันนี้ยังมีรายการ', async ({ page, request }) => {
  await login(page, 'staff1');
  expect((await apiBatch(page, [jpg(ok), jpg(ok + '_b')])).status()).toBe(201);
  await page.goto('/results'); await settled(page, 2);
  await page.getByTestId('logout').click(); await login(page, 'reviewer1'); await page.goto('/report');
  const rep = (u) => page.locator(`[data-testid=report-row][data-unit=${u}]`);
  await expect(rep('U1')).toHaveAttribute('data-total', '2');
  await page.getByTestId('report-date').fill('2020-01-02');
  await expect(rep('U1')).toHaveAttribute('data-total', '0');
  await expect(rep('U2')).toHaveAttribute('data-total', '0');
  await expect(rep('U1')).toHaveAttribute('data-ok-rate', 'NA');
  const api = await page.request.get('/api/report?date=2020-01-02');       // API ตรงกับหน้าเว็บ
  expect(api.status()).toBe(200);
  expect((await api.json()).rows.map((r) => r.total)).toEqual([0, 0]);
});

// G5: mock ไม่มีโหมด "ล้ม 1 ครั้ง" — ใกล้สุดคือ fail2 (ล้ม 2 ครั้งแล้วสำเร็จครั้งที่ 3) · ตรวจเส้นทางด่วน + ประวัติ GET override
test('TC-GAP-5 fail2 ชุดด่วนกู้คืนได้ที่ครั้งที่ 3 (ไม่ ERROR) · GET override ว่างก่อนแก้ แล้วมี 1 แถวหลังแก้', async ({ page, browser }) => {
  await login(page, 'staff1');
  expect((await apiBatch(page, [jpg('fail2_' + ok)], true)).status()).toBe(201);
  await page.goto('/results'); const d = await settled(page, 1);
  expect(d[0]).toMatchObject({ item: 'fail2_' + ok + '.jpg', status: 'OK', attempts: '3', urgent: 'true' });
  const rev = await (await browser.newContext({ baseURL: process.env.BASE_URL || 'http://127.0.0.1:3430' })).newPage();
  await login(rev, 'reviewer1');
  const item = (await (await rev.request.get('/api/results')).json()).rows[0];
  expect(item.n_override).toBe(0);
  expect((await (await rev.request.get(`/api/items/${item.id}/override`)).json()).rows).toEqual([]);
  expect((await rev.request.post(`/api/items/${item.id}/override`, { data: { status: 'WARN', reason: 'abcdefghijkl' } })).status()).toBe(200);
  const h = (await (await rev.request.get(`/api/items/${item.id}/override`)).json()).rows;
  expect(h).toHaveLength(1);
  expect(h[0]).toMatchObject({ old_status: 'OK', new_status: 'WARN', by_user: 'reviewer1' });
  await rev.context().close();
});
