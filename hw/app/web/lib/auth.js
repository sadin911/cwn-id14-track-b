import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cfg } from './config.js';
import * as db from './db.js';

// EXP-03 (decision.md จาก B02): เซสชันเก็บฝั่งเซิร์ฟเวอร์ในตาราง sessions
// คุกกี้ hw_session = `<token>.<hmac>`; แถวในตารางใช้ id = SHA-256(token) จึงไม่เก็บ token ดิบ
// อายุคงที่ 8 ชม. นับจาก login (ไม่ต่ออายุ) · logout ลบเฉพาะแถวของคุกกี้นั้น เครื่องอื่นของผู้ใช้เดียวกันไม่หลุด
export const COOKIE = 'hw_session';
export const SESSION_MAX_AGE = 28800; // วินาที

const g = globalThis;
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/; // 32 ไบต์ base64url
const SIG_RE = /^[0-9a-f]{64}$/;

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

// เตรียมตาราง sessions และ secret ครั้งเดียวต่อโปรเซส (ใต้ advisory lock กันหลายอินสแตนซ์สร้างพร้อมกัน)
// secret: SESSION_SECRET จาก deployment ก่อน · ถ้า db.js มีฟังก์ชันอ่าน secret (B03) ใช้ตัวนั้น
// · ไม่เช่นนั้นสุ่มครั้งแรกแล้วเก็บใน settings.session_secret (คงอยู่ข้ามรีสตาร์ต และ /api/test/reset ไม่ลบ)
function prepare() {
  if (!g.__authReady) {
    g.__authReady = (async () => {
      await db.ready();
      const c = await db.pool.connect();
      try {
        await c.query('SELECT pg_advisory_lock(5305)');
        try {
          await c.query(`
            CREATE TABLE IF NOT EXISTS sessions (
              id text PRIMARY KEY, username text NOT NULL,
              created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL);
            CREATE INDEX IF NOT EXISTS sessions_username ON sessions (username);
            CREATE INDEX IF NOT EXISTS sessions_expires ON sessions (expires_at);`);
          let secret = cfg.secret;
          if (!secret && typeof db.getSessionSecret === 'function') secret = await db.getSessionSecret();
          if (!secret) {
            await c.query("INSERT INTO settings (k, v) VALUES ('session_secret', $1) ON CONFLICT DO NOTHING", [crypto.randomBytes(32).toString('hex')]);
            secret = (await c.query("SELECT v FROM settings WHERE k='session_secret'")).rows[0].v;
          }
          return { secret };
        } finally { await c.query('SELECT pg_advisory_unlock(5305)'); }
      } finally { c.release(); }
    })().catch((e) => { g.__authReady = null; throw e; });
  }
  return g.__authReady;
}

const sign = (secret, token) => crypto.createHmac('sha256', secret).update(token).digest('hex');

// แยกและตรวจลายเซ็นคุกกี้ (timingSafeEqual) คืน token หรือ null
async function verifiedToken(value) {
  if (typeof value !== 'string') return null;
  const i = value.lastIndexOf('.');
  if (i < 0) return null;
  const token = value.slice(0, i), sig = value.slice(i + 1);
  if (!TOKEN_RE.test(token) || !SIG_RE.test(sig)) return null;
  const { secret } = await prepare();
  const a = Buffer.from(sign(secret, token), 'hex'), b = Buffer.from(sig, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? token : null;
}

// สร้างเซสชันใหม่ของการ login ครั้งนี้ และคืนค่าคุกกี้ (async: ผู้เรียกต้อง await)
export async function makeCookie(user) {
  const { secret } = await prepare();
  const token = crypto.randomBytes(32).toString('base64url');
  await db.q('DELETE FROM sessions WHERE expires_at < now()');
  await db.q("INSERT INTO sessions (id, username, expires_at) VALUES ($1, $2, now() + make_interval(secs => $3))", [sha256(token), String(user), SESSION_MAX_AGE]);
  return `${token}.${sign(secret, token)}`;
}

export const sessionCookie = (value) => `${COOKIE}=${value}; Max-Age=${SESSION_MAX_AGE}; Path=/; HttpOnly; SameSite=Lax`;
export const clearCookie = () => `${COOKIE}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax`;

// ลบเฉพาะแถวเซสชันของคุกกี้นี้ (ไม่ระบุ value = อ่านจากคำขอปัจจุบัน)
export async function destroySession(value) {
  try {
    const v = value ?? (await cookies()).get(COOKIE)?.value;
    const token = await verifiedToken(v);
    if (token) await db.q('DELETE FROM sessions WHERE id=$1', [sha256(token)]);
  } catch { /* logout ต้องล้างคุกกี้ได้เสมอ */ }
}

export async function getSession() {
  try {
    const token = await verifiedToken((await cookies()).get(COOKIE)?.value);
    if (!token) return null;
    const r = await db.q(
      'SELECT u.username, u.role, u.unit FROM sessions s JOIN users u USING (username) WHERE s.id=$1 AND s.expires_at > now()',
      [sha256(token)]);
    return r.rows[0] || null;
  } catch { return null; }
}

// API: คืน session หรือ Response (401/403)
export async function apiGuard(roles) {
  const s = await getSession();
  if (!s) return { err: Response.json({ error: 'ต้องเข้าสู่ระบบก่อน' }, { status: 401 }) };
  if (roles && !roles.includes(s.role)) return { err: Response.json({ error: 'ไม่มีสิทธิ์ใช้งานส่วนนี้' }, { status: 403 }) };
  return { s };
}
// หน้าเว็บ: ไม่มีสิทธิ์ → /login
export async function pageGuard(roles) {
  const s = await getSession();
  if (!s || (roles && !roles.includes(s.role))) redirect('/login');
  return s;
}
