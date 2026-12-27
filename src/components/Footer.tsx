import { Phone, Lock } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { VegIcon } from './VegIcon';
import { RestaurantSettings } from '../types/menu';
import { getTelLink } from '../lib/format';

interface FooterProps {
  settings: RestaurantSettings;
  onNavigateAdmin: () => void;
}

export function Footer({ settings, onNavigateAdmin }: FooterProps) {
  return (
    <footer className="bg-forest text-ivory pt-12 pb-8 no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-ivory/15">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <BrandMark className="w-10 h-10 ring-1 ring-ivory/20 rounded-2xl" />
              <div>
                <p className="font-display text-lg font-bold tracking-tight text-white">
                  {settings.restaurant_name}
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-saffron">
                  {settings.tagline}
                </p>
              </div>
            </div>
            <p className="mt-4 font-devanagari text-sm font-semibold text-saffron">
              {settings.greeting}
            </p>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ivory/75">
              100% pure vegetarian momos, samosas, spring rolls, fries and
              signature combos crafted fresh every day.
            </p>
            <div className="mt-4 inline-flex items-center rounded-full bg-white/95 px-3 py-1">
              <VegIcon label="100% Pure Vegetarian" />
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3">
            <h3 className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-saffron mb-3.5">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm text-ivory/80">
              <li>
                <a href="#home" className="hover:text-white transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="#menu" className="hover:text-white transition-colors">
                  Digital Menu
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-white transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="#contact" className="hover:text-white transition-colors">
                  Contact
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="md:col-span-4">
            <h3 className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-saffron mb-3.5">
              Contact
            </h3>
            <a
              href={getTelLink(settings.phone)}
              className="inline-flex items-center gap-2 text-lg font-bold text-white hover:text-saffron transition-colors tabular-nums"
            >
              <Phone className="w-4 h-4 text-saffron" />
              <span>{settings.phone}</span>
            </a>
            {settings.address && (
              <p className="mt-2 text-sm text-ivory/75">{settings.address}</p>
            )}
            <div className="mt-5">
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="inline-flex items-center gap-1.5 rounded-full border border-ivory/25 px-4 py-2 text-xs font-semibold text-ivory/90 hover:bg-ivory/10 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Owner Admin Dashboard</span>
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ivory/65">
          <p>
            © {new Date().getFullYear()} {settings.restaurant_name}. All rights
            reserved.
          </p>
          <p>Scan-friendly digital menu · No login required</p>
        </div>
      </div>
    </footer>
  );
}
