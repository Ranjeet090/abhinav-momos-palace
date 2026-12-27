import { Flame } from 'lucide-react';
import { MenuItem } from '../types/menu';
import { VegIcon } from './VegIcon';
import { formatRupees } from '../lib/format';

interface FoodCardProps {
  item: MenuItem;
  categoryLabel: string;
}

export function FoodCard({ item, categoryLabel }: FoodCardProps) {
  const discount = Number(item.discount_amount) || 0;
  const discountedPrice = (value?: number | null, allowOfferOverride = false) =>
    value != null && discount > 0
      ? Math.max(0, value - discount)
      : allowOfferOverride
        ? item.offer_price ?? value
        : value;
  const hasHalfFull =
    item.half_price !== null &&
    item.half_price !== undefined &&
    item.full_price !== null &&
    item.full_price !== undefined;

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl bg-white border border-charcoal/8 shadow-card transition-all duration-300 ${
        item.is_available
          ? 'hover:shadow-card-hover hover:-translate-y-0.5 hover:border-tomato/25'
          : 'opacity-70 grayscale-[35%]'
      }`}
    >
      {/* Food Photography */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-ivory">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-saffron-light/60 text-xs font-medium text-charcoal-soft">
            Photo coming soon
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
          <span className="inline-flex items-center rounded-lg bg-white/95 p-1 shadow-sm backdrop-blur-sm">
            <VegIcon size="sm" />
          </span>

          <div className="flex flex-wrap justify-end gap-1.5">
            {item.offer_label && item.is_available && (
              <span className="inline-flex items-center rounded-full bg-saffron px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-charcoal shadow-sm">
                {item.offer_label}
              </span>
            )}
            {item.is_best_seller && item.is_available && (
              <span className="inline-flex items-center gap-1 rounded-full bg-tomato px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-white shadow-sm">
                <Flame className="w-3 h-3 fill-saffron text-saffron" />
                Best Seller
              </span>
            )}
            {!item.is_available && (
              <span className="inline-flex items-center rounded-full bg-charcoal px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-white shadow-sm">
                Unavailable
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="inline-flex items-center rounded-full bg-forest-light px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-forest">
            {item.tag_label || categoryLabel}
          </span>
          {item.serving_note && (
            <span className="text-[11px] font-medium text-charcoal-soft">
              {item.serving_note}
            </span>
          )}
        </div>

        <h3 className="font-display text-[17px] sm:text-lg font-bold leading-snug text-charcoal">
          {item.name}
        </h3>

        {item.description && (
          <p className="mt-1.5 text-[13px] leading-relaxed text-charcoal-muted line-clamp-2">
            {item.description}
          </p>
        )}

        {/* Prominent Warm Yellow Price Highlight */}
        <div className="mt-auto pt-4">
          {hasHalfFull ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between rounded-xl bg-saffron-light border border-saffron/70 px-3 py-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-charcoal-muted">
                  Half
                </span>
                <span className="flex flex-col items-end tabular-nums">
                  {discount > 0 && <span className="text-xs text-charcoal-soft line-through">{formatRupees(item.half_price)}</span>}
                  <span className="text-base font-extrabold text-charcoal">{formatRupees(discountedPrice(item.half_price))}</span>
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-saffron border border-saffron-dark/40 px-3 py-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/80">
                  Full
                </span>
                <span className="flex flex-col items-end tabular-nums">
                  {discount > 0 && <span className="text-xs text-charcoal-soft line-through">{formatRupees(item.full_price)}</span>}
                  <span className="text-base font-extrabold text-charcoal">{formatRupees(discountedPrice(item.full_price))}</span>
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between border-t border-charcoal/8 pt-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-charcoal-soft">
                {item.serving_note ? `Per Plate (${item.serving_note})` : 'Price'}
              </span>
              {discount > 0 || item.offer_price != null ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-charcoal-soft line-through">
                    {formatRupees(item.price)}
                  </span>
                  <span className="inline-flex items-center rounded-xl bg-saffron px-3.5 py-1.5 text-lg font-extrabold text-charcoal tabular-nums shadow-sm">
                    {formatRupees(discountedPrice(item.price, true))}
                  </span>
                </div>
              ) : (
                <span className="inline-flex items-center rounded-xl bg-saffron px-3.5 py-1.5 text-lg font-extrabold text-charcoal tabular-nums shadow-sm">
                  {formatRupees(item.price)}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
