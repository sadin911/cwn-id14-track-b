import { pageGuard } from '@/lib/auth.js';
import { todayBkk } from '@/lib/report.js';
import { PROBLEM } from '@/lib/problem.js';
import ReportView from '@/components/ReportView.js';
export const dynamic = 'force-dynamic';
export default async function Page() { await pageGuard(['reviewer']); return <ReportView today={todayBkk()} labels={PROBLEM.unitLabels} red={PROBLEM.redBelowX10 / 10} />; }
