// CH-04 (แทร็ก B · ดัดแปลงจากสคริปต์ของแทร็ก A) ข้อ 3 (รีสตาร์ต web ขณะ PROCESSING) · ข้อ 4 (fail2/poison ด่วนเทียบปกติ) · ข้อ 5 (AI_API_KEY ไม่ตรง)
import { reset, pause, cookieOf, batch, results, waitFinal, jpg, sleep, log, dc, telemetry, waitHealth } from './common.mjs';
const only = process.argv[2];
const sum = (rows) => { const c = {}; for (const r of rows) { const k = `${r.status}/a${r.attempts}`; c[k] = (c[k] || 0) + 1; } return JSON.stringify(c); };

if (!only || only === '4') {
  const ck = await cookieOf('staff1');
  log('#4 หยุด Dispatcher · ส่งปกติ [fail2, poison, ok, ok2] แล้วด่วน [fail2, poison, ok] · เปิด');
  await reset(); await pause(true);
  await batch(ck, ['fail2_n10000_v700_g10700_m0_N.jpg', 'poison_n10000_v700_g10700_m0_N.jpg', 'n10000_v700_g10700_m0_N1.jpg', 'n10000_v700_g10700_m0_N2.jpg'].map(jpg));
  await batch(ck, ['fail2_n10000_v700_g10700_m0_U.jpg', 'poison_n10000_v700_g10700_m0_U.jpg', 'n10000_v700_g10700_m0_U1.jpg'].map(jpg), true);
  await pause(false);
  const rows = await waitFinal(ck, 7);
  for (const r of rows.sort((a, b) => a.seq - b.seq)) log(`  seq ${r.seq} · ${r.urgent ? 'ด่วน' : 'ปกติ'} · ${r.name} · ${r.status} · attempts ${r.attempts} · ${r.error ?? ''}`);
}

if (!only || only === '5') {
  log('\n#5 รัน web ใหม่ด้วย AI_API_KEY ผิด (nginx ยังใช้ค่าเดิม)');
  dc('up -d web', { AI_API_KEY: 'wrong-key-for-exploration' });
  log('  health หลัง', await waitHealth(), 'ms');
  const ck = await cookieOf('staff1'); const ad = await cookieOf('admin1');
  await reset();
  await batch(ck, ['n10000_v700_g10700_m0_k1.jpg', 'n10000_v700_g10700_m0_k2.jpg'].map(jpg));
  const rows = await waitFinal(ck, 2);
  for (const r of rows) log(`  ${r.name} · ${r.status} · attempts ${r.attempts} · upstream=${r.upstream} · request_id=${r.request_id ? 'มี' : '-'} · ${r.error}`);
  log('  telemetry:', JSON.stringify(await telemetry(ad)));
  dc('up -d web');
  log('  คืนค่า key เดิม · health หลัง', await waitHealth(), 'ms');
  const ck2 = await cookieOf('staff1');
  await reset(); await batch(ck2, [jpg('n10000_v700_g10700_m0_k3.jpg')]);
  log('  ตรวจหลังคืนค่า:', sum(await waitFinal(ck2, 1)));
}

if (!only || only === '3') {
  log('\n#3 MOCK_DELAY_MS=15000 · ส่ง 10 รายการ · รีสตาร์ต web ขณะ PROCESSING');
  dc('up -d mock-ai-0 mock-ai-1', { MOCK_DELAY_MS: '15000' });
  await sleep(3000);
  let ck = await cookieOf('staff1'); let ad = await cookieOf('admin1');
  await reset();
  await batch(ck, Array.from({ length: 10 }, (_, i) => jpg(`n10000_v700_g10700_m0_rs_${i}.jpg`)));
  await sleep(2500);
  log('  ก่อนรีสตาร์ต:', sum(await results(ck)));
  dc('restart web');
  log('  health หลัง', await waitHealth(), 'ms');
  ck = await cookieOf('staff1'); ad = await cookieOf('admin1');
  for (const t of [5, 30, 60, 90]) {
    await sleep(t === 5 ? 5000 : (t === 30 ? 25000 : 30000));
    log(`  หลังรีสตาร์ต ~${t}s:`, sum(await results(ck)), '· telemetry-pending', (await telemetry(ad)).pending);
  }
  dc('up -d mock-ai-0 mock-ai-1');
  await sleep(3000);
  log('  คืน MOCK_DELAY_MS เดิม · ส่งอีก 2 รายการ');
  await batch(ck, ['n10000_v700_g10700_m0_after_a.jpg', 'n10000_v700_g10700_m0_after_b.jpg'].map(jpg));
  await sleep(4000);
  log('  ', sum(await results(ck)), '· telemetry-pending', (await telemetry(ad)).pending);
}
