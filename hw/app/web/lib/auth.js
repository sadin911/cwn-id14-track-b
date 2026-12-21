import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cfg } from './config.js';
import { q } from './db.js';

const sign = (s) => crypto.createHmac('sha256', cfg.secret).update(s).digest('hex');
export const makeCookie = (user) => { const p = Buffer.from(JSON.stringify({ u: user, t: Date.now() })).toString('base64url'); return `${p}.${sign(p)}`; };

export async function getSession() {
  const c = (await cookies()).get('hw_session')?.value;
  if (!c) return null;
  const [p, s] = c.split('.');
  if (!p || !s || sign(p) !== s) return null;
  try {
    const { u } = JSON.parse(Buffer.from(p, 'base64url').toString());
    const r = await q('SELECT username, role, unit FROM users WHERE username=$1', [u]);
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
