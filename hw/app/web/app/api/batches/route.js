import { apiGuard } from '@/lib/auth.js';
import { pool, ready } from '@/lib/db.js';
import { checkBatch, queueCap, retryAfter } from '@/lib/rules.js';
import crypto from 'node:crypto';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { s, err } = await apiGuard(['submitter']);
  if (err) return err;
  let form;
  try { form = await req.formData(); } catch { return Response.json({ error: 'อ่านข้อมูลที่ส่งไม่ได้' }, { status: 400 }); }
  const urgent = ['1', 'true', 'on'].includes(String(form.get('urgent') || ''));
  const files = [];
  for (const f of form.getAll('files')) {
    if (typeof f === 'string') continue;
    const buf = Buffer.from(await f.arrayBuffer());
    files.push({ name: f.name, size: buf.length, buf });
  }
  const bad = checkBatch(files, urgent);
  if (bad) return Response.json({ error: bad }, { status: 400 });

  await ready();
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock(2)'); // กันชุดที่ส่งพร้อมกันนับเพดานซ้ำ
    if (!urgent) { // G6: ชุดด่วนไม่ถูกนับและไม่ถูกปฏิเสธ
      const P = (await c.query("SELECT count(*)::int AS n FROM items WHERE NOT urgent AND status IN ('QUEUED','PROCESSING')")).rows[0].n;
      if (P + files.length > queueCap()) {
        await c.query('ROLLBACK');
        const ra = retryAfter(P, files.length);
        return Response.json({ error: `ระบบยังรับไม่ไหว (คิวปกติ ${P} + ${files.length} เกิน 200) — ลองส่งใหม่ในอีก ${ra} วินาที` },
          { status: 429, headers: { 'Retry-After': String(ra) } });
      }
    }
    const batch = crypto.randomUUID();
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const sniff = f.buf[0] === 0xff ? 'image/jpeg' : 'image/png';
      await c.query(
        'INSERT INTO items (batch_id,item_no,name,unit,submitted_by,urgent,content,mime) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        [batch, i + 1, f.name, s.unit, s.username, urgent, f.buf, sniff]);
    }
    await c.query('COMMIT');
    return Response.json({ ok: true, batch, count: files.length, urgent }, { status: 201 });
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); return Response.json({ error: 'บันทึกไม่สำเร็จ' }, { status: 500 }); } finally { c.release(); }
}
