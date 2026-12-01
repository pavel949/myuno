import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLifeSituations } from './useLifeOS';
import { useSituationServiceCounts } from './useSituationServiceCounts';
import { listPublicSituations } from '@/lib/lifeos/publicSituations';

/** Ids of situations that have at least one active scenario (public read). */
function useScenarioSituationIds() {
  return useQuery({
    queryKey: ['life-scenario-situation-ids'],
    queryFn: async () => {
      const { data, error } = await supabase.from('life_scenarios').select('life_situation_id').eq('is_active', true);
      if (error) throw error;
      return new Set((data ?? []).map(row => row.life_situation_id as string));
    },
    staleTime: 5 * 60 * 1000,
  });
}

/** Life situations as listed to visitors: database records, minus role mirrors and empty entries. */
export function usePublicLifeSituations() {
  const situations = useLifeSituations();
  const counts = useSituationServiceCounts();
  const scenarios = useScenarioSituationIds();
  // A failed content read leaves content unknown; the list then hides role mirrors only.
  const contentSettled = !counts.isLoading && !scenarios.isLoading;
  const data = useMemo(
    () => situations.data && contentSettled
      ? listPublicSituations(situations.data, counts.isError ? undefined : counts.data, scenarios.isError ? undefined : scenarios.data)
      : undefined,
    [situations.data, contentSettled, counts.data, counts.isError, scenarios.data, scenarios.isError],
  );
  return { data, isLoading: situations.isLoading || !contentSettled, isError: situations.isError, refetch: situations.refetch };
}
