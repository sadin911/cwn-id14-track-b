// E2E coverage for EXP-01 through EXP-06 fixes.
const { execSync } = require('child_process');
const crypto = require('crypto');
const { test, expect, jpg, reset, pause, login, submitUI, settled, videoSaver } = require('./helpers');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3430';
// เปิดหน้าเว็บด้วยคุกกี้ที่กำหนด แล้วต้องถูกพากลับหน้า login
async function rejectedInBrowser(page, value) {
  await page.context().clearCookies();
  await page.context().addCookies([{ name: 'hw_session', value, url: BASE }]);
  await page.goto('/results');
  await expect(page).toHaveURL(/\/login/);
}
const APP = require('path').join(__dirname, '..', '..', 'app');
const ok = 'n10000_v700_g10700_m0';
const dc = (args) => execSync(`docker compose ${args}`, { cwd: APP, stdio: 'ignore' });

test.beforeEach(async ({ request }) => reset(request));
test.afterAll(() => new Promise((r) => setTimeout(r, 11000))); // TC-FIX-4 หยุด mock: รอให้พ้น fail_timeout=10s ของ NGINX ก่อนไฟล์เทสต์ถัดไป
test.afterEach(videoSaver(require('path').join(__dirname, '..', 'evidence')));

test('TC-FIX-1 web restart recovers PROCESSING item and it reaches a final status (EXP-01)', async ({ page }) => {
  await pause(page.request, true);
  await login(page, 'staff1');
  await submitUI(page, [jpg(`${ok}_retry`), jpg(`${ok}_exhausted`)]);
  await expect(page.getByTestId('submit-ok')).toBeVisible();

  // Freeze a submitted row in the state left behind by a crashed web process.
  dc("exec -T db psql -U hw -d hw -c \"UPDATE items SET status='PROCESSING', attempts=CASE WHEN id=(SELECT min(id) FROM items) THEN 1 ELSE 3 END\"");
  dc('restart web');
  await expect.poll(async () => { try { return (await page.request.get('/api/health')).status(); } catch { return 0; } }, { timeout: 30000 }).toBe(200);
  await pause(page.request, false);
  await page.goto('/results');
  const rows = await settled(page, 2);
  const recovered = rows.find((r) => r.item === `${ok}_retry.jpg`);
  const exhausted = rows.find((r) => r.item === `${ok}_exhausted.jpg`);
  expect(recovered).toMatchObject({ status: 'OK', attempts: '2' });
  expect(exhausted).toMatchObject({ status: 'ERROR', attempts: '3' });
});

test('TC-FIX-2 cookie signed with the former default secret is rejected (EXP-02)', async ({ page, request }) => {
  const token = crypto.randomBytes(32).toString('base64url');
  // ใส่แถวเซสชันจริงไว้ก่อน เพื่อให้ 401 มาจากลายเซ็นเท่านั้น ไม่ใช่เพราะไม่มีเซสชัน
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  await request.get('/api/results', { headers: { cookie: `hw_session=${token}.${'0'.repeat(64)}` } });
  execSync(`docker compose exec -T db psql -v ON_ERROR_STOP=1 -U hw -d hw -c "INSERT INTO sessions (id, username, expires_at) VALUES ('${hash}', 'staff1', now() + interval '1 hour') ON CONFLICT DO NOTHING"`, { cwd: APP, stdio: 'ignore' });
  const sig = crypto.createHmac('sha256', 'hw-session-secret-change-me').update(token).digest('hex');
  const r = await request.get('/api/results', { headers: { cookie: `hw_session=${token}.${sig}` } });
  expect(r.status()).toBe(401);
  await rejectedInBrowser(page, `${token}.${sig}`);
});

test('TC-FIX-3 logging out revokes the old cookie, session expires, and another browser stays logged in (EXP-03)', async ({ page, browser }) => {
  await login(page, 'staff1');
  const cookie = (await page.context().cookies()).find((c) => c.name === 'hw_session');
  expect(cookie).toBeTruthy();
  expect(Math.abs(cookie.expires - Date.now() / 1000 - 28800)).toBeLessThan(120); // อายุ 8 ชั่วโมง
  const otherCtx = await browser.newContext({ baseURL: BASE });
  const otherPage = await otherCtx.newPage();
  await login(otherPage, 'staff1');
  expect((await otherPage.request.get('/api/results')).status()).toBe(200);
  await page.getByTestId('logout').click();
  const r = await page.request.get('/api/results', { headers: { cookie: `hw_session=${cookie.value}` } });
  expect(r.status()).toBe(401);
  // เบราว์เซอร์ที่ 2 ของผู้ใช้เดียวกันต้องไม่หลุดเมื่อเครื่องแรกออกจากระบบ
  expect((await otherPage.request.get('/api/results')).status()).toBe(200);
  // เซสชันที่หมดอายุฝั่งเซิร์ฟเวอร์ต้องได้ 401 แม้ยังไม่ได้ออกจากระบบ
  dc("exec -T db psql -U hw -d hw -c \"UPDATE sessions SET expires_at=now() - interval '1 second'\"");
  expect((await otherPage.request.get('/api/results')).status()).toBe(401);
  await otherCtx.close();
  await rejectedInBrowser(page, cookie.value);
});

test('TC-FIX-4 with both mocks stopped, telemetry has no phantom ai upstream row (EXP-04)', async ({ page }) => {
  try {
    dc('stop mock-ai-0 mock-ai-1');
    await login(page, 'staff1');
    await submitUI(page, [jpg(ok)]);
    await expect(page.getByTestId('submit-ok')).toBeVisible();
    await page.goto('/results');
    await settled(page, 1);

    await page.getByTestId('logout').click();
    await login(page, 'admin1');
    const telemetry = await page.request.get('/api/telemetry');
    expect(telemetry.status()).toBe(200);
    expect((await telemetry.json()).upstreams.map((u) => u.upstream)).not.toContain('ai');
    await page.goto('/telemetry');
    await expect(page.locator('[data-testid=upstream-row][data-upstream=ai]')).toHaveCount(0);
  } finally {
    dc('start mock-ai-0 mock-ai-1');
    // Wait until both mock health endpoints answer through the compose network.
    await expect.poll(() => {
      try {
        execSync('docker compose exec -T nginx wget -q -O- http://mock-ai-0:8000/health && docker compose exec -T nginx wget -q -O- http://mock-ai-1:8000/health', { cwd: APP, stdio: 'ignore', timeout: 3000 });
        return true;
      } catch { return false; }
    }, { timeout: 30000, intervals: [500] }).toBe(true);
  }
});

test('TC-FIX-5 id ของรายการที่ผิดได้ 400 · ไม่มีอยู่ได้ 404 (EXP-05)', async ({ page }) => {
  await login(page, 'reviewer1');
  const body = { data: { status: 'OK', reason: 'ตรวจสอบรายการแล้ว' } };
  for (const id of ['abc', '0', '-1', '1.5', '9223372036854775808']) {
    for (const r of [await page.request.get(`/api/items/${id}/override`), await page.request.post(`/api/items/${id}/override`, body), await page.request.get(`/api/items/${id}/image`)]) {
      expect(r.status(), `${r.url()}`).toBe(400);
      expect(await r.json()).toEqual({ error: 'รหัสรายการไม่ถูกต้อง' });
    }
  }
  const none = '9223372036854775807';
  for (const r of [await page.request.get(`/api/items/${none}/override`), await page.request.post(`/api/items/${none}/override`, body), await page.request.get(`/api/items/${none}/image`)]) expect(r.status()).toBe(404);
  await page.goto('/api/items/abc/image');
});

test('TC-FIX-6 วันที่ของรายงานที่ไม่มีจริงได้ 400 ทั้ง JSON และ CSV (EXP-06)', async ({ page }) => {
  await login(page, 'reviewer1');
  for (const ep of ['/api/report', '/api/report/csv']) {
    for (const date of ['2026-02-30', '2026-13-45', '0000-00-00', '2026/12/22']) {
      const r = await page.request.get(`${ep}?date=${encodeURIComponent(date)}`);
      expect(r.status(), `${ep} ${date}`).toBe(400);
      expect(await r.json()).toEqual({ error: 'รูปแบบวันที่ไม่ถูกต้อง' });
    }
    expect((await page.request.get(`${ep}?date=2024-02-29`)).status()).toBe(200);
  }
  await page.goto('/api/report?date=2026-02-30');
});
