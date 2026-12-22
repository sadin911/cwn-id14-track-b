import { apiGuard } from '@/lib/auth.js';
import { buildReport, isRealDate, todayBkk } from '@/lib/report.js';
export const dynamic = 'force-dynamic';
export async function GET(req) {
  const { err } = await apiGuard(['reviewer']);
  if (err) return err;
  const date = new URL(req.url).searchParams.get('date') || todayBkk();
  if (!isRealDate(date)) return Response.json({ error: 'รูปแบบวันที่ไม่ถูกต้อง' }, { status: 400 });
  return Response.json({ date, rows: await buildReport(date) });
}
