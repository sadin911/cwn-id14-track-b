// CH-03 · upstream ชั่วคราวสำหรับสำรวจ "คำตอบแปลกของโมเดล" — ใช้แทน mock-ai-0/1 เฉพาะช่วงสำรวจ (ไม่ได้แก้ hw/app)
// รันใน image ของ mock-ai ที่ build ไว้แล้ว: docker run --network <compose>_default --network-alias mock-ai-0 --network-alias mock-ai-1 ...
// เลือกคำตอบจากคำว่า case_<key> ในชื่อไฟล์ (X-Filename) · ตอบรูปแบบเดียวกับ mock (/predict → {"raw": {...}})
const http = require('http');
const LN = Math.log(0.905);
const obj = (net, vat, gross, extra = {}) => ({ invoice_no: 'INV-1', invoice_date: '2026-12-21', seller: 'MOCK', client: 'MOCK', net, vat, gross, ...extra });
const J = (o) => JSON.stringify(o);
const CASES = {
  ok_ref: { text: J(obj('$ 100,00', '$ 7,00', '$ 107,00')) },
  space1000: { text: J(obj('$ 8 248,29', '$ 577,38', '$ 8 825,67')) },
  nbsp1000: { text: J(obj('$\u00a08\u00a0248,29', '$ 577,38', '$\u00a08\u00a0825,67')) },
  dotk_all: { text: J(obj('1.000,00', '70,00', '1.070,00')) },
  dotk_gross: { text: J(obj('$ 1000,00', '$ 70,00', '$ 1.070,00')) },
  us_format: { text: J(obj('$ 1,000.00', '$ 70.00', '$ 1,070.00')) },
  zero: { text: J(obj('$ 0,00', '$ 0,00', '$ 0,00')) },
  neg: { text: J(obj('$ -100,00', '$ -7,00', '$ -107,00')) },
  neg_prefix: { text: J(obj('$ 100,00', '$ 7,00', '-$ 107,00')) },
  net_null: { text: J(obj(null, '$ 7,00', '$ 999,99')) },
  vat_null: { text: J(obj('$ 100,00', null, '$ 999,99')) },
  net_text: { text: J(obj('abc', '$ 7,00', '$ 999,99')) },
  num_json: { text: J(obj(100, 7, 107)) },
  fence_json: { text: '```json\n' + J(obj('$ 100,00', '$ 7,00', '$ 107,00')) + '\n```' },
  fence_plain: { text: '```\n' + J(obj('$ 100,00', '$ 7,00', '$ 107,00')) + '\n```' },
  prose_json: { text: 'Here is the JSON: ' + J(obj('$ 100,00', '$ 7,00', '$ 107,00')) },
  not_json: { text: 'I cannot read this invoice.' },
  array_json: { text: '[' + J(obj('$ 100,00', '$ 7,00', '$ 107,00')) + ']' },
  empty_obj: { text: '{}' },
  ws_two: { text: J(obj('$ 100,00', '$ 7,00', '$ 107,00', { invoice_no: '   ', invoice_date: '\t' })) },
  ws_one: { text: J(obj('$ 100,00', '$ 7,00', '$ 107,00', { seller: ' ' })) },
  lp_empty: { text: J(obj('$ 100,00', '$ 7,00', '$ 107,00')), logprobs: [] },
  lp_missing: { text: J(obj('$ 100,00', '$ 7,00', '$ 107,00')), logprobs: undefined },
  lp_high: { text: J(obj('$ 100,00', '$ 7,00', '$ 107,00')), logprobs: [{ token: '$ 107,00', logprob: 3 }] },
  lp_two: { text: J(obj('$ 100,00', '$ 7,00', '$ 107,00')), logprobs: [{ token: '$ 10', logprob: Math.log(0.9) }, { token: '7,00', logprob: Math.log(0.9) }] },
  lp_nan: { text: J(obj('$ 100,00', '$ 7,00', '$ 107,00')), logprobs: [{ token: '$ 107,00', logprob: 'NaN' }] },
  huge: { text: J(obj('$ 99999999999,99', '$ 0,00', '$ 99999999999,99')) },
  three_dec: { text: J(obj('$ 100,005', '$ 7,00', '$ 107,00')) },
  raw_missing: { body: J({ served_by: 'fake' }) },
  html_body: { body: '<html>bad gateway</html>' },
};
http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') { res.end('ok'); return; }
  req.on('data', () => {});
  req.on('end', () => {
    let name = ''; try { name = decodeURIComponent(req.headers['x-filename'] || ''); } catch {}
    const key = (/case_([a-z0-9_]+?)(?:\.|$)/i.exec(name) || [])[1];
    const c = CASES[key] || CASES.ok_ref;
    res.setHeader('Content-Type', 'application/json');
    if (c.body) { res.end(c.body); return; }
    const raw = { text: c.text, completion_tokens: 48 };
    if (!('logprobs' in c)) raw.logprobs = [{ token: 'gross', logprob: LN }];
    else if (c.logprobs !== undefined) raw.logprobs = c.logprobs;
    res.end(JSON.stringify({ raw, served_by: 'fake-ai' }));
  });
}).listen(8000, () => console.log('[fake-ai] listening :8000 cases=' + Object.keys(CASES).length));
