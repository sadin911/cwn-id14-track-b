import { cfg } from './config.js';
import { pool, ready } from './db.js';
import { PROBLEM, interpretRaw, modelRequest, rawFromBody, statusFromAnswer } from './problem.js';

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
// NGINX คั่นด้วย ", " (และ " : " เมื่อ redirect ภายใน)
const addrs = (h) => (h ? h.split(/,|\s:\s/).map((x) => x.trim()).filter(Boolean) : []);
// EXP-04: เมื่อ "no live upstreams" NGINX ใส่ชื่อกลุ่ม (เช่น "ai") แทนที่อยู่ · บันทึกเฉพาะ host:port จริง
const HOST_PORT = /^(?:\[[0-9A-Fa-f:.]+\]|[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?):\d{1,5}$/;
const isAddr = (a) => typeof a === 'string' && HOST_PORT.test(a);
async function markFailed(list) { for (const a of list) if (isAddr(a)) await pool.query('INSERT INTO upstream_events (upstream, ok) VALUES ($1,false)', [a]); }

async function finish(it, patch, upstream, ok) {
  const sets = Object.keys(patch); const vals = Object.values(patch);
  const r = await pool.query(
    `UPDATE items SET ${sets.map((k, i) => `${k}=$${i + 2}`).join(', ')} WHERE id=$1`, [it.id, ...vals]);
  if (r.rowCount && isAddr(upstream)) await pool.query('INSERT INTO upstream_events (upstream, ok) VALUES ($1,$2)', [upstream, ok]);
}

export async function processItem(it) {
  let upstream = null; let requestId = null; let why = null;
  try {
    const rq = await modelRequest(it, cfg.mode);
    const res = await fetch(`${cfg.baseUrl}${rq.path}`, {
      method: 'POST', headers: { Authorization: `Bearer ${cfg.apiKey}`, ...rq.headers }, body: rq.body, signal: AbortSignal.timeout(cfg.timeoutMs),
    });
    const al = addrs(res.headers.get('x-upstream'));
    const last = al.at(-1);
    upstream = isAddr(last) ? last : null; await markFailed(al.slice(0, -1).filter(isAddr)); requestId = res.headers.get('x-request-id');
    if (res.status !== 200) why = `HTTP ${res.status}`;
    else {
      const body = await res.json();
      const raw = rawFromBody(body, cfg.mode); const answer = interpretRaw(raw);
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

// EXP-01: รายการที่ค้าง PROCESSING จาก process ก่อน (web มีตัวเดียว ไม่มี process อื่นถือรายการอยู่)
// คืนตาม G5: attempts < 3 → QUEUED (seq เดิมคงไว้) · attempts ≥ 3 → ERROR
export const RECOVER_ERROR = 'ประมวลผลไม่เสร็จเพราะระบบเริ่มใหม่ (ครบ 3 ครั้ง)';
export async function recoverStuck() {
  const r = await pool.query(
    `UPDATE items SET
       status = CASE WHEN attempts >= 3 THEN 'ERROR' ELSE 'QUEUED' END,
       model_status = CASE WHEN attempts >= 3 THEN 'ERROR' ELSE model_status END,
       error = CASE WHEN attempts >= 3 THEN $1 ELSE error END,
       finished_at = CASE WHEN attempts >= 3 THEN now() ELSE finished_at END
     WHERE status = 'PROCESSING'
     RETURNING status`, [RECOVER_ERROR]);
  const n = { QUEUED: 0, ERROR: 0 };
  for (const x of r.rows) n[x.status] += 1;
  if (r.rowCount) console.log(`[dispatcher] recovered stuck PROCESSING · QUEUED=${n.QUEUED} · ERROR=${n.ERROR}`);
  return n;
}

const RECOVER_TRIES = 11;          // ลองกู้ซ้ำในรอบเดียวกัน (ห่างกัน 1 วินาที)
const RESTART_DELAY_MS = 5000;     // ถ้ากู้ไม่สำเร็จทั้งรอบ: ปล่อยให้เริ่มใหม่ได้ และนัดเริ่มใหม่เอง

function runWorkers() {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
}

// g.__dispatcher: undefined/false = ยังไม่เริ่ม · 'starting' = กำลังกู้รายการค้าง · true = worker ทำงานแล้ว
export function startDispatcher() {
  const g = globalThis;
  if (g.__dispatcher) return;
  g.__dispatcher = 'starting';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  (async () => {
    let recovered = false;
    for (let i = 0; i < RECOVER_TRIES && !recovered; i++) {
      try { await ready(); await recoverStuck(); recovered = true; } catch (e) {
        console.error(`dispatcher recover (${i + 1}/${RECOVER_TRIES}):`, e?.message);
        if (i < RECOVER_TRIES - 1) await sleep(1000);
      }
    }
    // EXP-01: เปิด worker เฉพาะหลังคืนรายการ PROCESSING ที่ค้างสำเร็จแล้วเท่านั้น
    if (!recovered) {
      g.__dispatcher = false; // ให้เรียก startDispatcher() ใหม่ได้
      // ready() ใน db.js เก็บ promise ไว้ใน g.__ready: ถ้าเป็น promise ที่ reject แล้วต้องล้างทิ้ง ไม่งั้นรอบใหม่จะล้มซ้ำทันที
      const rp = g.__ready;
      if (rp) rp.then(() => {}, () => { if (g.__ready === rp) g.__ready = undefined; });
      console.error(`[dispatcher] recover failed · workers not started · retry in ${RESTART_DELAY_MS}ms`);
      setTimeout(startDispatcher, RESTART_DELAY_MS).unref?.();
      return;
    }
    g.__dispatcher = true;
    runWorkers();
    console.log(`[dispatcher] started · ${PROBLEM.key} · mode=${cfg.mode} · workers=${cfg.workers}`);
  })().catch((e) => { g.__dispatcher = false; console.error('[dispatcher] start failed:', e?.message); });
}
