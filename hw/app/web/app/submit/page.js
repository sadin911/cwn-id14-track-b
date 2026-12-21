import { pageGuard } from '@/lib/auth.js';
import { PROBLEM } from '@/lib/problem.js';
import SubmitForm from '@/components/SubmitForm.js';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const s = await pageGuard(['submitter']);
  return <SubmitForm unit={s.unit} unitLabel={PROBLEM.unitLabels[s.unit]} itemLabel={PROBLEM.itemLabel} />;
}
