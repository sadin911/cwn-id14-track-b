import { cfg } from './config.js';

export const MAX_BYTES = 5 * 1024 * 1024;
export const countChars = (s) => [...String(s).trim()].length;

export function sniff(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  return null;
}

// G1 · G2 · G3 — คืนข้อความผิดพลาดหรือ null (ปฏิเสธทั้งชุด)
export function checkBatch(files, urgent) {
  if (files.length < 1) return 'ยังไม่ได้เลือกรูป — ส่งได้ชุดละ 1–30 รูป';
  if (files.length > 30) return `เลือกมา ${files.length} รูป เกิน 30 รูปต่อชุด — ไม่รับทั้งชุด`;
  const urgentMax = cfg.bug ? 6 : 5; // BUG_MODE: G3 ผิดที่ค่าขอบ
  if (urgent && files.length > urgentMax) return `ชุดด่วนส่งได้ไม่เกิน 5 รูป (เลือกมา ${files.length}) — ไม่รับทั้งชุด`;
  for (const f of files) {
    if (f.size > MAX_BYTES) return `ไฟล์ ${f.name} ใหญ่เกิน 5 MB — ไม่รับทั้งชุด`;
    if (!sniff(f.buf)) return `ไฟล์ ${f.name} ไม่ใช่ JPG หรือ PNG — ไม่รับทั้งชุด`;
  }
  return null;
}

// G6: P + n ≤ 200 · Retry-After = max(60, ceil((P+n-200)/8)*60)
export const queueCap = () => 200;
export const retryAfter = (P, n) => Math.max(60, Math.ceil((P + n - 200) / 8) * 60);
