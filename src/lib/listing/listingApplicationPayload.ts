/**
 * One writer shape for `listing_applications`: the same row for a saved draft and a submitted
 * application. The full answers stay in `draft_data`; summary columns receive catalogue keys.
 */
import { effectivePriceUnit, OFFER_LISTING_TYPE, type ListingApplicationDraft } from './listingOffers';

export interface ListingApplicationContext {
  userId: string;
  email?: string | null;
  name?: string | null;
  status: 'draft' | 'pending';
  /** ISO time of submission; required for `pending`. */
  now?: string;
}

const text = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

export function buildListingApplicationPayload(draft: ListingApplicationDraft, context: ListingApplicationContext) {
  const offer = draft.offer;
  const listingType = offer ? OFFER_LISTING_TYPE[offer] : draft.listing_type;
  const priceUnit = effectivePriceUnit(draft);
  const onRequest = priceUnit === 'request';
  const isProperty = offer === 'rent' || offer === 'sale';
  const isCatalogue = offer === 'experience' || offer === 'service';
  const price = !onRequest && typeof draft.price === 'number' && Number.isFinite(draft.price) && draft.price > 0 ? draft.price : null;
  const saved: ListingApplicationDraft = { ...draft, listing_type: listingType, price_unit: priceUnit, price: price ?? undefined };

  return {
    user_id: context.userId,
    listing_type: listingType,
    status: context.status,
    draft_data: JSON.parse(JSON.stringify(saved)),
    property_type: isProperty ? text(draft.category_key) : offer ? null : text(draft.property_type),
    service_category: isCatalogue ? text(draft.category_key) : offer ? null : text(draft.service_category),
    product_category: offer ? null : text(draft.product_category),
    city: text(draft.city),
    district: text(draft.district) ?? text(draft.districts_served?.[0]),
    address: text(draft.address),
    estimated_price: price,
    currency: draft.currency || 'THB',
    cover_image: text(draft.cover_image),
    applicant_name: text(draft.applicant_name) ?? text(context.name),
    applicant_email: text(draft.applicant_email) ?? text(context.email),
    applicant_phone: text(draft.applicant_phone),
    ...(context.status === 'pending' ? { submitted_at: context.now ?? new Date().toISOString() } : {}),
  };
}

/** Flat, staff-readable answers of a saved application (`draft_data`); unknown or missing values are left out. */
export function listingApplicationSummary(draftData: unknown): Record<string, string> {
  if (!draftData || typeof draftData !== 'object' || Array.isArray(draftData)) return {};
  const draft = draftData as Record<string, unknown>;
  const out: Record<string, string> = {};
  const put = (key: string, value: unknown) => {
    if (typeof value === 'string' && value.trim()) out[key] = value.trim();
    else if (typeof value === 'number' && Number.isFinite(value)) out[key] = String(value);
    else if (Array.isArray(value) && value.length > 0 && value.every(item => typeof item === 'string')) out[key] = value.join(', ');
  };
  put('offer', draft.offer);
  put('title', draft.title_ru ?? draft.title_en ?? draft.title_th);
  put('group_key', draft.group_key);
  put('category_key', draft.category_key);
  put('subcategory_key', draft.subcategory_key);
  put('price_unit', draft.price_unit);
  put('districts_served', draft.districts_served);
  put('departure_point', draft.departure_point);
  return out;
}
