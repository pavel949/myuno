import { useMemo } from 'react';
import { useTaxonomy } from '@/hooks/useTaxonomy';
import type { DistrictOption } from '@/lib/taxonomies/districts';

/** The shared district list for every catalogue filter (`lookup_values`, type `district`). */
export function useDistricts() {
  const { options, isLoading, error } = useTaxonomy('district');
  const districts = useMemo<DistrictOption[]>(
    () => (options ?? []).map(option => ({ key: option.value, labelEn: option.labelEn, labelRu: option.labelRu || option.labelEn })),
    [options],
  );
  return { districts, isLoading, isError: Boolean(error) };
}
