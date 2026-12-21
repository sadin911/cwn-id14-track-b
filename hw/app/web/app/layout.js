import './globals.css';
import { getSession } from '@/lib/auth.js';
import { cfg } from '@/lib/config.js';
import { PROBLEM } from '@/lib/problem.js';
import Nav from '@/components/Nav.js';
export const dynamic = 'force-dynamic';
export const metadata = { title: `${PROBLEM.title} · ${PROBLEM.subtitle}` };

export default async function RootLayout({ children }) {
  const s = await getSession();
  const stamp = [cfg.tag, cfg.mode, cfg.commit, new Date().toISOString(), cfg.mode === 'gpu' && cfg.instanceId ? `instance ${cfg.instanceId}` : null].filter(Boolean).join(' · ');
  return (
    <html lang="th">
      <body>
        <header className="top">
          <h1>{PROBLEM.title}</h1>
          <Nav role={s?.role || null} user={s?.username || null} />
        </header>
        <main>{children}</main>
        <footer className="stamp" data-testid="build-stamp">{stamp}</footer>
      </body>
    </html>
  );
}
