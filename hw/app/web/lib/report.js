import { q } from './db.js';
import { PROBLEM } from './problem.js';

const FINAL = ['OK', 'WARN', 'ALERT', 'INVALID', 'ERROR'];
export const todayBkk = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());

// Accept only ISO dates that map to an actual day in the Gregorian calendar.
export function isRealDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split('-').map(Number);
  if (year === 0) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

// G9: OK ÷ (OK+WARN+ALERT) × 100 ปัดครึ่งขึ้น 1 ตำแหน่ง (เลขจำนวนเต็ม ×10) · ตัวหาร 0 → NA
export function okRateX10(ok, warn, alert) {
  const d = ok + warn + alert;
  if (d === 0) return null;
  return Math.floor((ok * 2000 + d) / (2 * d));
}
export const fmtRate = (x) => (x === null ? 'NA' : (x / 10).toFixed(1));

export async function buildReport(date) {
  const r = await q(
    `SELECT unit, status, count(*)::int AS n FROM items
     WHERE (created_at AT TIME ZONE 'Asia/Bangkok')::date = $1::date AND status = ANY($2) GROUP BY unit, status`,
    [date, FINAL]);
  return ['U1', 'U2'].map((unit) => {
    const c = Object.fromEntries(FINAL.map((s) => [s, 0]));
    for (const row of r.rows) if (row.unit === unit) c[row.status] = row.n;
    const x10 = okRateX10(c.OK, c.WARN, c.ALERT);
    return {
      date, unit, total: FINAL.reduce((a, s) => a + c[s], 0), ok: c.OK, warn: c.WARN, alert: c.ALERT, invalid: c.INVALID, error: c.ERROR,
      ok_rate: fmtRate(x10), red: x10 !== null && x10 < PROBLEM.redBelowX10,
    };
  });
}
export const toCsv = (rows) =>
  ['date,unit,total,ok,warn,alert,invalid,error,ok_rate',
    ...rows.map((r) => [r.date, r.unit, r.total, r.ok, r.warn, r.alert, r.invalid, r.error, r.ok_rate].join(','))].join('\n') + '\n';
