/** Shared presentation fallback; stored category images remain authoritative. */
const icons: Readonly<Record<string, string>> = {
  'fruits-vegetables': '🥬',
  'dairy-eggs': '🥛',
  'meat': '🥩',
  'seafood': '🦐',
  'bakery': '🥖',
  'beverages': '🥤',
  'snacks': '🍿',
  'organic': '🌿',
  'frozen': '❄️',
  'pantry': '🏺',
  'baby': '👶',
  'household': '🏠',
  'personal-care': '🧴',
  'pet-supplies': '🐕',
  'electronics': '📱',
  'fashion': '👔',
};

export function marketplaceCategoryIcon(slug: string): string {
  return Object.prototype.hasOwnProperty.call(icons, slug) ? icons[slug] : '📦';
}
