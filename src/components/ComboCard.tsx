import { Sparkles, Check } from 'lucide-react';
import { MenuItem } from '../types/menu';
import { VegIcon } from './VegIcon';
import { formatRupees } from '../lib/format';

interface ComboCardProps {
  item: MenuItem;
}

export function ComboCard({ item }: ComboCardProps) {
  const includes = item.combo_includes ?? [];
  const discount = Number(item.discount_amount) || 0;
  const discountedPrice =
    item.price != null && discount > 0
      ? Math.max(0, item.price - discount)
      : item.offer_price ?? item.price;

  return (
    <article
      className={`group overflow-hidden rounded-3xl bg-white border border-saffron/60 shadow-card transition-all duration-300 ${
        item.is_available
          ? 'hover:shadow-card-hover hover:border-tomato/40'
          : 'opacity-70 grayscale-[35%]'
      }`}
    >
      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Combo Platter Image */}
        <div className="relative md:col-span-5 aspect-[4/3] md:aspect-auto md:min-h-[250px] overflow-hidden bg-ivory">
          {item.image_url ? (
            <img
              src={item.image_url}
              alt={item.name}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              loading="lazy"
            />
          ) : null}
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="inline-flex items-center rounded-lg bg-white/95 p-1 shadow-sm">
              <VegIcon size="sm" />
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-forest px-3 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-saffron shadow-sm">
              <Sparkles className="w-3 h-3" />
              Value Platter
            </span>
            {item.offer_label && item.is_available && (
              <span className="inline-flex items-center rounded-full bg-saffron px-3 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-charcoal shadow-sm">
                {item.offer_label}
              </span>
            )}
          </div>
          {!item.is_available && (
            <div className="absolute bottom-3 left-3 rounded-full bg-charcoal px-3 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-white">
              Unavailable
            </div>
          )}
        </div>

        {/* Details & Breakdown */}
        <div className="md:col-span-7 flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-tomato">
                  {item.tag_label || 'Signature Combo'} · {item.serving_note || '10 pcs'}
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-charcoal">
                  {item.name}
                </h3>
              </div>
              {discount > 0 || item.offer_price != null ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-charcoal-soft line-through">
                    {formatRupees(item.price)}
                  </span>
                  <span className="inline-flex items-center rounded-2xl bg-saffron px-4 py-2 text-2xl font-extrabold text-charcoal tabular-nums shadow-sm">
                    {formatRupees(discountedPrice)}
                  </span>
                </div>
              ) : (
                <span className="inline-flex items-center rounded-2xl bg-saffron px-4 py-2 text-2xl font-extrabold text-charcoal tabular-nums shadow-sm">
                  {formatRupees(item.price)}
                </span>
              )}
            </div>

            {item.description && (
              <p className="mt-2.5 text-sm leading-relaxed text-charcoal-muted">
                {item.description}
              </p>
            )}

            {includes.length > 0 && (
              <div className="mt-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-forest mb-2.5">
                  Includes in this combo
                </p>
                <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {includes.map((entry) => (
                    <li
                      key={entry}
                      className="flex items-center gap-2 rounded-xl bg-ivory border border-charcoal/8 px-3 py-2 text-xs font-semibold text-charcoal"
                    >
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-forest text-white">
                        <Check className="w-2.5 h-2.5" strokeWidth={3} />
                      </span>
                      <span>{entry}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
