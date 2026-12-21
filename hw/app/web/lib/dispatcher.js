import { cfg } from './config.js';
import { pool, ready } from './db.js';
import { PROBLEM, interpretRaw, statusFromAnswer } from './problem.js';

const URGENT_RUN_MAX = 4; // G4

// G3/G4: หยิบรายการถัดไป (ด่วนก่อน แต่ติดกันไม่เกิน 4 เมื่อมีปกติรอ) · ล็อกด้วย settings เพื่อให้ data-seq เรียงตามการหยิบจริง
export async function pickNext() {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const st = Object.fromEntries((await c.query("SELECT k, v FROM settings WHERE k IN ('paused','consec_urgent','seq') ORDER BY k FOR UPDATE")).rows.map((r) => [r.k, r.v]));
    if (st.paused === '1') { await c.query('COMMIT'); return null; }
    const normalWaiting = (await c.query("SELECT 1 FROM items WHERE status='QUEUED' AND NOT urgent LIMIT 1")).rowCount > 0;
    let consec = Number(st.consec_urgent);
    let row = null;
    if (!(normalWaiting && consec >= URGENT_RUN_MAX)) {
      row = (await c.query("SELECT id FROM items WHERE status='QUEUED' AND urgent ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED")).rows[0];
      if (row) consec += 1;
    }
    if (!row) {
      row = (await c.query("SELECT id FROM items WHERE status='QUEUED' AND NOT urgent ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED")).rows[0];
      if (row) consec = 0;
    }
    if (!row) { await c.query('COMMIT'); return null; }
    let seq = Number(st.seq);
    const cur = (await c.query('SELECT seq FROM items WHERE id=$1', [row.id])).rows[0];
    if (cur.seq === null) { seq += 1; await c.query("UPDATE settings SET v=$1 WHERE k='seq'", [String(seq)]); }
    await c.query("UPDATE settings SET v=$1 WHERE k='consec_urgent'", [String(consec)]);
    const it = (await c.query(
      "UPDATE items SET status='PROCESSING', attempts=attempts+1, seq=COALESCE(seq,$2) WHERE id=$1 RETURNING id, name, mime, content, attempts",
      [row.id, seq])).rows[0];
    await c.query('COMMIT');
    return it;
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}

// X-Upstream อาจมีหลายที่อยู่เมื่อ Failover: ตัวสุดท้ายคือที่ตอบ ตัวก่อนหน้าคือที่เชื่อมต่อไม่ได้
const addrs = (h) => (h ? h.split(',').map((x) => x.trim()).filter(Boolean) : []);
async function markFailed(list) { for (const a of list) await pool.query('INSERT INTO upstream_events (upstream, ok) VALUES ($1,false)', [a]); }

async function finish(it, patch, upstream, ok) {
  const sets = Object.keys(patch); const vals = Object.values(patch);
  const r = await pool.query(
    `UPDATE items SET ${sets.map((k, i) => `${k}=$${i + 2}`).join(', ')} WHERE id=$1`, [it.id, ...vals]);
  if (r.rowCount && upstream) await pool.query('INSERT INTO upstream_events (upstream, ok) VALUES ($1,$2)', [upstream, ok]);
}

export async function processItem(it) {
  let upstream = null; let requestId = null; let why = null;
  try {
    const res = await fetch(`${cfg.baseUrl}/predict`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.apiKey}`, 'Content-Type': it.mime, 'X-Filename': encodeURIComponent(it.name), 'X-Attempt': String(it.attempts) },
      body: it.content, signal: AbortSignal.timeout(cfg.timeoutMs),
    });
    const al = addrs(res.headers.get('x-upstream')); upstream = al.at(-1) ?? null; await markFailed(al.slice(0, -1)); requestId = res.headers.get('x-request-id');
    if (res.status !== 200) why = `HTTP ${res.status}`;
    else {
      const body = await res.json();
      const raw = body.raw ?? null; const answer = interpretRaw(raw);
      if (!answer) why = 'แปลงคำตอบของโมเดลไม่ได้';
      else {
        const status = statusFromAnswer(answer, cfg.bug);
        return finish(it, { status, model_status: status, raw: JSON.stringify(raw), answer: JSON.stringify(answer), upstream, request_id: requestId, error: null, finished_at: new Date() }, upstream, true);
      }
    }
  } catch (e) { why = e?.name === 'TimeoutError' ? 'เกิน 60 วินาที' : String(e?.message || e); }
  // G5: ลองซ้ำรวมไม่เกิน 3 ครั้ง
  const patch = it.attempts >= 3
    ? { status: 'ERROR', model_status: 'ERROR', error: why, upstream, request_id: requestId, finished_at: new Date() }
    : { status: 'QUEUED', error: why, upstream, request_id: requestId };
  return finish(it, patch, upstream, false);
}

export function startDispatcher() {
  const g = globalThis;
  if (g.__dispatcher) return;
  g.__dispatcher = true;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  (async () => {
    await ready();
    for (let i = 0; i < cfg.workers; i++) {
      (async () => {
        for (;;) {
          try {
            const it = await pickNext();
            if (!it) { await sleep(80); continue; }
            await processItem(it);
          } catch (e) { console.error('dispatcher:', e?.message); await sleep(500); }
        }
      })();
    }
    console.log(`[dispatcher] started · ${PROBLEM.key} · mode=${cfg.mode} · workers=${cfg.workers}`);
  })();
}
