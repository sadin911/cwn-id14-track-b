import { destroySession, clearCookie } from '@/lib/auth.js';
export const dynamic = 'force-dynamic';
export async function POST() {
  await destroySession(); // ลบเฉพาะเซสชันของคุกกี้นี้ เครื่องอื่นของผู้ใช้เดียวกันยังใช้ได้
  const res = Response.json({ ok: true });
  res.headers.append('Set-Cookie', clearCookie());
  return res;
}
