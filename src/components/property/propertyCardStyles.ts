import '@/styles/property-card-rail.css';
/**
 * Shared look of every public property card (rent, resale, new builds,
 * commercial, hotels, land). Each card keeps its own facts and links; only
 * the frame, photo ratio, spacing and type scale come from here.
 */
export const PROPERTY_CARD_FRAME =
  'group flex h-full min-w-0 flex-col overflow-hidden rounded-none border border-border bg-card transition-colors hover:border-primary/45 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';
export const PROPERTY_CARD_MEDIA = 'relative aspect-[4/3] overflow-hidden bg-muted';
export const PROPERTY_CARD_BODY = 'space-y-2 p-3 sm:p-4';
export const PROPERTY_CARD_TITLE =
  'font-display text-base font-semibold leading-snug text-foreground line-clamp-2';
export const PROPERTY_CARD_PRICE = 'text-base font-semibold text-foreground';
