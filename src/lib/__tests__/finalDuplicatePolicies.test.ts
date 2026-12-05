import { expect, it } from 'vitest';
import { toggleContactTag } from '@/lib/contacts/toggleContactTag';
import { isClusterVisibleToUser } from '@/lib/catalog';
import { isClusterEntryVisibleToAudience } from '@/lib/nav/clusterCatalog';
it.each([
  { tags: [], tag: 'VIP', expected: ['VIP'], vip: true },
  { tags: ['VIP', 'other'], tag: 'VIP', expected: ['other'], vip: false },
  { tags: ['vip'], tag: 'other', expected: ['vip', 'other'], vip: true },
  { tags: ['other'], tag: 'other', expected: [], vip: false },
  { tags: ['vip', 'VIP'], tag: 'VIP', expected: ['vip'], vip: true },
])('retains exact tag matching and case-insensitive VIP derivation ($tags, $tag)', ({ tags, tag, expected, vip }) => {
  const before = [...tags]; expect(toggleContactTag(tags, tag)).toEqual({ tags: expected, is_vip: vip }); expect(tags).toEqual(before);
});
it.each([
  { audience: 'public' as const, context: {}, visible: true },
  { audience: undefined, context: {}, visible: true },
  { audience: 'workspace' as const, context: {}, visible: false },
  { audience: 'workspace' as const, context: { role: null, personas: [] }, visible: false },
  { audience: 'workspace' as const, context: { role: 'admin' }, visible: true },
  { audience: 'workspace' as const, context: { personas: ['owner'] }, visible: true },
  { audience: 'workspace' as const, context: { role: 'unrelated', personas: ['unrelated'] }, visible: false },
])('keeps canonical and adapter audience admission equal ($audience, $context)', ({ audience, context, visible }) => {
  const cluster = { audience, roles: ['admin'], personas: ['owner'] };
  expect(isClusterVisibleToUser(cluster, context)).toBe(visible);
  expect(isClusterEntryVisibleToAudience(cluster, context)).toBe(visible);
});
