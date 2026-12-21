// TC ของกติกาเฉพาะโจทย์ 3 InvoiceFlow (R1–R4 · G7 · mock) — ชื่อไฟล์ n<net_c>_v<vat_c>_g<gross_c>_m<M>
const { test, expect, reset, statusOf, videoSaver } = require('./helpers');
const OUT = require('path').join(__dirname, '..', 'evidence');
test.beforeEach(async ({ request }) => reset(request));
test.afterEach(videoSaver(OUT));

const CASES = [
  ['TC-R1-1', 'D=0', 'n10000_v700_g10700_m0', 'OK'], ['TC-R1-2', 'D=1', 'n10000_v700_g10701_m0', 'OK'], ['TC-R1-3', 'D=2 (เกิน)', 'n10000_v700_g10702_m0', 'ALERT'],
  ['TC-R1-4', 'D=2 (ขาด)', 'n10000_v700_g10698_m0', 'ALERT'],
  ['TC-R2-1', 'gross=999,999', 'n934579_v65420_g999999_m0', 'OK'], ['TC-R2-2', 'gross=1,000,000 พอดี', 'n934579_v65421_g1000000_m0', 'WARN'], ['TC-R2-3', 'gross=1,000,001', 'n934579_v65422_g1000001_m0', 'WARN'],
  ['TC-R3-1', 'M=0', 'n10000_v700_g10700_m0', 'OK'], ['TC-R3-2', 'M=1', 'n10000_v700_g10700_m1', 'WARN'], ['TC-R3-3', 'M=2', 'n10000_v700_g10700_m2', 'ALERT'],
  ['TC-R4-1', 'gross=null', 'n0_v0_g0_m0', 'INVALID'], ['TC-R4-2', 'gross=1', 'n1_v0_g1_m0', 'OK'], ['TC-R4-3', 'gross=2', 'n2_v0_g2_m0', 'OK'],
  ['TC-PRI-1', 'R2 + R3(M=2) → ALERT (G7)', 'n934579_v65421_g1000000_m2', 'ALERT'],
  ['TC-PRI-2', 'gross=null + M=2 → INVALID ก่อน (G7)', 'n10000_v700_g0_m2', 'INVALID'],
  ['TC-MOCK-1', 'ชื่อไฟล์ไม่ตรงรูปแบบ → n10000_v700_g10700_m0', 'scan', 'OK'],
];
for (const [id, what, file, want] of CASES) {
  test(`${id} ${what} · ${file} → ${want}`, async ({ page }) => {
    expect(await statusOf(page, file)).toBe(want);
  });
}
