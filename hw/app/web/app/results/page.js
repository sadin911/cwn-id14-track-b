import { pageGuard } from '@/lib/auth.js';
import ResultsTable from '@/components/ResultsTable.js';
export const dynamic = 'force-dynamic';
export default async function Page() { await pageGuard(['submitter', 'reviewer']); return <ResultsTable />; }
