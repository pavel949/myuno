/**
 * Matching stored record text against a shared list (`lookup_values`).
 * Records store values as free text, so filters compare through one tolerant token and
 * treat a value outside the shared list as unknown — never as "all".
 */
export interface SharedListOption {
  key: string;
  labelEn: string;
  labelRu: string;
  labelTh?: string;
  /** Alternative spellings recorded on the shared entry (`metadata.aliases`). */
  aliases?: readonly string[];
  metadata?: Record<string, unknown>;
}

/** Case-, space- and punctuation-insensitive token: "Bang Tao", "bang-tao", "motor_yacht" → one token. */
export const listToken = (value: string | number | null | undefined): string =>
  String(value ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

const words = (value: string | null | undefined): string[] =>
  (value ?? '').normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

const candidates = (option: SharedListOption): string[] =>
  [option.key, option.labelEn, option.labelRu, ...(option.aliases ?? [])].filter(Boolean);

/** Shared key for a stored value, URL value or label; null when the value is not in the shared list. */
export function resolveListKey(value: string | number | null | undefined, options: readonly SharedListOption[]): string | null {
  const token = listToken(value);
  if (!token) return null;
  return options.find(option => candidates(option).some(candidate => listToken(candidate) === token))?.key ?? null;
}

/** True only when the stored value resolves to the selected entry. Unknown values never match. */
export function matchesListValue(stored: string | number | null | undefined, selectedKey: string, options: readonly SharedListOption[]): boolean {
  const key = resolveListKey(stored, options);
  return key !== null && key === resolveListKey(selectedKey, options);
}

/**
 * Every shared entry named as whole words inside free text:
 * "Thai Fine Dining" → thai; "Seafood / International" → seafood, international.
 */
export function resolveListKeysInText(text: string | null | undefined, options: readonly SharedListOption[]): string[] {
  const haystack = words(text);
  if (haystack.length === 0) return [];
  const contains = (needle: string[]) => needle.length > 0 && haystack.some((_, start) => needle.every((word, offset) => haystack[start + offset] === word));
  return options.filter(option => candidates(option).some(candidate => contains(words(candidate)))).map(option => option.key);
}

/** Entries that at least one record resolves to, in shared order. Duplicate spellings of one entry collapse into the first. */
export function optionsInUse<T extends SharedListOption>(options: readonly T[], storedKeys: Iterable<string | null>): T[] {
  const present = new Set([...storedKeys].filter(Boolean) as string[]);
  return options.filter(option => present.has(option.key));
}

/** Localized name from the shared list; the stored text itself when the value is not in the list. */
export function listLabel(value: string, options: readonly SharedListOption[], language: string): string {
  const key = resolveListKey(value, options);
  const hit = options.find(option => option.key === key);
  if (!hit) return value;
  if (language === 'ru') return hit.labelRu || hit.labelEn;
  if (language === 'th') return hit.labelTh || hit.labelEn;
  return hit.labelEn;
}
