import { useState, useEffect } from 'react';
import { Menu, X, Phone, Lock } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { RestaurantSettings } from '../types/menu';
import { getTelLink } from '../lib/format';

interface NavbarProps {
  settings: RestaurantSettings;
  onNavigateAdmin: () => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Menu', href: '#menu' },
  { label: 'About Us', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar({ settings, onNavigateAdmin }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-ivory/95 backdrop-blur-md shadow-nav border-b border-charcoal/8'
          : 'bg-ivory/90 backdrop-blur-sm border-b border-charcoal/5'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[70px] items-center justify-between gap-3">
          {/* Brand Logo */}
          <a
            href="#home"
            className="flex items-center gap-2.5 shrink-0 group focus:outline-none"
            aria-label={settings.restaurant_name}
          >
            <BrandMark className="w-9 h-9 sm:w-10 sm:h-10 transition-transform duration-300 group-hover:scale-105" />
            <div className="leading-tight">
              <span className="block font-display text-[15px] sm:text-[17px] font-bold tracking-tight text-charcoal">
                ABHINAV <span className="text-tomato">MOMOS</span> PALACE
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-forest">
                {settings.tagline}
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-charcoal/80 hover:text-tomato transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2.5">
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-charcoal/65 hover:text-forest hover:bg-forest-light transition-colors"
              title="Owner Admin Dashboard"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
            <a
              href="#menu"
              className="inline-flex items-center justify-center rounded-full bg-tomato px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-tomato-dark transition-all active:scale-[0.98]"
            >
              View Menu
            </a>
          </div>

          {/* Mobile Actions */}
          <div className="flex md:hidden items-center gap-2">
            <a
              href="#menu"
              className="inline-flex items-center justify-center rounded-full bg-tomato px-3.5 py-2 text-xs font-semibold text-white shadow-sm active:scale-[0.98]"
            >
              View Menu
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-charcoal/10 bg-white text-charcoal hover:bg-saffron-light transition-colors"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-charcoal/8 bg-white px-4 pb-5 pt-3 shadow-lg animate-fade-in">
          <div className="mb-3 flex items-center justify-between border-b border-charcoal/8 pb-3">
            <span className="font-devanagari text-sm font-semibold text-forest">
              {settings.greeting}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-charcoal-soft">
              100% Pure Veg
            </span>
          </div>
          <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={handleLinkClick}
                className="rounded-xl px-3.5 py-3 text-base font-medium text-charcoal hover:bg-ivory hover:text-tomato transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <a
              href={getTelLink(settings.phone)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-forest/20 bg-forest-light px-4 py-3 text-sm font-semibold text-forest"
            >
              <Phone className="w-4 h-4" />
              <span>Call Now</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateAdmin();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-charcoal/12 bg-ivory px-4 py-3 text-sm font-semibold text-charcoal"
            >
              <Lock className="w-4 h-4" />
              <span>Admin Panel</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
