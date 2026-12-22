import { apiGuard } from '@/lib/auth.js';
import { q } from '@/lib/db.js';
import { isItemId } from '@/lib/ids.js';
export const dynamic = 'force-dynamic';
export async function GET(_req, { params }) {
  const { s, err } = await apiGuard(['submitter', 'reviewer']);
  if (err) return err;
  const id = (await params).id;
  if (!isItemId(id)) return Response.json({ error: 'รหัสรายการไม่ถูกต้อง' }, { status: 400 });
  const r = await q('SELECT content, mime, unit FROM items WHERE id=$1', [id]);
  const it = r.rows[0];
  if (!it || (s.role === 'submitter' && it.unit !== s.unit)) return Response.json({ error: 'ไม่พบรายการ' }, { status: 404 });
  return new Response(it.content, { headers: { 'Content-Type': it.mime, 'Cache-Control': 'private, max-age=60' } });
}
