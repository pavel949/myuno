import { useCallback, useEffect } from 'react';
import { useSharedList } from '@/hooks/useSharedList';
import { districtLabel, registerSharedDistricts, type DistrictOption } from '@/lib/taxonomies/districts';

/** The shared district list for every catalogue filter (`lookup_values`, type `district`). */
export function useDistricts() {
  const { options, isLoading, isError } = useSharedList('district');
  // Label helpers outside React (`getDistrictLabel`) read the same loaded list.
  useEffect(() => { registerSharedDistricts(options); }, [options]);
  return { districts: options as DistrictOption[], isLoading, isError };
}

/** Localized district name from the shared list; the stored text itself while loading or when it is not in the list. */
export function useDistrictLabel() {
  const { districts } = useDistricts();
  return useCallback((value: string, language: string) => districtLabel(value, districts, language), [districts]);
}
