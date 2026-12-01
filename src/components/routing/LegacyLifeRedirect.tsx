import { useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/lib/config/routes';
import { usePublicLifeSituations } from '@/hooks/usePublicLifeSituations';
import { legacyLifeTarget } from '@/lib/lifeos/legacyLifeRedirect';
import { CanonicalPublicRedirect } from './CanonicalPublicRedirect';

/** Retired `/life/:code` and `/life-flow/:code`: forwards to the situation page, never to a missing page. */
export function LegacyLifeRedirect() {
  const { code } = useParams<{ code: string }>();
  const { data, isLoading, isError } = usePublicLifeSituations();
  if (isError) return <CanonicalPublicRedirect to={APP_ROUTES.DISCOVER_SITUATIONS} />;
  const target = legacyLifeTarget(code, isLoading ? undefined : data?.map(situation => situation.code));
  return target ? <CanonicalPublicRedirect to={target} /> : <div aria-busy="true" className="min-h-screen bg-background" />;
}
