/**
 * CatalogCard — Unified vertical grid card for ALL catalog/listing pages.
 * 
 * One bordered surface for every marketplace catalogue (image, then text).
 * Replaces inline card implementations in Yachts, Experiences, Flowers,
 * Pets, Restaurants. Provides a consistent Airbnb-style card with:
 * - Configurable aspect ratio (4:3, 3:4, 1:1)
 * - Standardized badge stacks (top-left, top-right)
 * - Social proof overlay (bottom of image)
 * - Meta row (rating, duration, capacity)
 * - Location line
 * - Price with formatPrice()
 */

import React, { memo } from 'react';
import { Link } from 'react-router-dom';
import { Star, MapPin, LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { useCurrency } from '@/contexts/CurrencyContext';
import { PLACEHOLDER_IMAGES } from '@/lib/config/placeholders';
import { AutoTranslatedBadge } from '@/components/i18n/AutoTranslatedBadge';
import { useLanguage } from '@/contexts/LanguageContext';

export interface CatalogBadge {
  text: string;
  icon?: LucideIcon;
  className?: string;
}

export interface CatalogMeta {
  icon: LucideIcon;
  label: string;
}

export interface CatalogCardProps {
  image?: string;
  title: string;
  onClick?: () => void;
  /** Native destination takes precedence over legacy click navigation. */
  href?: string;
  navigationState?: unknown;
  aspectRatio?: '4:3' | '3:4' | '1:1';
  badges?: CatalogBadge[];
  statusBadge?: CatalogBadge;
  socialProof?: string;
  rating?: number;
  reviewCount?: number;
  meta?: CatalogMeta[];
  location?: string;
  price?: number;
  /** Complete caller-owned display, including any unit; suppresses legacy affixes. */
  priceLabel?: string;
  pricePrefix?: string;
  priceSuffix?: string;
  subtitle?: string;
  className?: string;
  /** Source language if the title was auto-translated; renders a small badge under the title. */
  autoTranslatedFrom?: 'ru' | 'en' | 'th';
}

const ASPECT_MAP = {
  '4:3': 'aspect-[4/3]',
  '3:4': 'aspect-[3/4]',
  '1:1': 'aspect-square',
} as const;

const ASPECT_DIMENSIONS = {
  '4:3': { width: 400, height: 300 },
  '3:4': { width: 400, height: 533 },
  '1:1': { width: 400, height: 400 },
} as const;

export const CatalogCard = memo(function CatalogCard({
  image,
  title,
  onClick,
  href,
  navigationState,
  aspectRatio = '4:3',
  badges,
  statusBadge,
  socialProof,
  rating,
  reviewCount,
  meta,
  location,
  price,
  priceLabel,
  pricePrefix,
  priceSuffix,
  subtitle,
  className,
  autoTranslatedFrom,
}: CatalogCardProps) {
  const { formatPrice } = useCurrency();
  const { language } = useLanguage();
  const dims = ASPECT_DIMENSIONS[aspectRatio];

  const cardClassName = cn('group block min-w-0 overflow-hidden border border-border bg-card transition-colors hover:border-primary/45 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2', (href || onClick) && 'cursor-pointer', className);
  const content = <>

      {/* Image */}
      <div className={cn("relative rounded-none overflow-hidden", ASPECT_MAP[aspectRatio])}>
        <OptimizedImage
          src={image || PLACEHOLDER_IMAGES.service}
          alt={title}
          width={dims.width}
          height={dims.height}
          className="w-full h-full transition-transform duration-300"
          quality={80}
          fallback="/placeholder.svg"
        />

        {/* Top-left badges (max 2 to avoid overflow). Pill style matches
            statusBadge on the right so both corners read as one visual
            language and don't fight each other on narrow (mobile 2-col) cards. */}
        {badges && badges.length > 0 && (
          <div className="absolute top-2 left-2 flex flex-col gap-1 max-w-[55%]">
            {badges.slice(0, 2).map((badge, i) => {
              const Icon = badge.icon;
              return (
                <span
                  key={i}
                  className={cn(
                    "inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap shadow-sm",
                    badge.className || "bg-primary text-primary-foreground"
                  )}
                >
                  {Icon && <Icon className="w-2.5 h-2.5 shrink-0" />}
                  <span className="truncate">{badge.text}</span>
                </span>
              );
            })}
          </div>
        )}

        {/* Top-right status badge */}
        {statusBadge && (
          <span className={cn(
            "absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap shadow-sm max-w-[45%]",
            statusBadge.className || "bg-muted/90 text-foreground"
          )}>
            {statusBadge.icon && <statusBadge.icon className="w-2.5 h-2.5 shrink-0" />}
            <span className="truncate">{statusBadge.text}</span>
          </span>
        )}

        {/* Social proof bottom overlay */}
        {socialProof && (
          <span className="absolute inset-x-2 bottom-2 flex"><span className="inline-flex min-w-0 items-center bg-background/95 px-2 py-1 text-xs font-medium leading-none text-foreground">
            <span className="truncate">{socialProof}</span>
          </span></span>
        )}
      </div>

      {/* Content */}
      <div className="space-y-1 p-2.5 sm:p-3 md:px-4 md:pb-4">
        {/* Meta row: rating + meta items */}
        {(rating !== undefined || (meta && meta.length > 0)) && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            {rating !== undefined && rating > 0 && (
              <>
                <span className="flex items-center gap-0.5 whitespace-nowrap">
                  <Star className="w-3.5 h-3.5 fill-warning text-warning shrink-0" />
                  <span className="font-medium text-foreground">
                    {rating.toFixed(1)}
                    {reviewCount !== undefined && ` (${reviewCount})`}
                  </span>
                </span>
                {meta && meta.length > 0 && <span aria-hidden>·</span>}
              </>
            )}
            {meta?.slice(0, 2).map((m, i, arr) => (
              <React.Fragment key={i}>
                <span className="flex items-center gap-0.5 whitespace-nowrap">
                  <m.icon className="w-3 h-3 shrink-0" />
                  {m.label}
                </span>
                {i < arr.length - 1 && <span aria-hidden>·</span>}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* Title */}
        <h3 className="font-display text-sm font-semibold leading-snug line-clamp-2 text-foreground sm:text-base">{title}</h3>
        {autoTranslatedFrom && (
          <AutoTranslatedBadge
            sourceLang={autoTranslatedFrom}
            uiLang={language === 'ru' ? 'ru' : 'en'}
            className="text-[9px] py-0 h-4"
          />
        )}

        {/* Subtitle */}
        {subtitle && (
          <p className="text-[11px] text-muted-foreground line-clamp-1">{subtitle}</p>
        )}

        {/* Location */}
        {location && (
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="truncate">{location}</span>
          </p>
        )}

        {/* Price */}
        {(priceLabel !== undefined || price !== undefined) && (
          <p className="text-sm font-semibold text-foreground">
            {priceLabel !== undefined ? priceLabel : <>
              {pricePrefix && <span className="text-xs font-normal text-muted-foreground mr-0.5">{pricePrefix}</span>}
              {price !== undefined && formatPrice(price)}
              {priceSuffix && <span className="text-xs font-normal text-muted-foreground ml-0.5">{priceSuffix}</span>}
            </>}
          </p>
        )}
      </div>
    </>;
  if (href) return <Link to={href} state={navigationState} aria-label={title} className={cardClassName}>{content}</Link>;
  return <div className={cardClassName} onClick={onClick} role={onClick ? 'button' : undefined}
    aria-label={onClick ? title : undefined} tabIndex={onClick ? 0 : undefined}
    onKeyDown={onClick ? event => {
      if (event.target === event.currentTarget && !event.repeat && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        onClick();
      }
    } : undefined}>{content}</div>;
});
