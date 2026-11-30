/**
 * Life OS step → public offerings.
 * A step's `category_id` (life_tasks → categories) says WHAT to show; this module says
 * which public, RLS-admitted list can render that category. A category without a public
 * list stays UNKNOWN (null): the UI then offers the category section and a team request
 * instead of inventing providers.
 */
export interface LifeTaskCategory {
  slug: string;
  name_en: string;
  name_ru: string;
  app_path: string | null;
}

export type TaskOfferingSource = 'flower_shops';

const SOURCES = new Map<string, TaskOfferingSource>([['flowers', 'flower_shops']]);

export function taskOfferingSource(category: Pick<LifeTaskCategory, 'slug'> | null | undefined): TaskOfferingSource | null {
  if (!category) return null;
  return SOURCES.get(category.slug) ?? null;
}

function hasUnsafePathCharacters(value: string): boolean {
  return [...value].some(character => character === '\\' || character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127);
}

/** Only same-site paths are followed; anything else is treated as "no section". */
export function taskCategoryPath(category: Pick<LifeTaskCategory, 'app_path'> | null | undefined): string | null {
  const path = category?.app_path?.trim();
  if (!path || !path.startsWith('/') || path.startsWith('//') || hasUnsafePathCharacters(path)) return null;
  try {
    const base = 'https://life-task.invalid';
    const url = new URL(path, base);
    const decodedPath = decodeURIComponent(url.pathname);
    if (url.origin !== base || url.pathname.startsWith('//') || decodedPath.startsWith('//') || hasUnsafePathCharacters(decodedPath)) return null;
    return url.pathname + url.search + url.hash;
  } catch { return null; }
}
