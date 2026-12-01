/**
 * District matching over the shared district list (`lookup_values`, type `district`).
 * Records store districts as free text, so filters compare through one tolerant token
 * and treat a value outside the shared list as unknown — never as "all".
 */
export interface DistrictOption {
  key: string;
  labelEn: string;
  labelRu: string;
  labelTh?: string;
  /** Alternative spellings recorded on the shared entry (`metadata.aliases`), e.g. "Panwa" for Cape Panwa. */
  aliases?: readonly string[];
}

/** Case-, space- and punctuation-insensitive token: "Bang Tao", "bang-tao", "bangtao" → "bangtao". */
export const districtToken = (value: string | null | undefined): string =>
  (value ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Shared key for a stored value, URL value or label; null when the value is not in the shared list. */
export function resolveDistrictKey(value: string | null | undefined, districts: readonly DistrictOption[]): string | null {
  const token = districtToken(value);
  if (!token) return null;
  const hit = districts.find(d => [d.key, d.labelEn, d.labelRu, ...(d.aliases ?? [])].some(candidate => districtToken(candidate) === token));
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
  if (language === 'ru') return hit.labelRu || hit.labelEn;
  if (language === 'th') return hit.labelTh || hit.labelEn;
  return hit.labelEn;
}

/** Stored values ordered like the shared list; values outside the list keep their place at the end, A–Z. */
export function sortByDistrictOrder(values: readonly string[], districts: readonly DistrictOption[]): string[] {
  const rank = (value: string) => {
    const index = districts.findIndex(d => d.key === resolveDistrictKey(value, districts));
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  return [...values].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

// The shared list as last loaded by `useDistricts`, for synchronous label helpers outside React.
let loadedDistricts: readonly DistrictOption[] = [];

/** Called by `useDistricts` once the shared list has loaded. An empty list never replaces a loaded one. */
export function registerSharedDistricts(districts: readonly DistrictOption[]): void {
  if (districts.length > 0) loadedDistricts = districts;
}

/** Name from the loaded shared list; null while the list has not loaded or the value is not in it. */
export function sharedDistrictName(value: string | null | undefined, language: string): string | null {
  const key = resolveDistrictKey(value, loadedDistricts);
  const hit = loadedDistricts.find(d => d.key === key);
  if (!hit) return null;
  if (language === 'ru') return hit.labelRu || hit.labelEn;
  if (language === 'th') return hit.labelTh || hit.labelEn;
  return hit.labelEn;
}
