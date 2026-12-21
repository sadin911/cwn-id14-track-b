export const dynamic = 'force-dynamic';
export async function POST() {
  const res = Response.json({ ok: true });
  res.headers.append('Set-Cookie', 'hw_session=; Path=/; Max-Age=0');
  return res;
}
