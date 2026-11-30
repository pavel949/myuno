import { describe, expect, it } from 'vitest';
import { taskCategoryPath, taskOfferingSource } from './taskOfferings';

describe('Life OS step offerings', () => {
  it('shows flower shops under a step linked to the flowers category', () => {
    expect(taskOfferingSource({ slug: 'flowers' })).toBe('flower_shops');
  });
  it('keeps a category without a public list unknown instead of inventing providers', () => {
    expect(taskOfferingSource({ slug: 'babysitter' })).toBeNull();
    expect(taskOfferingSource(null)).toBeNull();
  });
  it('follows only same-site category paths', () => {
    expect(taskCategoryPath({ app_path: '/babysitter' })).toBe('/babysitter');
    expect(taskCategoryPath({ app_path: 'https://example.com' })).toBeNull();
    expect(taskCategoryPath({ app_path: '//example.com' })).toBeNull();
    expect(taskCategoryPath({ app_path: null })).toBeNull();
  });
  it.each(['__proto__', 'constructor', 'toString', 'hasOwnProperty'])('does not treat inherited object key %s as a public offering source', slug => {
    expect(taskOfferingSource({ slug })).toBeNull();
  });
  it.each(['/\\outside.invalid', '/\\\\outside.invalid', '/\t/outside.invalid', '/\n/outside.invalid', '/%5coutside.invalid', '/%2f%2foutside.invalid', '/.%2e//outside.invalid', '/%zz'])('rejects browser-normalized or malformed path %j', app_path => {
    expect(taskCategoryPath({ app_path })).toBeNull();
  });
  it('preserves a valid local search and section while normalizing path segments', () => {
    expect(taskCategoryPath({ app_path: ' /services/../flowers?district=bang-tao#shops ' })).toBe('/flowers?district=bang-tao#shops');
  });

});
