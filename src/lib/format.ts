export function formatRupees(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '';
  }
  const num = Number(value);
  return `₹${Number.isInteger(num) ? num : num.toFixed(2)}`;
}

export function cleanPhoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

export function getTelLink(phone: string): string {
  const digits = cleanPhoneDigits(phone);
  return `tel:${digits.length === 10 ? '+91' + digits : digits}`;
}

export function getWhatsAppLink(phone: string, restaurantName: string): string {
  const digits = cleanPhoneDigits(phone);
  const waNumber = digits.length === 10 ? `91${digits}` : digits;
  const msg = encodeURIComponent(
    `राम राम जी! I visited the digital menu for ${restaurantName} and would like to know more.`
  );
  return `https://wa.me/${waNumber}?text=${msg}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function safeExternalUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return null;
}

export function getDefaultMenuUrl(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/#menu`;
}
