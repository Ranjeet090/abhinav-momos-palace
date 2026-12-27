import { Heart, ShieldCheck, ChefHat } from 'lucide-react';
import { RestaurantSettings } from '../types/menu';

interface AboutSectionProps {
  settings: RestaurantSettings;
}

export function AboutSection({ settings }: AboutSectionProps) {
  return (
    <section
      id="about"
      className="py-14 sm:py-20 bg-white border-y border-charcoal/6 scroll-mt-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-14">
          {/* Restaurant Interior Photograph */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-[2rem] bg-ivory p-2 shadow-card-hover border border-charcoal/6">
              <div className="aspect-[4/3] overflow-hidden rounded-[1.5rem]">
                <img
                  src="/images/about-restaurant.jpg"
                  alt="Warm pure vegetarian interior of Abhinav Momos Palace with fresh steaming bamboo baskets"
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="absolute bottom-5 left-5 rounded-full bg-forest px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-saffron shadow-md">
                {settings.tagline}
              </div>
            </div>
          </div>

          {/* Story Copy */}
          <div className="lg:col-span-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-tomato mb-2">
              About Us ·{' '}
              <span className="font-devanagari normal-case tracking-normal text-sm">
                {settings.greeting}
              </span>
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-charcoal">
              A Little Taste,
              <span className="block text-forest">A Lot of Happiness.</span>
            </h2>

            <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-charcoal-muted">
              Welcome to Abhinav Momos Palace, where every bite brings flavour
              and happiness. From delicious steamed momos to crunchy, cheesy and
              tandoori favourites, we bring together a variety of pure
              vegetarian snacks for every food lover.
            </p>

            <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="rounded-2xl bg-ivory border border-charcoal/8 p-4">
                <ShieldCheck className="w-5 h-5 text-forest mb-2" />
                <h3 className="font-sans text-sm font-bold text-charcoal">
                  100% Pure Veg
                </h3>
                <p className="mt-0.5 text-xs text-charcoal-soft leading-relaxed">
                  Prepared strictly in a vegetarian kitchen.
                </p>
              </div>
              <div className="rounded-2xl bg-ivory border border-charcoal/8 p-4">
                <ChefHat className="w-5 h-5 text-tomato mb-2" />
                <h3 className="font-sans text-sm font-bold text-charcoal">
                  Freshly Made
                </h3>
                <p className="mt-0.5 text-xs text-charcoal-soft leading-relaxed">
                  Hot plates crafted right when you visit.
                </p>
              </div>
              <div className="rounded-2xl bg-ivory border border-charcoal/8 p-4">
                <Heart className="w-5 h-5 text-saffron-dark mb-2" />
                <h3 className="font-sans text-sm font-bold text-charcoal">
                  Feel Your Food
                </h3>
                <p className="mt-0.5 text-xs text-charcoal-soft leading-relaxed">
                  Warm hospitality and bold flavours.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
