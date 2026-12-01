import type { FilterConfig, FilterOption } from '@/components/filters/UniversalFilter';

/** A filter panel with one section's choices replaced by a shared list, so chips and panel offer the same entries. */
export function withSectionOptions(config: FilterConfig, sectionId: string, options: FilterOption[]): FilterConfig {
  return { ...config, sections: config.sections.map(section => section.id === sectionId ? { ...section, options } : section) };
}
