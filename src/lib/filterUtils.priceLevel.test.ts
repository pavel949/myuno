import { describe, expect, it } from 'vitest';
import { matchesPriceLevel } from './filterUtils';

describe('price band filter', () => {
  it('passes everything when no band is selected', () => {
    expect(matchesPriceLevel(900, null)).toBe(true);
  });
  it('keeps only prices inside a known band', () => {
    expect(matchesPriceLevel(900, 'mid')).toBe(true);
    expect(matchesPriceLevel(900, 'luxury')).toBe(false);
  });
  it('does not widen results for an unknown band', () => {
    expect(matchesPriceLevel(900, 'not-a-band')).toBe(false);
  });
});
