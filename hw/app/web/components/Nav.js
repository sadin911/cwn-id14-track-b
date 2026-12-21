'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
const LINKS = { submitter: [['/submit', 'ส่งงาน'], ['/results', 'ผล']], reviewer: [['/results', 'ผล'], ['/report', 'รายงานรายวัน'], ['/telemetry', 'สถานะระบบ']], admin: [['/telemetry', 'สถานะระบบ']] };
export default function Nav({ role, user }) {
  const r = useRouter();
  return (
    <nav>
      {(LINKS[role] || []).map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}
      <span style={{ flex: 1 }} />
      {user ? <><span className="mut" data-testid="whoami">{user}</span>
        <button className="sec" data-testid="logout" onClick={async () => { await fetch('/api/logout', { method: 'POST' }); r.push('/login'); r.refresh(); }}>ออกจากระบบ</button></> : null}
    </nav>
  );
}
