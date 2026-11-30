import { getSessionState } from './actions';
import { BerthPortal } from './BerthPortal';
import { BerthBootstrap } from './BerthBootstrap';

export const dynamic = 'force-dynamic';

export default async function SpecimenPage() {
  const state = await getSessionState();
  if (!state) return <BerthBootstrap />;
  return <BerthPortal state={state} />;
}
