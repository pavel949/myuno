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
});
