import { describe, expect, it } from 'vitest';
import { legacyLifeTarget } from './legacyLifeRedirect';

describe('retired /life/:code addresses', () => {
  const listed = ['arrival', 'relocation', 'family'];
  it('waits for the public list instead of guessing', () => {
    expect(legacyLifeTarget('arrival', undefined)).toBeNull();
  });
  it('opens the situation page for a listed situation', () => {
    expect(legacyLifeTarget('arrival', listed)).toBe('/discover/arrival');
  });
  it('opens the relocation page for relocation', () => {
    expect(legacyLifeTarget('relocation', listed)).toBe('/relocate');
  });
  it('opens the Life OS list for an unknown or hidden code', () => {
    expect(legacyLifeTarget('visa_travel', listed)).toBe('/discover/situations');
    expect(legacyLifeTarget(undefined, listed)).toBe('/discover/situations');
  });
});
