'use client';
import { useEffect, useState, useCallback } from 'react';
export default function ReportView({ today, labels, red }) {
  const [date, setDate] = useState(today); const [rows, setRows] = useState([]);
  const load = useCallback(async () => { const r = await fetch(`/api/report?date=${date}`, { cache: 'no-store' }); if (r.ok) setRows((await r.json()).rows); }, [date]);
  useEffect(() => { load(); const t = setInterval(load, 2000); return () => clearInterval(t); }, [load]);
  return (
    <>
      <h2>รายงานรายวัน</h2>
      <div className="card row">
        <label style={{ margin: 0 }}>วันที่ (เวลาไทย)</label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} data-testid="report-date" />
        <a className="btn" href={`/api/report/csv?date=${date}`} data-testid="report-export-csv" download>ดาวน์โหลด CSV</a>
        <span className="mut">แดงเมื่ออัตราปกติ &lt; {red.toFixed(1)}</span>
      </div>
      <table>
        <thead><tr><th>หน่วยงาน</th><th>ทั้งหมด</th><th>ปกติ</th><th>เตือน</th><th>ต้องจัดการทันที</th><th>ใช้ไม่ได้</th><th>ผิดพลาด</th><th>อัตราปกติ (%)</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.unit} data-testid="report-row" data-unit={r.unit} data-ok-rate={r.ok_rate} data-alert={r.red ? 'red' : 'none'} data-total={r.total}
              data-n-ok={r.ok} data-n-warn={r.warn} data-n-alert={r.alert} data-n-invalid={r.invalid} data-n-error={r.error}>
              <td>{labels[r.unit]} ({r.unit})</td><td>{r.total}</td><td>{r.ok}</td><td>{r.warn}</td><td>{r.alert}</td><td>{r.invalid}</td><td>{r.error}</td>
              <td className={r.red ? 'red' : ''}>{r.ok_rate}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
