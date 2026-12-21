import { pageGuard } from '@/lib/auth.js';
import Telemetry from '@/components/Telemetry.js';
export const dynamic = 'force-dynamic';
export default async function Page() { await pageGuard(['admin', 'reviewer']); return <Telemetry />; }
