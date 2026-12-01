import { describe, expect, it } from 'vitest';
import { listPublicSituations } from './publicSituations';

const rows = [
  { id: 'r', code: 'tourist', priority: 90 },
  { id: 'e', code: 'digital_nomad', priority: 36 },
  { id: 'p', code: 'property', priority: 35 },
  { id: 'f', code: 'food', priority: 65 },
  { id: 'a', code: 'arrival', priority: 100 },
];

describe('listPublicSituations', () => {
  it('never lists an account role as a life situation, even with many services', () => {
    const listed = listPublicSituations(rows, { r: 270, a: 63 }, new Set(['a']));
    expect(listed.map(s => s.code)).not.toContain('tourist');
  });

  it('hides a situation with no scenarios and no services, but keeps one that has either', () => {
    const listed = listPublicSituations(rows, { f: 28, a: 63 }, new Set(['a', 'p']));
    expect(listed.map(s => s.code)).toEqual(['arrival', 'property', 'food']);
  });

  it('does not treat unknown content as empty', () => {
    const listed = listPublicSituations(rows, undefined, new Set(['a']));
    expect(listed.map(s => s.code)).toContain('digital_nomad');
    expect(listed.map(s => s.code)).not.toContain('tourist');
  });
});
