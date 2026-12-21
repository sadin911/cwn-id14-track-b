// CH-01 · ขีดจำกัดของชุดและไฟล์ (แทร็ก B) — สำรวจผ่านหน้า /submit (Playwright) และเทียบกับ /api/results · ดัดแปลงจากสคริปต์แบบเดียวกันของแทร็ก A
import { chromium, reset, cookieOf, results, waitFinal, browserLogin, png, JPG, jpg, sleep, SHOTS, log, batch } from './common.mjs';
import path from 'node:path';
await reset();
const browser = await chromium.launch();
const { page } = await browserLogin(browser, 'staff1');
const ck = await cookieOf('staff1');
async function ui(files, urgent = false, shot) {
  await page.goto('/submit');
  if (files.length) await page.getByTestId('submit-files').setInputFiles(files);
  if (urgent) await page.getByTestId('submit-urgent').check();
  await page.getByTestId('submit-send').click();
  const msg = page.locator('[data-testid=submit-error], [data-testid=submit-ok]');
  await msg.first().waitFor({ timeout: 30000 });
  const tid = await msg.first().getAttribute('data-testid');
  const text = await msg.first().innerText();
  if (shot) await page.screenshot({ path: path.join(SHOTS, shot) });
  return `${tid}: ${text}`;
}
const n = async () => (await results(ck)).length;

log('#1 .jpg เนื้อข้อความ:', await ui([{ name: 'n10000_v700_g10700_m0_fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('hello this is text') }]), '| rows', await n());
const M = 5 * 1024 * 1024;
log('#2a PNG 5MB-1:', await ui([{ name: 'n10000_v700_g10700_m0_m1.png', mimeType: 'image/png', buffer: png(M - 1) }]), '| rows', await n());
log('#2b PNG 5MB:', await ui([{ name: 'n10000_v700_g10700_m0_eq.png', mimeType: 'image/png', buffer: png(M) }]), '| rows', await n());
log('#2c PNG 5MB+1:', await ui([{ name: 'n10000_v700_g10700_m0_p1.png', mimeType: 'image/png', buffer: png(M + 1) }]), '| rows', await n());
const six = Array.from({ length: 5 }, (_, i) => jpg(`n10000_v700_g10700_m0_u_${i}.jpg`));
six.push({ name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
log('#3 ด่วน 6 (5 jpg + note.txt):', await ui(six, true), '| rows', await n());
const five = Array.from({ length: 4 }, (_, i) => jpg(`n10000_v700_g10700_m0_u_${i}.jpg`));
five.push({ name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
log('#3b ด่วน 5 (4 jpg + note.txt):', await ui(five, true), '| rows', await n());
const big31 = Array.from({ length: 31 }, (_, i) => jpg(`n10000_v700_g10700_m0_x_${i}.jpg`));
big31[3] = { name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') };
log('#3c ปกติ 31 (มี note.txt):', await ui(big31), '| rows', await n());

await reset();
const names = ['ใบแจ้งหนี้1 n10000_v700_g10800_m0.jpg', 'inv #1 & (copy) n10000_v700_g10700_m1.jpg', "a'b\"c;<x>%20 n10000_v700_g10700_m2.jpg", 'n10000_v700_g10700_m0 ชื่อ เว้น วรรค .jpg'];
log('#4 ชื่อไทย/อักขระพิเศษ:', await ui(names.map(jpg)), '| rows', await n());
let rows = await waitFinal(ck, 4);
for (const r of rows) log('   ', JSON.stringify(r.name), r.status, 'attempts', r.attempts);
await page.goto('/results'); await sleep(1500);
const shown = await page.getByTestId('result-row').evaluateAll((els) => els.map((e) => e.dataset.item));
log('   data-item บนหน้า:', JSON.stringify(shown));
await page.screenshot({ path: path.join(SHOTS, 'ch01-04-thai-special-names.png') });

await reset();
log('#5 ชื่อซ้ำ 2 ไฟล์:', await ui([jpg('n10000_v700_g10700_m0_dup.jpg'), jpg('n10000_v700_g10700_m0_dup.jpg')]), '| rows', await n());
rows = await waitFinal(ck, 2);
for (const r of rows) log('   ', r.id, r.name, r.status, 'item_no', r.item_no, 'batch?');

await reset();
await page.goto('/submit');
await page.getByTestId('submit-files').setInputFiles([jpg('n10000_v700_g10700_m0_dbl.jpg')]);
const btn = page.getByTestId('submit-send');
await btn.dblclick();
await sleep(2000);
log('#6a dblclick: rows', await n(), '| msg', await page.locator('[data-testid=submit-ok],[data-testid=submit-error]').first().innerText().catch(() => '-'));
await reset();
await page.goto('/submit');
await page.getByTestId('submit-files').setInputFiles([jpg('n10000_v700_g10700_m0_dbl2.jpg')]);
await Promise.all([btn.click(), btn.click({ force: true }).catch((e) => 'click2 err')]);
await sleep(2000);
log('#6b 2 clicks (force): rows', await n());
// API ซ้ำรัวๆ: ส่งชุดเดียวกัน 2 ครั้งพร้อมกัน
await reset();
const [a, b] = await Promise.all([batch(ck, [jpg('n10000_v700_g10700_m0_race.jpg')]), batch(ck, [jpg('n10000_v700_g10700_m0_race.jpg')])]);
log('#6c API 2 ครั้งพร้อมกัน:', a.status, b.status, '| rows', await n());

await reset();
log('#7 ไฟล์ 0 ไบต์ .jpg:', await ui([{ name: 'n10000_v700_g10700_m0_zero.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(0) }]), '| rows', await n());
log('#7b ไฟล์ 0 ไบต์ + jpg ปกติ:', await ui([jpg('n10000_v700_g10700_m0_ok.jpg'), { name: 'zero.png', mimeType: 'image/png', buffer: Buffer.alloc(0) }]), '| rows', await n());
log('#8 ติ๊กด่วนไม่เลือกไฟล์:', await ui([], true, 'ch01-08-urgent-no-file.png'), '| rows', await n());
// #9 PDF (ลูกค้าตัดออกจากรุ่นแรก ต้องถูกปฏิเสธ)
const PDF = Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n');
log('#9 accept ของ submit-files:', await (async () => { await page.goto('/submit'); return page.getByTestId('submit-files').getAttribute('accept'); })());
log('#9a PDF 1 ไฟล์:', await ui([{ name: 'invoice_n10000_v700_g10700_m0.pdf', mimeType: 'application/pdf', buffer: PDF }], false, 'ch01-09-pdf-rejected.png'), '| rows', await n());
log('#9b PDF เปลี่ยนนามสกุลเป็น .jpg:', await ui([{ name: 'invoice_n10000_v700_g10700_m0_pdf.jpg', mimeType: 'image/jpeg', buffer: PDF }]), '| rows', await n());
log('#9c JPG ปกติ 2 + PDF 1:', await ui([jpg('n10000_v700_g10700_m0_a.jpg'), jpg('n10000_v700_g10700_m0_b.jpg'), { name: 'x.pdf', mimeType: 'application/pdf', buffer: PDF }]), '| rows', await n());
const rp = await batch(ck, [{ name: 'api_n10000_v700_g10700_m0.pdf', mimeType: 'application/pdf', buffer: PDF }]);
log('#9d PDF ผ่าน API ตรง:', rp.status, JSON.stringify(rp.json), '| rows', await n());
await browser.close();
