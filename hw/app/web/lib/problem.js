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
    const sum = raw.logprobs.reduce((a, t) => a + Number(t.logprob || 0), 0);
    conf = Math.max(0, Math.min(100, Math.floor(Math.exp(sum) * 100 + 1e-9)));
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
