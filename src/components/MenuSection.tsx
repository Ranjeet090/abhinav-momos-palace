import { Search, X, UtensilsCrossed } from 'lucide-react';
import { Category, MenuFilterKey, MenuItem } from '../types/menu';
import { FoodCard } from './FoodCard';
import { ComboCard } from './ComboCard';

interface MenuSectionProps {
  categories: Category[];
  items: MenuItem[];
  loading: boolean;
  warning?: string;
  activeFilter: MenuFilterKey;
  onFilterChange: (filter: MenuFilterKey) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  highlightedSlug: string | null;
}

const FILTER_OPTIONS: { key: MenuFilterKey; label: string }[] = [
  { key: 'all', label: 'All Items' },
  { key: 'best-sellers', label: 'Best Sellers' },
  { key: 'momos', label: 'Momos' },
  { key: 'snacks', label: 'Snacks' },
  { key: 'combos', label: 'Combos' },
];

export function MenuSection({
  categories,
  items,
  loading,
  warning,
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  highlightedSlug,
}: MenuSectionProps) {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Filter items according to search + selected pill
  const filteredByCategory = categories
    .map((category) => {
      const catItems = items
        .filter((item) => item.category_id === category.id)
        .filter((item) => {
          if (activeFilter === 'best-sellers') return item.is_best_seller;
          if (activeFilter === 'momos') return category.filter_group === 'momos' || (category.filter_group === 'best-sellers' && !item.is_combo);
          if (activeFilter === 'snacks') return category.filter_group === 'snacks';
          if (activeFilter === 'combos') return item.is_combo || category.filter_group === 'combos';
          return true;
        })
        .filter((item) => {
          if (!normalizedQuery) return true;
          const haystack = [
            item.name,
            item.description ?? '',
            item.tag_label ?? '',
            category.name,
            ...(item.combo_includes ?? []),
          ]
            .join(' ')
            .toLowerCase();
          return haystack.includes(normalizedQuery);
        })
        .sort((a, b) => a.sort_order - b.sort_order);

      return { category, items: catItems };
    })
    .filter((group) => group.items.length > 0);

  const totalMatches = filteredByCategory.reduce(
    (sum, group) => sum + group.items.length,
    0
  );

  const jumpToCategory = (slug: string) => {
    const el = document.getElementById(`section-${slug}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section id="menu" className="py-12 sm:py-16 lg:py-20 bg-ivory scroll-mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-tomato mb-1.5">
              100% Pure Vegetarian Kitchen
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-charcoal">
              Our Complete Menu
            </h2>
          </div>
          <p className="text-sm text-charcoal-muted max-w-md">
            Prepared fresh to order and served with our house chutneys. Browse
            by category or search for your favourite dish.
          </p>
        </div>

        {/* Optional Supabase status notice */}
        {warning && (
          <div className="mb-6 rounded-2xl border border-saffron-dark/30 bg-saffron-light px-4 py-3 text-xs font-medium text-charcoal">
            {warning}
          </div>
        )}

        {/* Search + Filter Controls */}
        <div className="mb-5 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative w-full lg:max-w-md">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-soft"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search momos, samosa, fries, combo..."
              aria-label="Search menu items"
              className="w-full rounded-full border border-charcoal/12 bg-white py-3.5 pl-11 pr-11 text-sm font-medium text-charcoal placeholder:text-charcoal-soft shadow-sm focus:border-tomato focus:outline-none focus:ring-2 focus:ring-tomato/15 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-charcoal-soft hover:bg-ivory hover:text-charcoal transition-colors"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
            role="tablist"
            aria-label="Menu filters"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = activeFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onFilterChange(opt.key)}
                  className={`shrink-0 rounded-full px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] ${
                    active
                      ? 'bg-forest text-white shadow-sm'
                      : 'bg-white text-charcoal/80 border border-charcoal/10 hover:border-forest/30 hover:text-forest'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sticky Mobile-First Category Navigation Rail */}
        {!loading && filteredByCategory.length > 1 && (
          <div className="sticky top-[70px] z-30 -mx-4 px-4 sm:mx-0 sm:px-0 py-3 mb-8 bg-ivory/95 backdrop-blur-md border-b border-charcoal/8">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="shrink-0 text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-soft mr-1">
                Jump:
              </span>
              {filteredByCategory.map(({ category }) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => jumpToCategory(category.slug)}
                  className="shrink-0 rounded-full border border-charcoal/10 bg-white px-3.5 py-1.5 text-xs font-semibold text-charcoal hover:border-tomato hover:text-tomato transition-colors whitespace-nowrap"
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Result Count when Filtering */}
        {!loading && (normalizedQuery || activeFilter !== 'all') && (
          <div className="mb-6 flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-charcoal-muted">
              Showing <span className="text-charcoal">{totalMatches}</span>{' '}
              {totalMatches === 1 ? 'dish' : 'dishes'}
              {normalizedQuery ? ` for “${searchQuery.trim()}”` : ''}
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onFilterChange('all');
              }}
              className="text-xs font-bold text-tomato hover:underline"
            >
              Reset filters
            </button>
          </div>
        )}

        {/* Loading Skeleton State */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl bg-white border border-charcoal/6 shadow-card animate-pulse"
              >
                <div className="aspect-[4/3] bg-charcoal/8" />
                <div className="p-4 space-y-3">
                  <div className="h-3 w-20 rounded-full bg-charcoal/10" />
                  <div className="h-5 w-3/4 rounded-full bg-charcoal/10" />
                  <div className="h-3 w-full rounded-full bg-charcoal/8" />
                  <div className="h-9 w-24 ml-auto rounded-xl bg-saffron/40" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredByCategory.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-3xl bg-white border border-charcoal/8 px-6 py-16 text-center shadow-card">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-saffron-light text-tomato">
              <UtensilsCrossed className="w-7 h-7" />
            </div>
            <h3 className="font-display text-xl font-bold text-charcoal">
              No dishes matched your search
            </h3>
            <p className="mt-1.5 max-w-sm text-sm text-charcoal-muted">
              Try searching for “Afghani”, “Kurkure”, “Tandoori”, “Samosa”, or
              “Combo”.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onFilterChange('all');
              }}
              className="mt-5 rounded-full bg-tomato px-6 py-2.5 text-sm font-semibold text-white hover:bg-tomato-dark transition-colors"
            >
              Show All Menu Items
            </button>
          </div>
        )}

        {/* Menu Category Sections */}
        {!loading && (
          <div className="space-y-12 sm:space-y-14">
            {filteredByCategory.map(({ category, items: catItems }) => {
              const isComboSection =
                category.filter_group === 'combos' ||
                catItems.every((i) => i.is_combo);
              const isHighlighted = highlightedSlug === category.slug;

              return (
                <div
                  key={category.id}
                  id={`section-${category.slug}`}
                  className={`scroll-mt-[138px] p-1 -m-1 transition-all ${
                    isHighlighted ? 'highlight-section' : ''
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 mb-5 border-b border-charcoal/10">
                    <div>
                      <h3 className="font-display text-2xl sm:text-[1.75rem] font-bold text-charcoal tracking-tight">
                        {category.name}
                      </h3>
                      {category.description && (
                        <p className="mt-1 text-sm text-charcoal-muted">
                          {category.description}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 self-start sm:self-auto rounded-full bg-white border border-charcoal/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-forest">
                      {catItems.length}{' '}
                      {catItems.length === 1 ? 'Item' : 'Items'}
                    </span>
                  </div>

                  {isComboSection ? (
                    <div className="grid grid-cols-1 gap-5">
                      {catItems.map((item) => (
                        <ComboCard key={item.id} item={item} />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                      {catItems.map((item) => (
                        <FoodCard
                          key={item.id}
                          item={item}
                          categoryLabel={category.name}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
