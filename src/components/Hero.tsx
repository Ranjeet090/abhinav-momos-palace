import { ArrowDownRight, Phone, Flame, Leaf, Sparkles } from 'lucide-react';
import { RestaurantSettings } from '../types/menu';
import { VegIcon } from './VegIcon';
import { getTelLink } from '../lib/format';

interface HeroProps {
  settings: RestaurantSettings;
}

export function Hero({ settings }: HeroProps) {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-ivory pt-6 pb-12 sm:pt-10 sm:pb-16 lg:pt-14 lg:pb-20"
    >
      {/* Subtle warm editorial paper accent */}
      <div
        className="pointer-events-none absolute right-0 top-0 h-[420px] w-[420px] rounded-full bg-saffron/15 blur-3xl -translate-y-1/3 translate-x-1/4"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 animate-fade-up">
            {/* Greeting + Pure Veg badges */}
            <div className="mb-5 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-white px-3.5 py-1.5 shadow-sm">
                <VegIcon label="100% Pure Vegetarian" />
              </span>
              <span className="inline-flex items-center rounded-full bg-saffron-light px-3.5 py-1.5 font-devanagari text-xs font-semibold text-charcoal border border-saffron/50">
                {settings.greeting}
              </span>
            </div>

            <p className="mb-2 text-xs sm:text-sm font-bold uppercase tracking-[0.2em] text-tomato">
              {settings.restaurant_name}
            </p>

            <h1 className="font-display text-[2.45rem] leading-[1.06] sm:text-5xl lg:text-[3.75rem] font-bold tracking-tight text-charcoal">
              Good Food.
              <span className="block text-forest">Great Moments.</span>
            </h1>

            <p className="mt-4 max-w-lg text-[15px] sm:text-base leading-relaxed text-charcoal-muted">
              Fresh flavours, delicious momos and snacks made to make your day
              better.
            </p>

            {/* Primary CTA Buttons */}
            <div className="mt-7 flex flex-col sm:flex-row gap-3 sm:items-center">
              <a
                href="#menu"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-tomato px-7 py-3.5 text-[15px] font-semibold text-white shadow-card hover:bg-tomato-dark hover:shadow-card-hover transition-all active:scale-[0.98]"
              >
                <span>Explore Our Menu</span>
                <ArrowDownRight className="w-4 h-4" />
              </a>

              <a
                href={getTelLink(settings.phone)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-forest/25 bg-white px-6 py-3.5 text-[15px] font-semibold text-forest hover:bg-forest-light transition-all active:scale-[0.98]"
              >
                <Phone className="w-4 h-4" />
                <span>Call Now</span>
              </a>
            </div>

            {/* Subtle Craft Pillars */}
            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-charcoal/10 pt-5 max-w-md">
              <div className="flex flex-col gap-1">
                <div className="inline-flex items-center gap-1.5 text-forest">
                  <Leaf className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-xs font-bold">Pure Veg</span>
                </div>
                <span className="text-[11px] text-charcoal-soft leading-snug">
                  Clean kitchen
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <div className="inline-flex items-center gap-1.5 text-tomato">
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-xs font-bold">Served Hot</span>
                </div>
                <span className="text-[11px] text-charcoal-soft leading-snug">
                  Made to order
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <div className="inline-flex items-center gap-1.5 text-saffron-dark">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-xs font-bold">9 Sections</span>
                </div>
                <span className="text-[11px] text-charcoal-soft leading-snug">
                  Combos & snacks
                </span>
              </div>
            </div>
          </div>

          {/* Right Editorial Food Image Column */}
          <div className="lg:col-span-6 animate-fade-up" style={{ animationDelay: '0.08s' }}>
            <div className="relative">
              <div className="overflow-hidden rounded-[2rem] bg-white p-2 shadow-card-hover border border-charcoal/5">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.5rem]">
                  <img
                    src="/images/hero-momos.jpg"
                    alt="Steaming freshly pleated vegetarian momos platter with fiery red chutney and creamy dip at Abhinav Momos Palace"
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                    loading="eager"
                  />
                  {/* Bottom subtle readability scrim */}
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-charcoal/55 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-saffron">
                        Signature Platter
                      </p>
                      <p className="font-display text-base sm:text-lg font-semibold text-white leading-tight">
                        {settings.tagline}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-saffron px-3 py-1 text-xs font-bold text-charcoal shadow-sm">
                      From ₹20
                    </span>
                  </div>
                </div>
              </div>

              {/* Clean editorial accent card on desktop */}
              <div className="hidden sm:flex items-center gap-3 absolute -bottom-4 -left-4 rounded-2xl bg-forest px-4 py-3 text-ivory shadow-card-hover border border-ivory/15">
                <div className="h-2.5 w-2.5 rounded-full bg-saffron shrink-0" />
                <div className="leading-tight">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-saffron">
                    Digital QR Menu
                  </p>
                  <p className="text-xs text-ivory/90">
                    Scan, browse &amp; call {settings.phone}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
