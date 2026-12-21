'use client';
import { useState } from 'react';
export default function LoginForm() {
  const [err, setErr] = useState('');
  async function go(e) {
    e.preventDefault(); setErr('');
    const f = new FormData(e.target);
    const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: f.get('u'), password: f.get('p') }) });
    const j = await r.json();
    if (!r.ok) return setErr(j.error);
    window.location.href = j.role === 'submitter' ? '/submit' : j.role === 'reviewer' ? '/results' : '/telemetry';
  }
  return (
    <form className="card" onSubmit={go} style={{ maxWidth: 420 }}>
      <h2>เข้าสู่ระบบ</h2>
      <label>ชื่อผู้ใช้</label><input type="text" name="u" data-testid="login-username" autoComplete="username" />
      <label>รหัสผ่าน</label><input type="password" name="p" data-testid="login-password" autoComplete="current-password" />
      <div style={{ marginTop: 16 }}><button data-testid="login-submit" type="submit">เข้าสู่ระบบ</button></div>
      {err ? <div className="err" data-testid="login-error">{err}</div> : null}
    </form>
  );
}
