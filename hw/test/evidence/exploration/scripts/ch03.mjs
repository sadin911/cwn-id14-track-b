// CH-03 · การอ่านยอดเงินและคำตอบแปลกของโมเดล
// ส่วน A: เรียก toCents / interpretRaw / statusFromAnswer ของ hw/app/web/lib/problem.js ตรงๆ (คัดลอกไฟล์ไปเป็น .mjs ชั่วคราวเพื่อ import · ไม่แก้ไฟล์เดิม)
// ส่วน B: ผ่านเว็บจริงทั้งเส้นทาง — หยุด mock-ai-0/1 แล้วเปิด fake-ai.cjs (image ของ mock-ai) ด้วย network-alias ทั้งสองชื่อ · restart nginx
//          ส่งไฟล์ชื่อ case_<key>.jpg แล้วอ่านผลจาก /api/results และหน้า /results · คืนค่าทุกอย่างเมื่อจบ
import { chromium, BASE, reset, cookieOf, batch, results, waitFinal, jpg, sleep, log, dc, telemetry, waitHealth, APP_DIR, SHOTS } from './common.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const only = process.argv[2];

if (!only || only === 'A') {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ch03-')), 'problem.mjs');
  fs.copyFileSync(path.join(APP_DIR, 'web/lib/problem.js'), tmp);
  const { toCents, interpretRaw, statusFromAnswer } = await import(tmp);
  log('A · toCents');
  for (const v of ['$ 192,81', '$ 8 825,67', '$\u00a08\u00a0825,67', '1.234,56', '$ 1,234.56', '$ 0,00', '$ -1,00', '-$ 1,00', '$ 1,005', '$ 100,005', '$ 0,005', '$ 4,35', '$ 1,1',
    '$ 99999999999,99', '$ 1e5', '', '   ', 'abc', null, 107, 107.5, '$ ,50', '$ 5,', '+5,00', '$ ๑๒,๐๐']) log(`  ${JSON.stringify(v)} → ${toCents(v)}`);
  log('A · interpretRaw (conf_pct)');
  const t = JSON.stringify({ invoice_no: 'X', invoice_date: 'X', seller: 'X', client: 'X', net: '$ 100,00', vat: '$ 7,00', gross: '$ 107,00' });
  for (const [k, lp] of [['ไม่มี logprobs', undefined], ['[]', []], ['ln0.905', [{ logprob: Math.log(0.905) }]], ['+3', [{ logprob: 3 }]], ['"NaN"', [{ logprob: 'NaN' }]], ['-1000', [{ logprob: -1000 }]], ['null', [{ logprob: null }]]]) {
    const a = interpretRaw({ text: t, ...(lp === undefined ? {} : { logprobs: lp }) });
    log(`  logprobs ${k} → conf_pct=${JSON.stringify(a.conf_pct)} (JSON.stringify → ${JSON.stringify({ c: a.conf_pct })})`);
  }
  log('A · statusFromAnswer');
  const base = { invoice_no: 'X', invoice_date: 'X', seller: 'X', client: 'X' };
  for (const [k, a] of [['gross 0', { net_c: 0, vat_c: 0, gross_c: 0 }], ['gross -1', { net_c: null, vat_c: null, gross_c: -1 }], ['net null D ใหญ่', { net_c: null, vat_c: 700, gross_c: 99999 }],
    ['D = 1', { net_c: 10000, vat_c: 700, gross_c: 10701 }], ['D = 2', { net_c: 10000, vat_c: 700, gross_c: 10702 }], ['gross 999999', { net_c: 999999, vat_c: 0, gross_c: 999999 }], ['gross 1000000', { net_c: 1000000, vat_c: 0, gross_c: 1000000 }]])
    log(`  ${k} → ${statusFromAnswer({ ...base, ...a })}`);
}

if (!only || only === 'B') {
  const CASES = ['ok_ref', 'space1000', 'nbsp1000', 'dotk_all', 'dotk_gross', 'us_format', 'zero', 'neg', 'neg_prefix', 'net_null', 'vat_null', 'net_text', 'num_json',
    'fence_json', 'fence_plain', 'prose_json', 'not_json', 'array_json', 'empty_obj', 'ws_two', 'ws_one', 'lp_empty', 'lp_missing', 'lp_high', 'lp_two', 'lp_nan', 'huge', 'three_dec', 'raw_missing', 'html_body'];
  const project = 'cwn-id14-track-b';
  const sh = (c) => execSync(c, { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
  log('B · หยุด mock-ai-0/1 · เปิด fake-ai · restart nginx');
  dc('stop mock-ai-0 mock-ai-1');
  sh(`docker rm -f hw-explore-fake-ai >/dev/null 2>&1 || true`);
  sh(`docker run -d --name hw-explore-fake-ai --network ${project}_default --network-alias mock-ai-0 --network-alias mock-ai-1 -v "${path.join(here, 'fake-ai.cjs')}:/fake.cjs:ro" ${project}-mock-ai-0 node /fake.cjs`);
  await sleep(1500);
  dc('restart nginx');
  await sleep(2000);
  try {
    const ck = await cookieOf('staff1'); const rv = await cookieOf('reviewer1');
    await reset();
    const r = await batch(ck, CASES.map((k) => jpg(`case_${k}.jpg`)));
    log('  ส่ง', CASES.length, 'ไฟล์:', r.status);
    const rows = (await waitFinal(ck, CASES.length, 120000)).sort((a, b) => a.id - b.id);
    for (const x of rows) {
      const a = x.answer;
      const ans = a ? `net_c=${a.net_c} vat_c=${a.vat_c} gross_c=${a.gross_c} conf=${JSON.stringify(a.conf_pct)} no=${JSON.stringify(a.invoice_no)} date=${JSON.stringify(a.invoice_date)} seller=${JSON.stringify(a.seller)}` : 'answer=null';
      log(`  ${x.name.padEnd(22)} ${x.status.padEnd(8)} a${x.attempts} · ${ans}${x.error ? ' · error=' + x.error : ''}`);
    }
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1400, height: 1100 } });
    await ctx.addCookies([{ name: 'hw_session', value: rv.split('=')[1], url: BASE }]);
    const page = await ctx.newPage(); await page.goto('/results'); await sleep(2000);
    const lp = page.locator('[data-testid=result-row][data-item="case_lp_nan.jpg"] td').nth(4);
    log('  หน้า /results คอลัมน์ผลของโมเดล (lp_nan):', await lp.innerText());
    log('  หน้า /results คอลัมน์ผลของโมเดล (not_json):', await page.locator('[data-testid=result-row][data-item="case_not_json.jpg"] td').nth(4).innerText());
    await page.screenshot({ path: path.join(SHOTS, 'ch03-results-odd-model-output.png'), fullPage: true });
    await browser.close();
    log('  telemetry:', JSON.stringify(await telemetry(await cookieOf('admin1'))));
  } finally {
    log('B · คืนค่า: ลบ fake-ai · start mock-ai-0/1 · restart nginx');
    sh('docker rm -f hw-explore-fake-ai');
    dc('start mock-ai-0 mock-ai-1');
    await sleep(1500);
    dc('restart nginx');
    await sleep(2000);
    const ck = await cookieOf('staff1');
    await reset();
    await batch(ck, [jpg('n10000_v700_g10700_m0_back.jpg'), jpg('n10000_v700_g10800_m0_back.jpg')]);
    log('  ตรวจหลังคืนค่า:', (await waitFinal(ck, 2)).map((x) => `${x.name}:${x.status}/a${x.attempts}`).join(' '));
  }
}
