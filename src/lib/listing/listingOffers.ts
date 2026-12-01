/**
 * The four things a person can offer on "Post a listing", mirroring the public marketplaces:
 * rent and sale (property), experiences and services. One definition drives the form steps,
 * the saved application and the staff view, so the flows cannot drift apart.
 */
import type { LangValues } from '@/lib/i18n/pickLang';

export type ListingOffer = 'rent' | 'sale' | 'experience' | 'service';
/** Stored `listing_applications.listing_type`; `product` remains for applications saved before the four offers. */
export type ListingType = 'property' | 'service' | 'product';
export type RentalTerm = 'daily' | 'monthly' | 'yearly';
export type PriceUnit = 'night' | 'month' | 'year' | 'total' | 'person' | 'group' | 'fixed' | 'from' | 'request';

export const LISTING_OFFERS: readonly ListingOffer[] = ['rent', 'sale', 'experience', 'service'];
export const RENTAL_TERMS: readonly RentalTerm[] = ['daily', 'monthly', 'yearly'];

export const OFFER_LISTING_TYPE: Record<ListingOffer, ListingType> = {
  rent: 'property', sale: 'property', experience: 'service', service: 'service',
};

/** Catalogue parent whose children are the experience marketplaces (`categories.slug`). */
export const EXPERIENCE_ROOT_SLUG = 'cat-tourism';
/** Catalogue groups that hold services (`category_groups.slug`). */
export const SERVICE_GROUP_SLUGS: readonly string[] = ['arrive', 'live', 'legal'];
/** Shared list (`lookup_values.lookup_type`) that refines an experience category; names of lists, not private values. */
export const EXPERIENCE_SUBTYPE_LIST: Record<string, string> = {
  tours: 'tour_type', experience: 'experience_category', yacht: 'yacht_type', water: 'water_activity_category', event: 'event_category',
};
/** Experience categories that leave from a pier or marina. */
export const DEPARTURE_CATEGORIES: readonly string[] = ['yacht', 'water', 'tours'];

export interface ListingApplicationDraft {
  listing_type: ListingType;
  offer?: ListingOffer;
  source_lang?: 'en' | 'ru' | 'th';
  title_en?: string; title_ru?: string; title_th?: string;
  description_en?: string; description_ru?: string; description_th?: string;
  cover_image?: string;
  images?: string[];
  city?: string;
  district?: string;
  address?: string;
  price?: number;
  currency?: string;
  price_unit?: PriceUnit;

  /** Service group (top-level catalogue category); services only. */
  group_key?: string;
  /** Rent/sale: shared property type. Experience/service: catalogue category slug. */
  category_key?: string;
  /** Rent: rental term. Sale: ownership form. Experience: tour, boat or event type. */
  subcategory_key?: string;

  bedrooms?: number;
  bathrooms?: number;
  max_guests?: number;
  area_sqm?: number;
  duration_minutes?: number;
  group_size?: number;
  departure_point?: string;
  districts_served?: string[];

  // Fields of applications saved before the four offers.
  property_type?: string;
  service_category?: string;
  product_category?: string;
  stock_quantity?: number;
  amenities?: string[];

  applicant_name?: string;
  applicant_email?: string;
  applicant_phone?: string;
}

export const EMPTY_DRAFT: ListingApplicationDraft = { listing_type: 'property', currency: 'THB' };

export function parseOffer(value: unknown): ListingOffer | null {
  return typeof value === 'string' && (LISTING_OFFERS as readonly string[]).includes(value) ? (value as ListingOffer) : null;
}

/** Choosing another offer starts its category, details and price unit afresh; shared answers (texts, photos, contact) stay. */
export function withOffer(draft: ListingApplicationDraft, offer: ListingOffer): ListingApplicationDraft {
  if (draft.offer === offer) return draft;
  return {
    ...draft, offer, listing_type: OFFER_LISTING_TYPE[offer],
    group_key: undefined, category_key: undefined, subcategory_key: undefined, price_unit: undefined,
    departure_point: undefined, districts_served: undefined,
  };
}

/** Price units a person may choose; rent follows the rental term. */
export function priceUnitsFor(offer: ListingOffer | undefined, subcategoryKey?: string): PriceUnit[] {
  if (offer === 'rent') {
    if (subcategoryKey === 'daily') return ['night'];
    if (subcategoryKey === 'monthly') return ['month'];
    if (subcategoryKey === 'yearly') return ['year'];
    return ['night', 'month', 'year'];
  }
  if (offer === 'sale') return ['total'];
  if (offer === 'experience') return ['person', 'group'];
  if (offer === 'service') return ['fixed', 'from', 'request'];
  return [];
}

/** The unit in effect: the chosen one when the offer still allows it, otherwise the first allowed. */
export function effectivePriceUnit(draft: ListingApplicationDraft): PriceUnit | undefined {
  const allowed = priceUnitsFor(draft.offer, draft.subcategory_key);
  return draft.price_unit && allowed.includes(draft.price_unit) ? draft.price_unit : allowed[0];
}

export function isCategoryComplete(draft: ListingApplicationDraft): boolean {
  if (!draft.offer || !draft.category_key) return false;
  if (draft.offer === 'rent') return (RENTAL_TERMS as readonly string[]).includes(draft.subcategory_key ?? '');
  if (draft.offer === 'service') return Boolean(draft.group_key);
  return true;
}

export const OFFER_COPY: Record<ListingOffer, { title: LangValues; text: LangValues }> = {
  rent: {
    title: { ru: 'Сдать недвижимость', en: 'Rent out a property', th: 'ปล่อยเช่าอสังหาริมทรัพย์' },
    text: { ru: 'Посуточно, помесячно или на год', en: 'Daily, monthly or yearly', th: 'รายวัน รายเดือน หรือรายปี' },
  },
  sale: {
    title: { ru: 'Продать недвижимость', en: 'Sell a property', th: 'ขายอสังหาริมทรัพย์' },
    text: { ru: 'Квартира, дом или вилла на вторичном рынке', en: 'A resale apartment, house or villa', th: 'คอนโด บ้าน หรือวิลล่ามือสอง' },
  },
  experience: {
    title: { ru: 'Впечатления', en: 'Experiences', th: 'ประสบการณ์' },
    text: { ru: 'Туры, яхты и катера, события', en: 'Tours, yachts and boats, events', th: 'ทัวร์ เรือยอชต์ และอีเวนต์' },
  },
  service: {
    title: { ru: 'Услуги', en: 'Services', th: 'บริการ' },
    text: { ru: 'Дом, красота, здоровье, транспорт и другое', en: 'Home, beauty, health, transport and more', th: 'บ้าน ความงาม สุขภาพ การเดินทาง และอื่น ๆ' },
  },
};

export const RENTAL_TERM_COPY: Record<RentalTerm, LangValues> = {
  daily: { ru: 'Посуточно', en: 'Daily', th: 'รายวัน' },
  monthly: { ru: 'Помесячно', en: 'Monthly', th: 'รายเดือน' },
  yearly: { ru: 'На год', en: 'Yearly', th: 'รายปี' },
};

export const PRICE_UNIT_COPY: Record<PriceUnit, LangValues> = {
  night: { ru: 'за ночь', en: 'per night', th: 'ต่อคืน' },
  month: { ru: 'в месяц', en: 'per month', th: 'ต่อเดือน' },
  year: { ru: 'в год', en: 'per year', th: 'ต่อปี' },
  total: { ru: 'цена продажи', en: 'asking price', th: 'ราคาขาย' },
  person: { ru: 'за человека', en: 'per person', th: 'ต่อคน' },
  group: { ru: 'за группу', en: 'per group', th: 'ต่อกลุ่ม' },
  fixed: { ru: 'фиксированная цена', en: 'fixed price', th: 'ราคาคงที่' },
  from: { ru: 'цена от', en: 'price from', th: 'ราคาเริ่มต้น' },
  request: { ru: 'по запросу', en: 'on request', th: 'สอบถามราคา' },
};
