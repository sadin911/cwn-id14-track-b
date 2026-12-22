// ส่วนที่ต่างกันของโจทย์ — ข้อ 3 InvoiceFlow (แทร็ก B)
export const PROBLEM = {
  id: 3, key: 'invoiceflow', track: 'B', title: 'InvoiceFlow', subtitle: 'อ่านใบแจ้งหนี้และตรวจยอด',
  redBelowX10: 800, // G10: อัตราปกติ < 80.0 → แดง (เทียบเป็นจำนวนเต็ม ×10)
  unitLabels: { U1: 'แผนกจัดซื้อ', U2: 'แผนกคลังสินค้า' },
  itemLabel: 'ใบแจ้งหนี้',
};

// ยอดเงิน → จำนวนเต็มหน่วยเซนต์: ตัด $ และช่องว่างทุกตัว → , เป็นจุดทศนิยม → ×100 ปัดจำนวนเต็ม · แปลงไม่ได้ = null
export function toCents(v) {
  if (v === null || v === undefined) return null;
  const t = String(v).replace(/[$\s]/g, '').replace(/,/g, '.');
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Math.round(parseFloat(t) * 100);
}
const text = (v) => { if (v === null || v === undefined) return null; const s = String(v).trim(); return s === '' ? null : s; };

// raw.text (JSON 1 ก้อน) → answer · conf_pct = ⌊exp(Σ logprob ของ token ช่อง gross) × 100⌋ · แปลงไม่ได้ = null (ถือเป็นล้มเหลวตาม G5)
export function interpretRaw(raw) {
  if (!raw || typeof raw.text !== 'string') return null;
  let o;
  try { o = JSON.parse(raw.text.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { return null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  let conf = 0;
  if (Array.isArray(raw.logprobs) && raw.logprobs.length) {
    // logprob ที่ไม่ใช่ตัวเลขจำกัด (null · NaN · Infinity · สตริง) = ไม่มีความมั่นใจ → conf_pct 0
    if (raw.logprobs.every((t) => t && typeof t.logprob === 'number' && Number.isFinite(t.logprob))) {
      const sum = raw.logprobs.reduce((a, t) => a + t.logprob, 0);
      const c = Math.floor(Math.exp(sum) * 100 + 1e-9);
      conf = Number.isFinite(c) ? Math.max(0, Math.min(100, c)) : 0;
    }
  }
  return {
    invoice_no: text(o.invoice_no), invoice_date: text(o.invoice_date), seller: text(o.seller), client: text(o.client),
    net_c: toCents(o.net), vat_c: toCents(o.vat), gross_c: toCents(o.gross), conf_pct: conf,
  };
}

const RANK = { OK: 0, WARN: 1, ALERT: 2, INVALID: 3 };
export const higher = (a, b) => (RANK[a] >= RANK[b] ? a : b);

// R1–R4 + G7 · bug = BUG_MODE (ผิดที่ค่าขอบ 3 ข้อ: R1 · R2 · G3 — ดู docs/BUGS-SECRET.md)
export function statusFromAnswer(a, bug = false) {
  const { invoice_no, invoice_date, seller, client, net_c, vat_c, gross_c } = a;
  if (gross_c === null || gross_c <= 0) return 'INVALID'; // R4
  let s = 'OK';
  if (net_c !== null && vat_c !== null) { // R1: D = |net + vat − gross| เป็นเซนต์ · ขาดหรือเกินก็นับ
    const D = Math.abs(net_c + vat_c - gross_c);
    if (D > (bug ? 2 : 1)) s = higher(s, 'ALERT');
  }
  if (bug ? gross_c > 1000000 : gross_c >= 1000000) s = higher(s, 'WARN'); // R2
  const M = [invoice_no, invoice_date, seller, client].filter((x) => x === null).length; // R3
  if (M >= 2) s = higher(s, 'ALERT'); else if (M === 1) s = higher(s, 'WARN');
  return s;
}
export const describeAnswer = (a) => (a ? `gross=${a.gross_c}` : '—');

// ---------- โหมด GPU: เรียก vLLM ผ่าน NGINX (/v1/chat/completions) · prompt และขนาดภาพชุดเดียวกับ ai/common.py ----------
export const IMAGE_SIZE = Number(process.env.IMAGE_SIZE || 1280); // ด้านยาวสุด (พิกเซล) · ไม่ขยาย · JPEG quality 90
export const MAX_TOKENS = 256;
export const SYSTEM_PROMPT = 'You read invoice images. Reply with exactly one JSON object and nothing else, with these keys in this order: '
  + 'invoice_no, invoice_date, seller, client, net, vat, gross. '
  + 'seller and client are the company or person names only, without address. '
  + 'net, vat and gross are the totals in the summary table, copied exactly as printed (keep the $ sign and the comma decimal). '
  + 'Use null for any field you cannot read.';
export const USER_PROMPT = 'Extract the invoice fields as JSON.';

async function resizeJpeg(buf) {
  const sharp = (await import('sharp')).default;
  return sharp(buf).rotate().resize({ width: IMAGE_SIZE, height: IMAGE_SIZE, fit: 'inside', withoutEnlargement: true, kernel: 'lanczos3' })
    .flatten({ background: '#ffffff' }).jpeg({ quality: 90 }).toBuffer();
}

// คำขอไปยังโมเดล: mock = POST /predict (body ภาพ) · gpu = POST /v1/chat/completions ของ vLLM
export async function modelRequest(it, mode) {
  const common = { 'X-Filename': encodeURIComponent(it.name), 'X-Attempt': String(it.attempts) };
  if (mode !== 'gpu') return { path: '/predict', headers: { ...common, 'Content-Type': it.mime }, body: it.content };
  const jpeg = await resizeJpeg(Buffer.from(it.content));
  const body = {
    model: process.env.AI_MODEL || 'trained', temperature: 0, max_tokens: MAX_TOKENS, logprobs: true, top_logprobs: 1,
    messages: [{ role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: [{ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${jpeg.toString('base64')}` } }, { type: 'text', text: USER_PROMPT }] }],
  };
  return { path: '/v1/chat/completions', headers: { ...common, 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

// ช่วงตัวอักษรของค่า gross ในข้อความ (ไม่รวมเครื่องหมายคำพูด) · ตรงกับ gross_span ใน ai/common.py
export function grossSpan(text) {
  const m = /"gross"\s*:\s*/.exec(text); if (!m) return null;
  const i = m.index + m[0].length;
  if (text.startsWith('null', i)) return [i, i + 4];
  if (text[i] === '"') { let j = i + 1; while (j < text.length && !(text[j] === '"' && text[j - 1] !== '\\')) j += 1; return [i + 1, j]; }
  const n = /^-?[\d.,]+/.exec(text.slice(i)); return n ? [i, i + n[0].length] : null;
}
export function grossLogprobs(text, content) {
  const sp = grossSpan(text); if (!sp || !Array.isArray(content)) return [];
  const out = []; let pos = 0;
  for (const c of content) { const tok = c.token ?? ''; const a = pos; const b = pos + tok.length; pos = b; if (a < sp[1] && b > sp[0]) out.push({ token: tok, logprob: Number(c.logprob ?? 0) }); }
  return out;
}
// คำตอบ HTTP → raw ตาม schema แทร็ก B
export function rawFromBody(body, mode) {
  if (mode !== 'gpu') return body?.raw ?? null;
  const ch = body?.choices?.[0]; if (!ch) return null;
  const text = ch.message?.content ?? '';
  return { text, logprobs: grossLogprobs(text, ch.logprobs?.content), completion_tokens: body.usage?.completion_tokens ?? null };
}
