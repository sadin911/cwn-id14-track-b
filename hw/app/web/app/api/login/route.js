import { q, checkPassword } from '@/lib/db.js';
import { makeCookie, sessionCookie } from '@/lib/auth.js';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  const { username, password } = await req.json().catch(() => ({}));
  const r = await q('SELECT username, pw, role FROM users WHERE username=$1', [String(username || '')]);
  const u = r.rows[0];
  if (!u || !checkPassword(String(password || ''), u.pw)) return Response.json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' }, { status: 401 });
  const res = Response.json({ ok: true, role: u.role });
  res.headers.append('Set-Cookie', sessionCookie(await makeCookie(u.username)));
  return res;
}
