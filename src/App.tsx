import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import {
  Category,
  FeaturedCategoryCard,
  MenuFilterKey,
  MenuItem,
  RestaurantSettings,
} from './types/menu';
import { DEFAULT_SETTINGS } from './data/menuSeed';
import { fetchPublicMenu } from './services/menuService';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { FeaturedCategories } from './components/FeaturedCategories';
import { MenuSection } from './components/MenuSection';
import { AboutSection } from './components/AboutSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((module) => ({ default: module.AdminPage }))
);

function isAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname.startsWith('/admin') ||
    window.location.hash === '#/admin' ||
    window.location.hash === '#admin' ||
    window.location.hash.startsWith('#/admin')
  );
}

export function App() {
  const [onAdmin, setOnAdmin] = useState<boolean>(() => isAdminRoute());
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<RestaurantSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState<string | undefined>(undefined);

  const [activeFilter, setActiveFilter] = useState<MenuFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedSlug, setHighlightedSlug] = useState<string | null>(null);

  const loadMenu = useCallback(async () => {
    setLoading(true);
    const data = await fetchPublicMenu();
    setCategories(data.categories);
    setItems(data.items);
    setSettings(data.settings);
    setWarning(data.warning);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    const interval = window.setInterval(loadMenu, 15000);
    return () => window.clearInterval(interval);
  }, [loadMenu]);

  useEffect(() => {
    const syncRoute = () => setOnAdmin(isAdminRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigateAdmin = () => {
    window.history.pushState({}, '', '/admin/login');
    setOnAdmin(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const navigateHome = () => {
    window.history.pushState({}, '', '/');
    setOnAdmin(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleSelectFeaturedCategory = (card: FeaturedCategoryCard) => {
    setActiveFilter('all');
    setSearchQuery('');

    // Give React a frame to reset filter before scrolling cleanly
    window.setTimeout(() => {
      const targetEl = document.getElementById(`section-${card.targetSectionSlug}`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setHighlightedSlug(card.targetSectionSlug);
        window.setTimeout(() => setHighlightedSlug(null), 1600);
      } else {
        document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 60);
  };

  if (onAdmin) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-ivory flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-tomato/20 border-t-tomato" />
          </div>
        }
      >
        <AdminPage
          categories={categories}
          items={items}
          settings={settings}
          onRefreshMenu={loadMenu}
          onBackHome={navigateHome}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-charcoal">
      <Navbar settings={settings} onNavigateAdmin={navigateAdmin} />
      <main className="flex-1">
        <Hero settings={settings} />
        <FeaturedCategories onSelectCategory={handleSelectFeaturedCategory} />
        <MenuSection
          categories={categories}
          items={items}
          loading={loading}
          warning={warning}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          highlightedSlug={highlightedSlug}
        />
        <AboutSection settings={settings} />
        <ContactSection settings={settings} />
      </main>
      <Footer settings={settings} onNavigateAdmin={navigateAdmin} />
    </div>
  );
}

export default App;
