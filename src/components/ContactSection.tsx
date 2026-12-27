import {
  Phone,
  MessageCircle,
  MapPin,
  Instagram,
  Facebook,
  ExternalLink,
  Clock,
} from 'lucide-react';
import { RestaurantSettings } from '../types/menu';
import { getTelLink, getWhatsAppLink, safeExternalUrl } from '../lib/format';
import { FeedbackForm } from './FeedbackForm';

interface ContactSectionProps {
  settings: RestaurantSettings;
}

export function ContactSection({ settings }: ContactSectionProps) {
  const mapsUrl = safeExternalUrl(settings.google_maps_url);
  const instagramUrl = safeExternalUrl(settings.instagram_url);
  const facebookUrl = safeExternalUrl(settings.facebook_url);

  return (
    <section id="contact" className="py-14 sm:py-20 bg-ivory scroll-mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Primary Contact Info Card */}
          <div className="lg:col-span-6 rounded-3xl bg-white border border-charcoal/8 p-6 sm:p-8 shadow-card">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-tomato mb-1.5">
              Visit Or Reach Us
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-charcoal tracking-tight">
              {settings.restaurant_name}
            </h2>
            <p className="mt-2 font-devanagari text-base font-semibold text-forest">
              {settings.greeting} · {settings.tagline}
            </p>

            {/* Phone Display */}
            <div className="mt-6 rounded-2xl bg-ivory border border-charcoal/8 p-4 flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-tomato text-white shadow-sm">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-charcoal-soft">
                  Phone Number
                </p>
                <a
                  href={getTelLink(settings.phone)}
                  className="text-xl sm:text-2xl font-extrabold text-charcoal hover:text-tomato transition-colors tabular-nums"
                >
                  {settings.phone}
                </a>
              </div>
            </div>

            {settings.opening_hours && (
              <div className="mt-3 rounded-2xl bg-ivory border border-charcoal/8 p-4 flex items-center gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-light text-forest">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-charcoal-soft">
                    Opening Hours
                  </p>
                  <p className="text-sm font-semibold text-charcoal">
                    {settings.opening_hours}
                  </p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={getTelLink(settings.phone)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-tomato px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-tomato-dark transition-all active:scale-[0.98]"
              >
                <Phone className="w-4 h-4" />
                <span>Call Restaurant</span>
              </a>
              <a
                href={getWhatsAppLink(
                  settings.whatsapp_number || settings.phone,
                  settings.restaurant_name
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-forest px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-forest-dark transition-all active:scale-[0.98]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Us</span>
              </a>
            </div>

            {/* Social Media Links */}
            <div className="mt-7 border-t border-charcoal/10 pt-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-charcoal-soft mb-3">
                Social Media
              </p>
              <div className="flex flex-wrap gap-3">
                {instagramUrl ? (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-charcoal/12 bg-ivory px-4 py-2 text-xs font-semibold text-charcoal hover:border-tomato hover:text-tomato transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                    <span>Instagram</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-full border border-dashed border-charcoal/20 bg-ivory px-4 py-2 text-xs font-medium text-charcoal-soft">
                    <Instagram className="w-4 h-4" />
                    <span>Instagram · Set in Admin</span>
                  </span>
                )}

                {facebookUrl ? (
                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-charcoal/12 bg-ivory px-4 py-2 text-xs font-semibold text-charcoal hover:border-forest hover:text-forest transition-colors"
                  >
                    <Facebook className="w-4 h-4" />
                    <span>Facebook</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-full border border-dashed border-charcoal/20 bg-ivory px-4 py-2 text-xs font-medium text-charcoal-soft">
                    <Facebook className="w-4 h-4" />
                    <span>Facebook · Set in Admin</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Google Maps Location Placeholder / Configured Card */}
          <div className="lg:col-span-6 rounded-3xl bg-white border border-charcoal/8 p-3 shadow-card flex flex-col">
            <div className="flex flex-1 flex-col items-center justify-center rounded-[1.35rem] bg-forest-light/65 border border-forest/15 px-6 py-12 text-center min-h-[300px]">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-forest text-saffron shadow-sm">
                <MapPin className="w-7 h-7" />
              </div>
              <h3 className="font-display text-2xl font-bold text-charcoal">
                Find Us on Google Maps
              </h3>
              {settings.address ? (
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-charcoal-muted">
                  {settings.address}
                </p>
              ) : (
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-charcoal-muted">
                  Restaurant address &amp; Google Maps pin can be configured
                  directly from the Admin Dashboard Settings once ready.
                </p>
              )}

              {mapsUrl ? (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-semibold text-white hover:bg-forest-dark transition-colors shadow-sm"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Get Directions</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <div className="mt-5 rounded-full border border-dashed border-forest/30 bg-white/80 px-4 py-2 text-xs font-semibold text-forest">
                  Location link pending owner configuration
                </div>
              )}
            </div>
          </div>
        </div>
        <FeedbackForm />
      </div>
    </section>
  );
}
