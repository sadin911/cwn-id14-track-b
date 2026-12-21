import { apiGuard } from '@/lib/auth.js';
import { q } from '@/lib/db.js';
export const dynamic = 'force-dynamic';
export async function GET() {
  const { s, err } = await apiGuard(['submitter', 'reviewer']);
  if (err) return err;
  const r = await q(
    `SELECT id, name, unit, urgent, status, model_status, seq, attempts, upstream, request_id, answer, error, item_no, created_at,
            (SELECT count(*)::int FROM overrides o WHERE o.item_id = items.id) AS n_override
     FROM items WHERE ($1::text IS NULL OR unit = $1) ORDER BY id DESC LIMIT 1000`, [s.role === 'submitter' ? s.unit : null]);
  return Response.json({ role: s.role, rows: r.rows });
}
