import { useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { isClosedExperience } from '@/lib/taxonomies/experienceDiscovery';
import { CACHE_PROFILES } from '@/lib/queryConfig';
import type { Json } from '@/integrations/supabase/types';

// ====== TYPES ======
import type { ExperienceType, BookingModel } from '@/types/verticals';
export type { ExperienceType, BookingModel } from '@/types/verticals';

export interface ItineraryItem {
  time?: string;
  title_en: string;
  title_ru?: string;
  description_en?: string;
  description_ru?: string;
}

export interface IncludeItem {
  text_en: string;
  text_ru?: string;
  icon?: string;
}

export interface Experience {
  /** Editorial discovery, with terms confirmed directly by the named operator. */
  discovery_only?: boolean;
  id: string;
  experience_type: ExperienceType;
  title_en: string;
  title_ru: string;
  description_en: string | null;
  description_ru: string | null;
  category: string | null;
  cover_image: string | null;
  images: string[];
  price: number | null;
  price_per: string | null;
  currency: string;
  duration_minutes: number | null;
  max_participants: number | null;
  min_participants: number | null;
  difficulty: string | null;
  equipment_included: boolean;
  is_certified: boolean;
  certification_details: string | null;
  safety_briefing_required: boolean;
  age_restriction: number | null;
  includes: IncludeItem[];
  excludes: IncludeItem[];
  requirements: IncludeItem[];
  highlights: IncludeItem[];
  itinerary: ItineraryItem[];
  location_name: string | null;
  meeting_point: string | null;
  /** Stored district text; matched against the shared district list. */
  district?: string | null;
  meeting_point_lat: number | null;
  meeting_point_lng: number | null;
  available_days: string[];
  start_times: string[];
  tags: string[];
  rating: number;
  review_count: number;
  is_active: boolean;
  is_featured: boolean;
  provider_id: string | null;
  external_link: string | null;
  booking_url: string | null;
  source_page_url: string | null;
  short_description: string | null;
  long_description: string | null;
  pickup_included: boolean;
  inclusions: string[];
  exclusions: string[];
  slug: string | null;
  status: string | null;
  booking_model: BookingModel;
  catalog_kind?: string | null;
  location_type?: string | null;
  operating_status?: string | null;
}

// ====== CATEGORIES ======
// Synced with actual database values
export const EXPERIENCE_CATEGORIES = [
  { id: 'all', labelEn: 'All', labelRu: 'Все', icon: '🌟' },
  // Tours
  { id: 'islands', labelEn: 'Islands', labelRu: 'Острова', icon: '🏝️' },
  { id: 'culture', labelEn: 'Culture', labelRu: 'Культура', icon: '🛕' },
  { id: 'nature', labelEn: 'Nature', labelRu: 'Природа', icon: '🌿' },
  { id: 'adventure', labelEn: 'Adventure', labelRu: 'Приключения', icon: '🧗' },
  { id: 'water-sports', labelEn: 'Water Sports', labelRu: 'Водный спорт', icon: '🏄' },
  { id: 'wildlife', labelEn: 'Wildlife', labelRu: 'Животные', icon: '🐘' },
  { id: 'sea_canoe', labelEn: 'Sea Canoe', labelRu: 'Каноэ', icon: '🛶' },
  { id: 'city-tour', labelEn: 'City Tour', labelRu: 'Городской тур', icon: '🏛️' },
  { id: 'food-tour', labelEn: 'Food Tour', labelRu: 'Гастротур', icon: '🍜' },
  { id: 'cooking_class', labelEn: 'Cooking Class', labelRu: 'Кулинарный класс', icon: '👨‍🍳' },
  { id: 'zipline', labelEn: 'Zipline', labelRu: 'Зиплайн', icon: '🏗️' },
  // Activities
  { id: 'diving', labelEn: 'Diving', labelRu: 'Дайвинг', icon: '🤿' },
  { id: 'snorkeling', labelEn: 'Snorkeling', labelRu: 'Снорклинг', icon: '🥽' },
  { id: 'fishing', labelEn: 'Fishing', labelRu: 'Рыбалка', icon: '🎣' },
  { id: 'kayaking', labelEn: 'Kayaking', labelRu: 'Каякинг', icon: '🛶' },
  { id: 'parasailing', labelEn: 'Parasailing', labelRu: 'Парасейлинг', icon: '🪂' },
  { id: 'jet-ski', labelEn: 'Jet Ski', labelRu: 'Гидроцикл', icon: '🚤' },
  { id: 'surfing', labelEn: 'Surfing', labelRu: 'Серфинг', icon: '🏄‍♂️' },
  { id: 'wakeboarding', labelEn: 'Wakeboarding', labelRu: 'Вейкбординг', icon: '🏂' },
  { id: 'extreme', labelEn: 'Extreme', labelRu: 'Экстрим', icon: '🤸' },
  { id: 'shooting', labelEn: 'Shooting Range', labelRu: 'Тир', icon: '🎯' },
  { id: 'escape-room', labelEn: 'Escape Room', labelRu: 'Квест-комната', icon: '🔐' },
  { id: 'golf', labelEn: 'Golf', labelRu: 'Гольф', icon: '⛳' },
  { id: 'paintball', labelEn: 'Paintball', labelRu: 'Пейнтбол', icon: '🎨' },
  { id: 'martial-arts', labelEn: 'Martial Arts', labelRu: 'Единоборства', icon: '🥊' },
] as const;

// ====== OPTIONS ======
export interface UseExperiencesOptions {
  type?: ExperienceType | 'all';
  category?: string;
  featured?: boolean;
  limit?: number;
  /** Homepage discovery must exclude explicitly unpublished catalogue entries. */
  publishedOnly?: boolean;
  search?: string;
}

// ====== TRANSFORM HELPER ======
const parseJsonArray = (data: Json | null): unknown[] => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return [];
};

const transformExperience = (raw: Record<string, unknown>): Experience => {
  // Support both legacy (direct columns) and unified listings (attributes JSONB)
  const attrs = (raw.attributes as Record<string, unknown>) || {};
  const get = (key: string) => raw[key] !== undefined ? raw[key] : attrs[key];

  return {
    discovery_only: get('discovery_only') === true,
    id: raw.id as string,
    experience_type: (get('experience_type') as ExperienceType) || 'tour',
    title_en: (raw.title_en || raw.name_en) as string,
    title_ru: (raw.title_ru || raw.name_ru) as string,
    description_en: raw.description_en as string | null,
    description_ru: raw.description_ru as string | null,
    category: (raw.category || get('category')) as string | null,
    cover_image: raw.cover_image as string | null,
    images: (raw.images as string[]) || [],
    price: raw.price as number | null,
    price_per: (raw.price_per || raw.price_period || get('price_per')) as string | null,
    currency: (raw.currency as string) || 'THB',
    duration_minutes: get('duration_minutes') as number | null,
    max_participants: get('max_participants') as number | null,
    min_participants: get('min_participants') as number | null,
    difficulty: get('difficulty') as string | null,
    equipment_included: (get('equipment_included') as boolean) ?? false,
    is_certified: (get('is_certified') as boolean) ?? false,
    certification_details: get('certification_details') as string | null,
    safety_briefing_required: (get('safety_briefing_required') as boolean) ?? false,
    age_restriction: get('age_restriction') as number | null,
    includes: parseJsonArray(get('includes') as Json) as IncludeItem[],
    excludes: parseJsonArray(get('excludes') as Json) as IncludeItem[],
    requirements: parseJsonArray(get('requirements') as Json) as IncludeItem[],
    highlights: parseJsonArray(get('highlights') as Json) as IncludeItem[],
    itinerary: parseJsonArray(get('itinerary') as Json) as ItineraryItem[],
    location_name: get('location_name') as string | null,
    meeting_point: (raw.address || get('meeting_point')) as string | null,
    district: (raw.district ?? null) as string | null,
    meeting_point_lat: (raw.lat || get('meeting_point_lat')) as number | null,
    meeting_point_lng: (raw.lng || get('meeting_point_lng')) as number | null,
    available_days: (get('available_days') as string[]) || [],
    start_times: (get('start_times') as string[]) || [],
    tags: (raw.tags as string[]) || [],
    rating: (raw.rating as number) || 0,
    review_count: (raw.review_count as number) || 0,
    is_active: (raw.is_active as boolean) ?? true,
    is_featured: (raw.is_featured as boolean) ?? false,
    provider_id: raw.provider_id as string | null,
    external_link: get('external_link') as string | null,
    booking_url: get('booking_url') as string | null,
    source_page_url: get('source_page_url') as string | null,
    short_description: get('short_description') as string | null,
    long_description: raw.long_description as string | null,
    pickup_included: (get('pickup_included') as boolean) ?? false,
    inclusions: parseJsonArray(get('inclusions') as Json) as string[],
    exclusions: parseJsonArray(get('exclusions') as Json) as string[],
    slug: raw.slug as string | null,
    status: get('status') as string | null,
    catalog_kind: get('catalog_kind') as string | null,
    location_type: get('location_type') as string | null,
    operating_status: get('operating_status') as string | null,
    booking_model: (get('booking_model') as BookingModel) || 'group',
  };
};

// ====== FETCH FUNCTIONS ======
const fetchExperiences = async (options: UseExperiencesOptions): Promise<Experience[]> => {
  let query = supabase
    .from('listings')
    .select('*')
    .eq('vertical', 'experience')
    .eq('is_active', true);

  if (options.publishedOnly) query = query.eq('approval_status', 'approved').eq('attributes->>status', 'published');

  // Filter by type via attributes
  if (options.type && options.type !== 'all') {
    query = query.eq('attributes->>experience_type', options.type);
  }

  // Filter by category
  if (options.category && options.category !== 'all') {
    query = query.eq('category', options.category);
  }

  // Filter by featured
  if (options.featured) {
    query = query.eq('is_featured', true);
  }

  // Search (listings uses name_en/name_ru)
  if (options.search) {
    query = query.or(`name_en.ilike.%${options.search}%,name_ru.ilike.%${options.search}%`);
  }

  query = query.order('rating', { ascending: false });

  if (options.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;
  if (error) throw error;
  const rows = (data || []).map((item) => transformExperience(item as Record<string, unknown>));
  return options.publishedOnly ? rows.filter(item => !isClosedExperience(item.operating_status)) : rows;
};

const fetchExperienceById = async (id: string): Promise<Experience | null> => {
  const { data, error } = await supabase
    .from('listings')
    .select('*')
    .eq('id', id)
    .eq('vertical', 'experience')
    .eq('is_active', true)
    .eq('approval_status', 'approved')
    .eq('attributes->>status', 'published')
    .maybeSingle();

  if (error) throw error;
  const experience = data ? transformExperience(data as Record<string, unknown>) : null;
  return experience && !isClosedExperience(experience.operating_status) ? experience : null;
};

// ====== HOOKS ======
export const useExperiences = (options: UseExperiencesOptions = {}) => {
  const queryKey = useMemo(
    () => ['experiences', options.type || 'all', options.category || 'all', options.featured, options.limit, options.search, options.publishedOnly],
    [options.type, options.category, options.featured, options.limit, options.search, options.publishedOnly]
  );

  const { data, isLoading, refetch, error } = useQuery({
    queryKey,
    queryFn: () => fetchExperiences(options),
    ...CACHE_PROFILES.SEMI_STATIC,
  });

  return { 
    experiences: data || [], 
    isLoading, 
    refetch, 
    error 
  };
};

export const useExperience = (experienceId: string | undefined) => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['experience', experienceId],
    queryFn: () => fetchExperienceById(experienceId!),
    enabled: !!experienceId,
    ...CACHE_PROFILES.SEMI_STATIC,
  });

  return { experience: data, isLoading, error, refetch };
};

// ====== HELPER FUNCTIONS ======
export const formatDuration = (minutes: number | null, language: string = 'en'): string => {
  const isRu = language === 'ru';
  if (!minutes) return isRu ? 'Не указано' : 'N/A';
  
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) {
    return isRu ? `${mins} мин` : `${mins}min`;
  }
  
  if (mins === 0) {
    return isRu ? `${hours}ч` : `${hours}h`;
  }
  
  return isRu ? `${hours}ч ${mins}мин` : `${hours}h ${mins}min`;
};

export const getDifficultyColor = (difficulty: string | null): string => {
  switch (difficulty?.toLowerCase()) {
    case 'easy':
      return 'bg-success/10 text-success dark:bg-success/30 dark:text-success';
    case 'moderate':
    case 'medium':
      return 'bg-accent/10 text-accent dark:bg-accent/30 dark:text-accent';
    case 'challenging':
    case 'hard':
      return 'bg-accent/10 text-accent dark:bg-accent/30 dark:text-accent';
    case 'expert':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    default:
      return 'bg-muted text-muted-foreground';
  }
};

export const getExperienceTypeLabel = (type: ExperienceType, language: string = 'en'): string => {
  const isRu = language === 'ru';
  if (type === 'tour') {
    return isRu ? 'Тур' : 'Tour';
  }
  return isRu ? 'Активность' : 'Activity';
};
