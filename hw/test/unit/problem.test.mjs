import test from 'node:test';
import assert from 'node:assert/strict';
import { toCents, interpretRaw, statusFromAnswer } from '../../app/web/lib/problem.js';

const raw = (o, logprobs) => ({ text: typeof o === 'string' ? o : JSON.stringify(o), logprobs });
const full = { invoice_no: 'A1', invoice_date: '2026-01-01', seller: 'S', client: 'C', net: '$ 100,00', vat: '$ 7,00', gross: '$ 107,00' };
const ans = (o = {}) => ({ invoice_no: 'A', invoice_date: 'D', seller: 'S', client: 'C', net_c: 10000, vat_c: 700, gross_c: 10700, ...o });

test('toCents: รูปแบบปกติและผิดรูป', () => {
  assert.equal(toCents('$ 8 825,67'), 882567);
  assert.equal(toCents('$8825,67'), 882567);
  assert.equal(toCents('12.50'), 1250);
  assert.equal(toCents('-5,00'), -500);
  assert.equal(toCents('0,00'), 0);
  assert.equal(toCents(null), null);
  assert.equal(toCents(undefined), null);
  for (const bad of ['', 'abc', '1,2,3', '12,', ',5', '$', '1e5', '--1']) assert.equal(toCents(bad), null, bad);
});

test('interpretRaw: JSON ปกติ + รั้วโค้ด', () => {
  const r = interpretRaw(raw(full, [{ logprob: 0 }]));
  assert.equal(r.gross_c, 10700); assert.equal(r.net_c, 10000); assert.equal(r.vat_c, 700); assert.equal(r.conf_pct, 100);
  const f = interpretRaw(raw('```json\n' + JSON.stringify(full) + '\n```'));
  assert.equal(f.gross_c, 10700);
  assert.equal(interpretRaw(raw('```' + JSON.stringify(full) + '```')).gross_c, 10700);
});

test('interpretRaw: raw.text ไม่ใช่ JSON → null', () => {
  assert.equal(interpretRaw(raw('hello')), null);
  assert.equal(interpretRaw(raw('[1,2]')), null);
  assert.equal(interpretRaw(raw('null')), null);
  assert.equal(interpretRaw({ text: 5 }), null);
  assert.equal(interpretRaw(null), null);
});

test('interpretRaw: net/vat เป็น null', () => {
  const r = interpretRaw(raw({ ...full, net: null, vat: null }));
  assert.equal(r.net_c, null); assert.equal(r.vat_c, null); assert.equal(r.gross_c, 10700);
});

test('conf_pct: เป็นจำนวนเต็ม 0–100 เสมอ', () => {
  const cases = [
    [undefined, 0], [[], 0],
    [[{ logprob: 0 }], 100],
    [[{ logprob: Math.log(0.5) }], 50],
    [[{ logprob: 0.5 }], 100],
    [[{ logprob: -1000 }], 0],
    [[{ logprob: null }], 0],
    [[{ logprob: NaN }], 0],
    [[{ logprob: Infinity }], 0],
    [[{ logprob: -Infinity }], 0],
    [[{ logprob: 'abc' }], 0],
    [[{ logprob: '-0.1' }], 0],
    [[{}], 0],
    [[null], 0],
    [[{ logprob: -0.1 }, { logprob: null }], 0],
    [[{ logprob: -0.1 }, { logprob: -0.2 }], Math.floor(Math.exp(-0.3) * 100)],
  ];
  for (const [lp, want] of cases) {
    const c = interpretRaw(raw(full, lp)).conf_pct;
    assert.ok(Number.isInteger(c) && c >= 0 && c <= 100, JSON.stringify(lp));
    assert.equal(c, want, JSON.stringify(lp));
  }
});

test('statusFromAnswer: R4 gross 0 / ติดลบ / null → INVALID', () => {
  assert.equal(statusFromAnswer(ans({ gross_c: 0 })), 'INVALID');
  assert.equal(statusFromAnswer(ans({ gross_c: -100 })), 'INVALID');
  assert.equal(statusFromAnswer(ans({ gross_c: null })), 'INVALID');
  assert.equal(statusFromAnswer(ans({ gross_c: 1, net_c: null, vat_c: null })), 'OK');
});

test('statusFromAnswer: R1 ค่าขอบ (D ≤ 1 OK, D = 2 ALERT, ทั้งขาดและเกิน)', () => {
  assert.equal(statusFromAnswer(ans({ gross_c: 10701 })), 'OK');
  assert.equal(statusFromAnswer(ans({ gross_c: 10699 })), 'OK');
  assert.equal(statusFromAnswer(ans({ gross_c: 10702 })), 'ALERT');
  assert.equal(statusFromAnswer(ans({ gross_c: 10698 })), 'ALERT');
  assert.equal(statusFromAnswer(ans({ gross_c: 10702, net_c: null })), 'OK'); // net/vat เป็น null ข้าม R1
});

test('statusFromAnswer: R2 ค่าขอบ gross 1000000 = WARN', () => {
  const k = { net_c: null, vat_c: null };
  assert.equal(statusFromAnswer(ans({ ...k, gross_c: 999999 })), 'OK');
  assert.equal(statusFromAnswer(ans({ ...k, gross_c: 1000000 })), 'WARN');
  assert.equal(statusFromAnswer(ans({ ...k, gross_c: 1000001 })), 'WARN');
});

test('statusFromAnswer: R3 ช่องข้อความขาด', () => {
  assert.equal(statusFromAnswer(ans({ seller: null })), 'WARN');
  assert.equal(statusFromAnswer(ans({ seller: null, client: null })), 'ALERT');
  assert.equal(statusFromAnswer(ans({ invoice_no: null, invoice_date: null, seller: null })), 'ALERT');
});

test('statusFromAnswer: ผสมกฎ เลือกระดับสูงสุด', () => {
  assert.equal(statusFromAnswer(ans({ gross_c: 1000000, seller: null })), 'ALERT'); // R1 ALERT (net+vat ≠ gross)
  assert.equal(statusFromAnswer(ans({ gross_c: 0, seller: null, client: null })), 'INVALID');
});

test('ผ่านการแปลงครบ: ยอดต่อเนื่องจาก interpretRaw → status', () => {
  const r = interpretRaw(raw({ ...full, gross: '$ 107,01' }));
  assert.equal(statusFromAnswer(r), 'OK');
  assert.equal(statusFromAnswer(interpretRaw(raw({ ...full, gross: '0,00' }))), 'INVALID');
});
