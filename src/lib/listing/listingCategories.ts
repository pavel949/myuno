/**
 * Catalogue categories a listing can be filed under, read from `category_groups` / `categories`.
 * Experiences are the children of the tourism category; services are every other available
 * category in the service groups. Nothing here is a private list of categories.
 */
import { EXPERIENCE_ROOT_SLUG, SERVICE_GROUP_SLUGS } from './listingOffers';

export interface CatalogueCategoryRow {
  id: string; slug: string; name_en: string; name_ru: string; name_th: string | null;
  parent_id: string | null; group_id: string | null; status: string; sort_order: number | null;
}
export interface CatalogueGroupRow { id: string; slug: string }

export interface ListingCategory { key: string; labelEn: string; labelRu: string; labelTh?: string }
export interface ListingCategoryGroup extends ListingCategory { categories: ListingCategory[] }
export interface ListingCategoryTree { experiences: ListingCategory[]; serviceGroups: ListingCategoryGroup[] }

const node = (row: CatalogueCategoryRow): ListingCategory => ({ key: row.slug, labelEn: row.name_en, labelRu: row.name_ru || row.name_en, labelTh: row.name_th ?? undefined });
const order = (a: CatalogueCategoryRow, b: CatalogueCategoryRow) => (a.sort_order ?? 0) - (b.sort_order ?? 0);
const open = (row: CatalogueCategoryRow) => row.status === 'available';

export function buildListingCategoryTree(rows: readonly CatalogueCategoryRow[], groups: readonly CatalogueGroupRow[]): ListingCategoryTree {
  const serviceGroupIds = new Set(groups.filter(group => SERVICE_GROUP_SLUGS.includes(group.slug)).map(group => group.id));
  const childrenOf = (parentId: string) => rows.filter(row => row.parent_id === parentId && open(row)).sort(order);
  const root = rows.find(row => row.slug === EXPERIENCE_ROOT_SLUG);
  const experiences = root ? childrenOf(root.id).map(node) : [];
  const serviceGroups = rows
    .filter(row => row.parent_id === null && row.slug !== EXPERIENCE_ROOT_SLUG && row.group_id !== null && serviceGroupIds.has(row.group_id))
    .sort(order)
    .map(top => {
      const children = childrenOf(top.id);
      // A top-level category without children is itself the category to file under.
      const isLeaf = !rows.some(row => row.parent_id === top.id);
      const categories = children.length > 0 ? children.map(node) : isLeaf && open(top) ? [node(top)] : [];
      return { ...node(top), categories };
    })
    .filter(group => group.categories.length > 0);
  return { experiences, serviceGroups };
}
