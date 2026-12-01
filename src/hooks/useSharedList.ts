import { useMemo } from 'react';
import { useTaxonomy } from '@/hooks/useTaxonomy';
import type { SharedListOption } from '@/lib/taxonomies/sharedList';

const aliasesOf = (metadata: Record<string, unknown> | undefined): string[] =>
  Array.isArray(metadata?.aliases) ? metadata.aliases.filter((alias): alias is string => typeof alias === 'string') : [];

/** A shared list (`lookup_values`) for catalogue filters: bedrooms, pool, cuisine, yacht type, marina and so on. */
export function useSharedList(lookupType: string) {
  const { options, isLoading, error } = useTaxonomy(lookupType);
  const list = useMemo<SharedListOption[]>(
    () => (options ?? []).map(option => ({
      key: option.value,
      labelEn: option.labelEn,
      labelRu: option.labelRu || option.labelEn,
      labelTh: option.labelTh,
      aliases: aliasesOf(option.metadata),
      metadata: option.metadata,
    })),
    [options],
  );
  return { options: list, isLoading, isError: Boolean(error) };
}
