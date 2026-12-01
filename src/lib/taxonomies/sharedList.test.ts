import { describe, expect, it } from 'vitest';
import { listLabel, matchesListValue, optionsInUse, resolveListKey, resolveListKeysInText } from './sharedList';
import { matchesDistrict, resolveDistrictKey } from './districts';
import { bedroomFilterOptions } from './bedroomFilter';

const cuisines = [
  { key: 'thai', labelEn: 'Thai', labelRu: 'Тайская' },
  { key: 'seafood', labelEn: 'Seafood', labelRu: 'Морепродукты' },
  { key: 'international', labelEn: 'International', labelRu: 'Интернациональная' },
  { key: 'mediterranean', labelEn: 'Mediterranean', labelRu: 'Средиземноморская' },
  { key: 'steak-grill', labelEn: 'Steak & grill', labelRu: 'Стейк и гриль', aliases: ['Steak', 'Steakhouse', 'Grill'] },
];
const eventCategories = [
  { key: 'sports_fitness', labelEn: 'Sports and fitness', labelRu: 'Спорт и фитнес', aliases: ['sports'] },
  { key: 'beach_club', labelEn: 'Beach clubs', labelRu: 'Пляжные клубы' },
  { key: 'sports', labelEn: 'Sports', labelRu: 'Спорт' },
];
const yachtTypes = [
  { key: 'catamaran', labelEn: 'Catamaran', labelRu: 'Катамаран' },
  { key: 'motor-yacht', labelEn: 'Motor Yacht', labelRu: 'Моторная яхта' },
  { key: 'motor_yacht', labelEn: 'Motor Yacht', labelRu: 'Моторная яхта' },
  { key: 'longtail', labelEn: 'Longtail Boat', labelRu: 'Лонгтейл' },
];
const districts = [
  { key: 'cape-panwa', labelEn: 'Cape Panwa', labelRu: 'Мыс Панва', aliases: ['Panwa'] },
  { key: 'ratsada', labelEn: 'Ratsada', labelRu: 'Ратсада', aliases: ['Rassada'] },
  { key: 'old-town', labelEn: 'Old Town', labelRu: 'Старый город', aliases: ['Phuket Old Town'] },
];

describe('cuisine names inside stored text', () => {
  it.each([
    ['Thai', ['thai']],
    ['thai', ['thai']],
    ['Thai Fine Dining', ['thai']],
    ['Thai Seafood', ['thai', 'seafood']],
    ['Seafood / International', ['seafood', 'international']],
    ['Mediterranean Fusion', ['mediterranean']],
    ['Steakhouse', ['steak-grill']],
    ['Grill', ['steak-grill']],
  ])('%s', (stored, expected) => {
    expect(resolveListKeysInText(stored, cuisines)).toEqual(expected);
  });
  it('leaves text that names no cuisine unknown', () => {
    expect(resolveListKeysInText('Contemporary', cuisines)).toEqual([]);
    expect(resolveListKeysInText('Fine Dining', cuisines)).toEqual([]);
    expect(resolveListKeysInText(null, cuisines)).toEqual([]);
  });
  it('matches whole words only', () => {
    expect(resolveListKeysInText('Thailand tours', cuisines)).toEqual([]);
  });
});

describe('event categories', () => {
  it('counts events stored as "sports" under sports and fitness', () => {
    expect(resolveListKey('sports', eventCategories)).toBe('sports_fitness');
    expect(matchesListValue('sports', 'sports_fitness', eventCategories)).toBe(true);
  });
  it('offers only categories that have events', () => {
    const stored = ['beach_club', 'sports', 'sports_fitness', 'dining'].map(value => resolveListKey(value, eventCategories));
    expect(optionsInUse(eventCategories, stored).map(option => option.key)).toEqual(['sports_fitness', 'beach_club']);
  });
  it('never matches a category outside the shared list', () => {
    expect(matchesListValue('dining', 'beach_club', eventCategories)).toBe(false);
    expect(matchesListValue('beach_club', 'unknown', eventCategories)).toBe(false);
  });
});

describe('yacht types', () => {
  it('collapses two spellings of one type into one choice with boats', () => {
    const stored = ['motor_yacht', 'catamaran', 'motor_yacht'].map(value => resolveListKey(value, yachtTypes));
    expect(optionsInUse(yachtTypes, stored).map(option => option.key)).toEqual(['catamaran', 'motor-yacht']);
  });
  it('labels a stored value from the shared list and keeps unknown text as is', () => {
    expect(listLabel('motor_yacht', yachtTypes, 'ru')).toBe('Моторная яхта');
    expect(listLabel('raft', yachtTypes, 'ru')).toBe('raft');
  });
});

describe('district alternative spellings', () => {
  it('resolves recorded aliases to the shared district', () => {
    expect(resolveDistrictKey('Panwa', districts)).toBe('cape-panwa');
    expect(resolveDistrictKey('Rassada', districts)).toBe('ratsada');
    expect(matchesDistrict('Phuket Old Town', 'old-town', districts)).toBe(true);
  });
  it('keeps other cities outside the list', () => {
    expect(resolveDistrictKey('Sukhumvit', districts)).toBeNull();
  });
});

describe('bedroom filter choices', () => {
  it('labels numeric entries as a minimum and keeps numeric ids', () => {
    const shared = [
      { key: 'studio', labelEn: 'Studio', labelRu: 'Студия' },
      { key: '2', labelEn: '2 Bedrooms', labelRu: '2 спальни' },
      { key: '5+', labelEn: '5+ Bedrooms', labelRu: '5+ спален' },
    ];
    expect(bedroomFilterOptions(shared)).toEqual([
      { id: 'studio', labelEn: 'Studio', labelRu: 'Студия' },
      { id: '2', labelEn: '2+', labelRu: '2+' },
      { id: '5', labelEn: '5+', labelRu: '5+' },
    ]);
  });
});
