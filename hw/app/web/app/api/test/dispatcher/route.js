import { cfg } from '@/lib/config.js';
import { q } from '@/lib/db.js';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  if (!cfg.testApi || req.headers.get('x-test-key') !== cfg.testKey) return Response.json({ error: 'forbidden' }, { status: 403 });
  const { paused } = await req.json().catch(() => ({}));
  await q("UPDATE settings SET v=$1 WHERE k='paused'", [paused ? '1' : '0']);
  return Response.json({ ok: true, paused: !!paused });
}
