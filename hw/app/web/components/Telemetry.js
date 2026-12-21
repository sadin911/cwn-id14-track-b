'use client';
import { useEffect, useState } from 'react';
export default function Telemetry() {
  const [d, setD] = useState({ pending: 0, paused: false, upstreams: [] });
  useEffect(() => { const f = async () => { const r = await fetch('/api/telemetry', { cache: 'no-store' }); if (r.ok) setD(await r.json()); }; f(); const t = setInterval(f, 1000); return () => clearInterval(t); }, []);
  return (
    <>
      <h2>สถานะการทำงานของระบบ</h2>
      <div className="card">รายการปกติที่รอ/กำลังตรวจ: <b data-testid="telemetry-pending">{d.pending}</b>{d.paused ? <span className="mut"> · Dispatcher หยุดอยู่</span> : null}</div>
      <table>
        <thead><tr><th>upstream</th><th>สถานะ</th><th>จำนวนคำตอบ</th></tr></thead>
        <tbody>{d.upstreams.map((u) => (
          <tr key={u.upstream} data-testid="upstream-row" data-upstream={u.upstream} data-state={u.state} data-count={u.count}>
            <td>{u.upstream}</td><td><span className={`badge ${u.state === 'up' ? 's-OK' : 's-ALERT'}`}>{u.state}</span></td><td>{u.count}</td>
          </tr>))}</tbody>
      </table>
    </>
  );
}
