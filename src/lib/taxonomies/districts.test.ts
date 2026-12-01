import { describe, expect, it } from 'vitest';
import { districtLabel, matchesDistrict, resolveDistrictKey, sortByDistrictOrder, type DistrictOption } from './districts';

const districts: DistrictOption[] = [
  { key: 'patong', labelEn: 'Patong', labelRu: 'Патонг' },
  { key: 'bang-tao', labelEn: 'Bang Tao', labelRu: 'Банг Тао' },
  { key: 'cherngtalay', labelEn: 'Cherngtalay', labelRu: 'Чернгталай' },
];

describe('shared district matching', () => {
  it('resolves spelling variants to the shared key', () => {
    expect(resolveDistrictKey('bangtao', districts)).toBe('bang-tao');
    expect(resolveDistrictKey('Bang Tao', districts)).toBe('bang-tao');
    expect(resolveDistrictKey('Банг Тао', districts)).toBe('bang-tao');
    expect(resolveDistrictKey('Cherng Talay', districts)).toBe('cherngtalay');
  });
  it('keeps a value outside the list unknown', () => {
    expect(resolveDistrictKey('Sukhumvit', districts)).toBeNull();
    expect(resolveDistrictKey('', districts)).toBeNull();
    expect(resolveDistrictKey(null, districts)).toBeNull();
  });
  it('never widens results for an unknown value', () => {
    expect(matchesDistrict('Cherng Talay', 'cherngtalay', districts)).toBe(true);
    expect(matchesDistrict('Patong', 'bang-tao', districts)).toBe(false);
    expect(matchesDistrict('Sukhumvit', 'patong', districts)).toBe(false);
    expect(matchesDistrict(null, 'patong', districts)).toBe(false);
    expect(matchesDistrict('Patong', 'not-a-district', districts)).toBe(false);
  });
  it('labels and orders stored values by the shared list', () => {
    expect(districtLabel('Bang Tao', districts, 'ru')).toBe('Банг Тао');
    expect(districtLabel('Old Town', districts, 'ru')).toBe('Old Town');
    expect(sortByDistrictOrder(['Old Town', 'Cherng Talay', 'Patong'], districts)).toEqual(['Patong', 'Cherng Talay', 'Old Town']);
  });
});
