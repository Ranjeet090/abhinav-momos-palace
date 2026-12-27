import { ChevronRight } from 'lucide-react';
import { FEATURED_CATEGORIES } from '../data/menuSeed';
import { FeaturedCategoryCard } from '../types/menu';

interface FeaturedCategoriesProps {
  onSelectCategory: (card: FeaturedCategoryCard) => void;
}

export function FeaturedCategories({ onSelectCategory }: FeaturedCategoriesProps) {
  return (
    <section
      aria-labelledby="featured-categories-heading"
      className="py-10 sm:py-14 bg-white border-y border-charcoal/6"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-tomato mb-1.5">
              Explore Cravings
            </p>
            <h2
              id="featured-categories-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-charcoal tracking-tight"
            >
              Featured Categories
            </h2>
          </div>
          <p className="text-sm text-charcoal-muted max-w-sm">
            Tap any category to jump straight to that section of our menu.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-3 sm:gap-3.5">
          {FEATURED_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className="group flex flex-col overflow-hidden rounded-2xl bg-ivory border border-charcoal/8 text-left shadow-card hover:shadow-card-hover hover:-translate-y-0.5 hover:border-tomato/30 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-tomato/40"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-charcoal/5">
                <img
                  src={cat.image}
                  alt={cat.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-3">
                <div>
                  <h3 className="font-sans text-[12.5px] sm:text-[13px] font-bold leading-snug text-charcoal group-hover:text-tomato transition-colors">
                    {cat.title}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-charcoal-soft leading-tight">
                    {cat.subtitle}
                  </p>
                </div>
                <span className="mt-2 inline-flex items-center gap-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-forest">
                  <span>View</span>
                  <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
