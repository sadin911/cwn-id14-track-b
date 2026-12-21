'use client';
import { useEffect, useState, useCallback } from 'react';
const OPTS = ['OK', 'WARN', 'ALERT', 'INVALID'];
const fmt = (a) => (a ? Object.entries(a).map(([k, v]) => `${k}=${v}`).join(' ') : '—');
export default function ResultsTable() {
  const [data, setData] = useState({ role: null, rows: [] });
  const [dlg, setDlg] = useState(null); const [err, setErr] = useState('');
  const load = useCallback(async () => { const r = await fetch('/api/results', { cache: 'no-store' }); if (r.ok) setData(await r.json()); }, []);
  useEffect(() => { load(); const t = setInterval(load, 1000); return () => clearInterval(t); }, [load]);
  async function save(e) {
    e.preventDefault(); setErr('');
    const f = new FormData(e.target);
    const r = await fetch(`/api/items/${dlg.id}/override`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: f.get('status'), reason: f.get('reason') }) });
    const j = await r.json();
    if (!r.ok) return setErr(j.error);
    setDlg(null); load();
  }
  const reviewer = data.role === 'reviewer';
  return (
    <>
      <h2>ผลการตรวจ <span className="mut">({data.rows.length} รายการ · รายการใหม่อยู่บน)</span></h2>
      <table>
        <thead><tr><th>ภาพ</th><th>ชื่อไฟล์</th><th>หน่วย</th><th>สถานะ</th><th>ผลของโมเดล</th><th>ด่วน</th><th>ลำดับหยิบ</th><th>ครั้ง</th><th>upstream</th><th /></tr></thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={r.id} data-testid="result-row" data-item={r.name} data-unit={r.unit} data-urgent={String(r.urgent)} data-status={r.status}
              data-original-status={r.model_status || ''} data-seq={r.seq ?? ''} data-attempts={r.attempts} data-upstream={r.upstream || ''} data-request-id={r.request_id || ''}>
              <td><img className="thumb" loading="lazy" alt="" src={`/api/items/${r.id}/image`} /></td>
              <td>{r.name}</td><td>{r.unit}</td>
              <td><span className={`badge s-${r.status}`}>{r.status}</span>{r.n_override ? <span className="mut"> · แก้แล้ว</span> : null}</td>
              <td className="mut">{fmt(r.answer)}{r.error ? ` · ${r.error}` : ''}</td>
              <td>{r.urgent ? 'ด่วน' : ''}</td><td>{r.seq ?? ''}</td><td>{r.attempts}</td><td className="mut">{r.upstream || ''}</td>
              <td>{reviewer && !['QUEUED', 'PROCESSING'].includes(r.status) ? <button className="sec" data-testid="override-open" onClick={() => { setErr(''); setDlg(r); }}>แก้ผล</button> : null}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {dlg ? (
        <div className="modal"><form className="box" onSubmit={save}>
          <h3>แก้ผล · {dlg.name}</h3>
          <p className="mut">ผลเดิม: {dlg.model_status || dlg.status} · ปัจจุบัน: {dlg.status}</p>
          <label>สถานะใหม่</label>
          <select name="status" data-testid="override-status" defaultValue={dlg.status}>{OPTS.map((o) => <option key={o}>{o}</option>)}</select>
          <label>เหตุผล (อย่างน้อย 10 ตัวอักษร)</label>
          <textarea name="reason" rows={3} style={{ width: '100%' }} data-testid="override-reason" />
          {err ? <div className="err" data-testid="override-error">{err}</div> : null}
          <div className="row" style={{ marginTop: 14 }}>
            <button type="submit" data-testid="override-submit">บันทึก</button>
            <button type="button" className="sec" onClick={() => setDlg(null)}>ยกเลิก</button>
          </div>
        </form></div>
      ) : null}
    </>
  );
}
