import { expect, it } from 'vitest';
import { marketplaceCategoryIcon } from '../marketplaceCategoryIcon';

it.each([
  ['fruits-vegetables', '🥬'], ['dairy-eggs', '🥛'], ['meat', '🥩'], ['seafood', '🦐'],
  ['bakery', '🥖'], ['beverages', '🥤'], ['snacks', '🍿'], ['organic', '🌿'],
  ['frozen', '❄️'], ['pantry', '🏺'], ['baby', '👶'], ['household', '🏠'],
  ['personal-care', '🧴'], ['pet-supplies', '🐕'], ['electronics', '📱'], ['fashion', '👔'],
])('retains the existing %s fallback', (slug, icon) => expect(marketplaceCategoryIcon(slug)).toBe(icon));

it.each(['', 'unknown', '__proto__', 'constructor', 'toString'])('returns a renderable fallback for %s', slug => {
  expect(marketplaceCategoryIcon(slug)).toBe('📦');
});
