import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { buildListingCategoryTree, type ListingCategoryTree } from '@/lib/listing/listingCategories';

const EMPTY: ListingCategoryTree = { experiences: [], serviceGroups: [] };

/** Experience and service categories for "Post a listing", from the catalogue tables. */
export function useListingCategories() {
  const query = useQuery({
    queryKey: ['listing-categories'],
    staleTime: 10 * 60 * 1000,
    queryFn: async (): Promise<ListingCategoryTree> => {
      const [categories, groups] = await Promise.all([
        supabase.from('categories').select('id, slug, name_en, name_ru, name_th, parent_id, group_id, status, sort_order').eq('is_active', true),
        supabase.from('category_groups').select('id, slug').eq('is_active', true),
      ]);
      if (categories.error) throw categories.error;
      if (groups.error) throw groups.error;
      return buildListingCategoryTree(categories.data ?? [], groups.data ?? []);
    },
  });
  return { tree: query.data ?? EMPTY, isLoading: query.isLoading, isError: query.isError, refetch: query.refetch };
}
