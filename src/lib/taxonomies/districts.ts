/**
 * District matching over the shared district list (`lookup_values`, type `district`).
 * Records store districts as free text, so filters compare through one tolerant token
 * and treat a value outside the shared list as unknown — never as "all".
 */
export interface DistrictOption {
  key: string;
  labelEn: string;
  labelRu: string;
}

/** Case-, space- and punctuation-insensitive token: "Bang Tao", "bang-tao", "bangtao" → "bangtao". */
export const districtToken = (value: string | null | undefined): string =>
  (value ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Shared key for a stored value, URL value or label; null when the value is not in the shared list. */
export function resolveDistrictKey(value: string | null | undefined, districts: readonly DistrictOption[]): string | null {
  const token = districtToken(value);
  if (!token) return null;
  const hit = districts.find(d => [d.key, d.labelEn, d.labelRu].some(candidate => districtToken(candidate) === token));
  return hit?.key ?? null;
}

/** True only when the stored value resolves to the selected district. Unknown values never match. */
export function matchesDistrict(stored: string | null | undefined, selectedKey: string, districts: readonly DistrictOption[]): boolean {
  const key = resolveDistrictKey(stored, districts);
  return key !== null && key === resolveDistrictKey(selectedKey, districts);
}

/** Localized name from the shared list; the stored text itself when the value is not in the list. */
export function districtLabel(value: string, districts: readonly DistrictOption[], language: string): string {
  const key = resolveDistrictKey(value, districts);
  const hit = districts.find(d => d.key === key);
  if (!hit) return value;
  return language === 'ru' ? hit.labelRu || hit.labelEn : hit.labelEn;
}

/** Stored values ordered like the shared list; values outside the list keep their place at the end, A–Z. */
export function sortByDistrictOrder(values: readonly string[], districts: readonly DistrictOption[]): string[] {
  const rank = (value: string) => {
    const index = districts.findIndex(d => d.key === resolveDistrictKey(value, districts));
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  return [...values].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}
