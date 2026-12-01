import type { SharedListOption } from '@/lib/taxonomies/sharedList';

export interface BedroomFilterOption { id: string; labelEn: string; labelRu: string }

/**
 * Bedroom filter choices from the shared `bedroom_option` list.
 * The catalogue filter means "at least N bedrooms", so numeric entries are labelled "N+";
 * the ids stay the shared keys' numbers so stored links keep working.
 */
export function bedroomFilterOptions(shared: readonly SharedListOption[]): BedroomFilterOption[] {
  return shared.map(option => {
    if (!/^\d+\+?$/.test(option.key)) return { id: option.key, labelEn: option.labelEn, labelRu: option.labelRu };
    const count = option.key.replace('+', '');
    return { id: count, labelEn: `${count}+`, labelRu: `${count}+` };
  });
}
