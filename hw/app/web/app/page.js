import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth.js';
export const dynamic = 'force-dynamic';
export default async function Home() {
  const s = await getSession();
  redirect(!s ? '/login' : s.role === 'submitter' ? '/submit' : s.role === 'reviewer' ? '/results' : '/telemetry');
}
