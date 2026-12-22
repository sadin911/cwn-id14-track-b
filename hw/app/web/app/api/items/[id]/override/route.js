import { apiGuard } from '@/lib/auth.js';
import { pool, ready } from '@/lib/db.js';
import { countChars } from '@/lib/rules.js';
import { isItemId } from '@/lib/ids.js';
export const dynamic = 'force-dynamic';
const ALLOWED = ['OK', 'WARN', 'ALERT', 'INVALID'];

export async function GET(_req, { params }) { // ประวัติการแก้
  const { err } = await apiGuard(['reviewer']);
  if (err) return err;
  const id = (await params).id;
  if (!isItemId(id)) return Response.json({ error: 'รหัสรายการไม่ถูกต้อง' }, { status: 400 });
  await ready();
  const exists = await pool.query('SELECT 1 FROM items WHERE id=$1', [id]);
  if (!exists.rows.length) return Response.json({ error: 'ไม่พบรายการ' }, { status: 404 });
  const r = await pool.query('SELECT old_status, new_status, reason, by_user, at FROM overrides WHERE item_id=$1 ORDER BY id', [id]);
  return Response.json({ rows: r.rows });
}
export async function POST(req, { params }) {
  const { s, err } = await apiGuard(['reviewer']);
  if (err) return err;
  const { status, reason } = await req.json().catch(() => ({}));
  if (!ALLOWED.includes(status)) return Response.json({ error: 'สถานะที่เลือกไม่ถูกต้อง' }, { status: 400 });
  if (countChars(reason ?? '') < 10) return Response.json({ error: 'เหตุผลต้องยาวอย่างน้อย 10 ตัวอักษร (ไม่นับช่องว่างหัวท้าย)' }, { status: 400 });
  const id = (await params).id;
  if (!isItemId(id)) return Response.json({ error: 'รหัสรายการไม่ถูกต้อง' }, { status: 400 });
  await ready();
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const it = (await c.query('SELECT status FROM items WHERE id=$1 FOR UPDATE', [id])).rows[0];
    if (!it) { await c.query('ROLLBACK'); return Response.json({ error: 'ไม่พบรายการ' }, { status: 404 }); }
    if (['QUEUED', 'PROCESSING'].includes(it.status)) { await c.query('ROLLBACK'); return Response.json({ error: 'แก้ผลได้เมื่อรายการประมวลผลเสร็จแล้วเท่านั้น' }, { status: 409 }); }
    await c.query('INSERT INTO overrides (item_id, old_status, new_status, reason, by_user) VALUES ($1,$2,$3,$4,$5)', [id, it.status, status, String(reason).trim(), s.username]);
    await c.query('UPDATE items SET status=$2 WHERE id=$1', [id, status]);
    await c.query('COMMIT');
    return Response.json({ ok: true });
  } catch { await c.query('ROLLBACK').catch(() => {}); return Response.json({ error: 'บันทึกไม่สำเร็จ' }, { status: 500 }); } finally { c.release(); }
}
