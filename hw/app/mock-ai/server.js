// mock-ai โจทย์ 3 InvoiceFlow · ตอบจากชื่อไฟล์ n<net_c>_v<vat_c>_g<gross_c>_m<M> (g0 = gross เป็น null · ไม่ตรงรูปแบบ = n10000_v700_g10700_m0)
// API เดียวกับฝั่ง GPU: POST /predict (body = ไฟล์ภาพ) → {"raw": {"text", "logprobs", "completion_tokens"}}
const http = require('http');
const DELAY = Number(process.env.MOCK_DELAY_MS || 200);
const NAME = process.env.MOCK_NAME || 'mock';

function parse(name) {
  const m = /n(\d+)_v(\d+)_g(\d+)_m(\d+)/i.exec(name);
  return m ? { n: +m[1], v: +m[2], g: +m[3], m: +m[4] } : { n: 10000, v: 700, g: 10700, m: 0 };
}
const money = (c) => `$ ${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')}`; // รูปแบบในใบ: , เป็นจุดทศนิยม
function answerText(a) {
  // m<M>: ให้ M ช่องแรกตามลำดับ invoice_no → invoice_date → seller → client เป็น null · ช่องที่เหลือเป็น "MOCK"
  const o = {};
  ['invoice_no', 'invoice_date', 'seller', 'client'].forEach((h, i) => { o[h] = i < a.m ? null : 'MOCK'; });
  o.net = money(a.n); o.vat = money(a.v); o.gross = a.g === 0 ? null : money(a.g);
  return JSON.stringify(o);
}

http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') { res.end('ok'); return; }
  const chat = req.url.startsWith('/v1/chat/completions');   // จำลอง vLLM ไว้ซ้อมโหมด GPU ของเว็บ (ตอบจากชื่อไฟล์เหมือน /predict)
  if (req.method !== 'POST' || !(req.url.startsWith('/predict') || chat)) { res.statusCode = 404; res.end(); return; }
  req.on('data', () => {});
  req.on('end', () => {
    let name = ''; try { name = decodeURIComponent(req.headers['x-filename'] || ''); } catch {}
    const attempt = Number(req.headers['x-attempt'] || 1);
    const a = parse(name);
    setTimeout(() => {
      if (/poison/i.test(name) || (/fail2/i.test(name) && attempt < 3)) { res.statusCode = 500; res.end(JSON.stringify({ error: 'mock failure' })); return; }
      const grossTok = a.g === 0 ? 'null' : money(a.g);
      res.setHeader('Content-Type', 'application/json');
      // logprob ของ token ช่อง gross: exp(ln 0.905) × 100 = 90.5 → conf_pct = 90
      if (chat) {   // รูปแบบ vLLM: token ทีละ 4 ตัวอักษร · token ที่ทับช่อง gross รวม logprob = ln 0.905
        const text = answerText(a); const toks = text.match(/[\s\S]{1,4}/g);
        const m = /"gross":/.exec(text); const g0 = m.index + m[0].length + (a.g === 0 ? 0 : 1); const g1 = g0 + grossTok.length;
        let pos = 0; const hit = toks.map((t) => { const r = pos < g1 && pos + t.length > g0; pos += t.length; return r; });
        const nHit = hit.filter(Boolean).length;
        const content = toks.map((t, i) => ({ token: t, logprob: hit[i] ? Math.log(0.905) / nHit : -0.001 }));
        res.end(JSON.stringify({ choices: [{ index: 0, message: { role: 'assistant', content: text }, logprobs: { content } }], usage: { completion_tokens: toks.length }, served_by: NAME }));
        return;
      }
      res.end(JSON.stringify({ raw: { text: answerText(a), logprobs: [{ token: grossTok, logprob: Math.log(0.905) }], completion_tokens: 48 }, served_by: NAME }));
    }, DELAY);
  });
}).listen(8000, () => console.log(`[${NAME}] listening :8000 delay=${DELAY}ms`));
