/**
 * useLifeOS - Enhanced LIFE OS hooks
 * Provides life situations data with role-aware catalog resolution
 * 
 * Per LIFE OS Contract:
 * - Supports role_scope (guest/resident/owner/investor)
 * - Locale-aware title resolution
 * - AI-readable structured responses
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { APP_ROUTES } from '@/lib/config/routes';
import { taskOfferingSource, type LifeTaskCategory } from '@/lib/lifeos/taskOfferings';

export interface LifeSituation {
  id: string;
  code: string;
  title_en: string;
  title_ru: string;
  description_en: string | null;
  description_ru: string | null;
  icon: string;
  color: string;
  priority: number;
  is_active: boolean;
}

export interface LifeOSCatalogItem {
  entity_type: string;
  entity_id: string;
  title: string;
  title_localized: string;
  price: number | null;
  currency: string;
  location: string | null;
  provider_id: string | null;
  trust_level: string;
  weight: number;
  role_scope: string[];
  rules: Record<string, unknown>;
}

export interface CatalogLifeMap {
  id: string;
  entity_type: string;
  entity_id: string;
  life_situation_id: string;
  weight: number;
  role_scope: string[];
  rules: Record<string, unknown>;
}

// User role type for LIFE OS — 7 audiences (Navigator v3 architecture)
export type LifeOSRole =
  | 'guest'
  | 'resident'
  | 'owner'
  | 'mc'
  | 'investor'
  | 'developer'
  | 'vendor';

/** Reduce LifeOSRole to the 4 role_scope values stored in catalog_life_map. */
export function lifeOSRoleToScope(role: LifeOSRole): 'guest' | 'resident' | 'owner' | 'investor' {
  if (role === 'guest') return 'guest';
  if (role === 'investor' || role === 'developer') return 'investor';
  if (role === 'owner' || role === 'mc' || role === 'vendor') return 'owner';
  return 'resident';
}

/**
 * Fetch all active life situations
 */
export function useLifeSituations() {
  return useQuery({
    queryKey: ['life-situations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('life_situations')
        .select('*')
        .eq('is_active', true)
        .order('priority', { ascending: true });

      if (error) throw error;
      return data as LifeSituation[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Map authenticated user's `app_role` rows to a single LifeOSRole.
 * Priority: developer > investor > mc > owner > vendor > resident > guest.
 */
export function useLifeOSRole(): LifeOSRole {
  const { user } = useAuth();
  const { data: roles } = useQuery({
    queryKey: ['user-roles-lifeos', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id);
      if (error) return [];
      return data?.map(r => r.role) || [];
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000,
  });

  if (!user) return 'guest';
  if (!roles?.length) return 'resident';

  const r = roles as string[];
  if (r.includes('real_estate_developer') || r.includes('developer')) return 'developer';
  if (r.includes('investor') || r.includes('broker')) return 'investor';
  if (r.includes('property_manager')) return 'mc';
  if (r.includes('owner') || r.includes('property_owner')) return 'owner';
  if (r.includes('vendor') || r.includes('partner') || r.includes('local_services_provider')) return 'vendor';
  return 'resident';
}

/**
 * Enhanced LIFE OS context resolver with role and locale support
 * Uses the new resolve_life_os_context RPC function
 */
export function useResolveLifeOSContext(
  lifeCode: string | null,
  options?: { 
    role?: LifeOSRole; 
    limit?: number;
  }
) {
  const { language } = useLanguage();
  const defaultRole = useLifeOSRole();
  const role = options?.role ?? defaultRole;
  const limit = options?.limit ?? 200;
  const locale = language === 'ru' ? 'ru' : 'en';
  const scope = lifeOSRoleToScope(role);

  return useQuery({
    queryKey: ['life-os-context', lifeCode, scope, locale, limit],
    queryFn: async () => {
      if (!lifeCode) return [];

      const { data, error } = await supabase
        .rpc('resolve_life_os_context', {
          p_life_code: lifeCode,
          p_user_role: scope,
          p_locale: locale,
          p_limit: limit,
        });

      if (error) throw error;
      return (data || []) as LifeOSCatalogItem[];
    },
    enabled: !!lifeCode,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Legacy resolver - delegates to new enhanced resolver
 * Maintains backward compatibility with existing code
 */
export function useResolveLifeSituation(lifeCode: string | null, limit = 20) {
  return useResolveLifeOSContext(lifeCode, { limit });
}

/**
 * Admin: Fetch all life situations (including inactive)
 */
export function useAdminLifeSituations() {
  return useQuery({
    queryKey: ['admin-life-situations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('life_situations')
        .select('*')
        .order('priority', { ascending: true });

      if (error) throw error;
      return data as LifeSituation[];
    },
  });
}

/**
 * Admin: Fetch catalog mappings for a life situation
 */
export function useAdminCatalogMappings(lifeSituationId: string | null) {
  return useQuery({
    queryKey: ['admin-catalog-mappings', lifeSituationId],
    queryFn: async () => {
      if (!lifeSituationId) return [];
      
      const { data, error } = await supabase
        .from('catalog_life_map')
        .select('*')
        .eq('life_situation_id', lifeSituationId)
        .order('weight', { ascending: false });

      if (error) throw error;
      return data as CatalogLifeMap[];
    },
    enabled: !!lifeSituationId,
  });
}

/**
 * AI Contract: Get life situation as AI-readable JSON
 * Per LIFE OS Contract §AI Operating Contract
 */
export function getLifeOSAIContext(
  situation: LifeSituation,
  items: LifeOSCatalogItem[]
): {
  life_situation: string;
  intent: string;
  time_horizon: string;
  risk_level: string;
  recommended_blocks: string[];
} {
  // Map situation code to AI contract fields
  const intentMap: Record<string, { intent: string; time_horizon: string; risk_level: string }> = {
    arrival: { intent: 'settle', time_horizon: '24h', risk_level: 'high' },
    living: { intent: 'establish', time_horizon: '30d', risk_level: 'medium' },
    family: { intent: 'care', time_horizon: '7d', risk_level: 'high' },
    health: { intent: 'urgent_help', time_horizon: '1h', risk_level: 'critical' },
    property: { intent: 'invest', time_horizon: '90d', risk_level: 'medium' },
    leisure: { intent: 'explore', time_horizon: '7d', risk_level: 'low' },
    business: { intent: 'work', time_horizon: '30d', risk_level: 'medium' },
    relocation: { intent: 'relocate', time_horizon: '90d', risk_level: 'medium' },
    planning: { intent: 'plan_trip', time_horizon: '30d', risk_level: 'low' },
    visa_travel: { intent: 'travel', time_horizon: '14d', risk_level: 'medium' },
    sports: { intent: 'train', time_horizon: '7d', risk_level: 'low' },
    nightlife: { intent: 'socialize', time_horizon: '1d', risk_level: 'low' },
    shopping: { intent: 'purchase', time_horizon: '1d', risk_level: 'low' },
    education: { intent: 'learn', time_horizon: '90d', risk_level: 'low' },
    pets: { intent: 'pet_care', time_horizon: '7d', risk_level: 'medium' },
  };

  const defaults = { intent: 'explore', time_horizon: '7d', risk_level: 'low' };
  const mapping = intentMap[situation.code] || defaults;

  // Extract unique entity types as recommended blocks
  const recommendedBlocks = [...new Set(items.map(item => item.entity_type))];

  return {
    life_situation: situation.code,
    intent: mapping.intent,
    time_horizon: mapping.time_horizon,
    risk_level: mapping.risk_level,
    recommended_blocks: recommendedBlocks,
  };
}

export interface LifeScenario {
  id: string;
  life_situation_id: string;
  code: string;
  title_en: string;
  title_ru: string;
  description_en: string | null;
  description_ru: string | null;
  icon: string | null;
  priority: number | null;
}

export interface LifeTask {
  id: string;
  life_scenario_id: string;
  code: string;
  title_en: string;
  title_ru: string;
  task_type: string | null;
  priority: number | null;
  category: LifeTaskCategory | null;
}

/** Level 2 of the Life OS taxonomy: scenarios of one situation (public read). */
export function useLifeScenarios(situationId: string | undefined) {
  return useQuery({
    queryKey: ['life-scenarios', situationId],
    enabled: Boolean(situationId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('life_scenarios')
        .select('id, life_situation_id, code, title_en, title_ru, description_en, description_ru, icon, priority')
        .eq('life_situation_id', situationId as string)
        .eq('is_active', true)
        .order('priority', { ascending: true });
      if (error) throw error;
      return (data ?? []) as LifeScenario[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

/** Level 3: tasks of one scenario (public read). */
export function useLifeTasks(scenarioId: string | undefined) {
  return useQuery({
    queryKey: ['life-tasks', scenarioId],
    enabled: Boolean(scenarioId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('life_tasks')
        .select('id, life_scenario_id, code, title_en, title_ru, task_type, priority, category:categories(slug, name_en, name_ru, app_path)')
        .eq('life_scenario_id', scenarioId as string)
        .eq('is_active', true)
        .order('priority', { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as LifeTask[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

/** URL slug of a scenario inside its situation: `leisure.celebration` → `celebration`. */
export function scenarioSlug(code: string): string {
  const i = code.lastIndexOf('.');
  return i >= 0 ? code.slice(i + 1) : code;
}

export interface LifeTaskOffering {
  id: string;
  title_en: string;
  title_ru: string;
  image: string | null;
  rating: number | null;
  review_count: number;
  is_verified: boolean;
  href: string;
}

/**
 * Level 4: public offerings for a step's category. Reads only rows the public policy admits
 * (active + approved). Returns null when the category has no public list (UNKNOWN, not empty).
 */
export function useLifeTaskOfferings(category: LifeTaskCategory | null | undefined, limit = 4) {
  const source = taskOfferingSource(category);
  return useQuery({
    queryKey: ['life-task-offerings', source, limit],
    enabled: Boolean(source),
    queryFn: async (): Promise<LifeTaskOffering[]> => {
      const { data, error } = await supabase
        .from('flower_shops')
        .select('id, name_en, name_ru, cover_image, rating, review_count, is_verified')
        .eq('is_active', true)
        .eq('approval_status', 'approved')
        .order('is_featured', { ascending: false })
        .order('rating', { ascending: false, nullsFirst: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []).map(r => ({
        id: r.id,
        title_en: r.name_en,
        title_ru: r.name_ru || r.name_en,
        image: r.cover_image,
        rating: r.rating,
        review_count: r.review_count ?? 0,
        is_verified: Boolean(r.is_verified),
        href: APP_ROUTES.FLOWER_SHOP(r.id),
      }));
    },
    staleTime: 5 * 60 * 1000,
  });
}
