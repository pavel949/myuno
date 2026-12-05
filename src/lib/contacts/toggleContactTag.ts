/** Shared create/edit form policy; does not persist a contact or grant access. */
export function toggleContactTag(tags: readonly string[], tag: string): { tags: string[]; is_vip: boolean } {
  const nextTags = tags.includes(tag) ? tags.filter(value => value !== tag) : [...tags, tag];
  return { tags: nextTags, is_vip: nextTags.some(value => value.toUpperCase() === 'VIP') };
}
