import { apiGuard } from '@/lib/auth.js';
import { q } from '@/lib/db.js';
export const dynamic = 'force-dynamic';
export async function GET() {
  const { err } = await apiGuard(['admin', 'reviewer']);
  if (err) return err;
  const pending = (await q("SELECT count(*)::int AS n FROM items WHERE NOT urgent AND status IN ('QUEUED','PROCESSING')")).rows[0].n;
  const paused = (await q("SELECT v FROM settings WHERE k='paused'")).rows[0].v === '1';
  // upstream: นับคำตอบที่ได้จริง · down = คำขอล่าสุดล้มเหลว หรือเงียบเกิน 30 วินาทีขณะที่ upstream อื่นยังตอบ
  const rows = (await q(
    `SELECT u.upstream,
       (SELECT count(*)::int FROM items i WHERE i.upstream = u.upstream AND i.model_status IS NOT NULL AND i.model_status <> 'ERROR') AS count,
       (SELECT ok FROM upstream_events e WHERE e.upstream = u.upstream ORDER BY id DESC LIMIT 1) AS last_ok,
       (SELECT max(at) FROM upstream_events e WHERE e.upstream = u.upstream AND ok) AS last_ok_at,
       (SELECT max(at) FROM upstream_events e WHERE e.upstream <> u.upstream AND ok) AS other_ok_at
     FROM (SELECT DISTINCT upstream FROM upstream_events) u ORDER BY u.upstream`)).rows;
  const now = Date.now();
  const ups = rows.map((r) => {
    const silent = r.other_ok_at && now - new Date(r.other_ok_at).getTime() < 30000 && (!r.last_ok_at || now - new Date(r.last_ok_at).getTime() > 30000);
    return { upstream: r.upstream, count: r.count, state: r.last_ok === false || silent ? 'down' : 'up' };
  });
  return Response.json({ pending, paused, upstreams: ups });
}
