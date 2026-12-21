'use client';
import { useState } from 'react';
export default function SubmitForm({ unit, unitLabel, itemLabel }) {
  const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [busy, setBusy] = useState(false);
  async function send(e) {
    e.preventDefault(); setErr(''); setOk(''); setBusy(true);
    const fd = new FormData();
    for (const f of e.target.elements.files.files) fd.append('files', f);
    if (e.target.elements.urgent.checked) fd.append('urgent', '1');
    try {
      const r = await fetch('/api/batches', { method: 'POST', body: fd });
      const j = await r.json();
      if (!r.ok) setErr(j.error + (r.status === 429 ? ` (Retry-After ${r.headers.get('Retry-After')} วินาที)` : ''));
      else { setOk(`รับแล้ว ${j.count} ${itemLabel}${j.urgent ? ' (งานด่วน)' : ''} — ดูผลที่หน้า "ผล"`); e.target.reset(); }
    } finally { setBusy(false); }
  }
  return (
    <form className="card" onSubmit={send}>
      <h2>ส่ง{itemLabel}เป็นชุด · {unitLabel} ({unit})</h2>
      <p className="mut">ชุดปกติ 1–30 {itemLabel} · ชุดด่วน 1–5 {itemLabel} · JPG/PNG ไม่เกิน 5 MB ต่อไฟล์ · ผิดข้อใดข้อหนึ่งไม่รับทั้งชุด</p>
      <input type="file" name="files" multiple accept="image/jpeg,image/png" data-testid="submit-files" />
      <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" name="urgent" data-testid="submit-urgent" /> งานด่วน (ทั้งชุด)</label>
      <div style={{ marginTop: 14 }}><button type="submit" data-testid="submit-send" disabled={busy}>ส่งชุดนี้</button></div>
      {err ? <div className="err" data-testid="submit-error">{err}</div> : null}
      {ok ? <div className="okmsg" data-testid="submit-ok">{ok}</div> : null}
    </form>
  );
}
