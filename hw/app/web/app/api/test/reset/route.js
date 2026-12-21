import { cfg } from '@/lib/config.js';
import { pool, ready } from '@/lib/db.js';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  if (!cfg.testApi || req.headers.get('x-test-key') !== cfg.testKey) return Response.json({ error: 'forbidden' }, { status: 403 });
  await ready();
  // หยุด Dispatcher แล้วรอรายการที่กำลังประมวลผลค้างอยู่ให้จบก่อน (กัน race กับ TC ก่อนหน้า) แล้วจึงล้างข้อมูล
  await pool.query("UPDATE settings SET v='1' WHERE k='paused'");
  for (let i = 0; i < 100; i++) {
    if ((await pool.query("SELECT 1 FROM items WHERE status='PROCESSING' LIMIT 1")).rowCount === 0) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  await pool.query('TRUNCATE items, overrides, upstream_events RESTART IDENTITY');
  await pool.query("UPDATE settings SET v='0' WHERE k IN ('paused','consec_urgent','seq')");
  return Response.json({ ok: true });
}
