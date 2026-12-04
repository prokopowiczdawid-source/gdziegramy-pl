import type { Venue } from './types';

/**
 * Sanitizes external HTTP/HTTPS URLs to prevent javascript:, data:, or vbscript: injection.
 */
export function sanitizeHttpUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Escapes HTML special characters for safe interpolation inside raw HTML strings.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validates and sanitizes custom venues parsed from localStorage.
 */
export function parseStoredCustomVenues(raw: string | null): Venue[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Venue => {
        if (!item || typeof item !== 'object') return false;
        const v = item as Partial<Venue>;
        return (
          typeof v.id === 'string' &&
          typeof v.name === 'string' &&
          typeof v.city === 'string' &&
          typeof v.lat === 'number' &&
          Number.isFinite(v.lat) &&
          typeof v.lng === 'number' &&
          Number.isFinite(v.lng) &&
          Array.isArray(v.sports) &&
          v.sports.length > 0
        );
      })
      .map((v) => {
        const safeCity = (v.city || 'Polska').slice(0, 64);
        const safeName = v.name.slice(0, 120);
        return {
          ...v,
          name: safeName,
          shortName: (v.shortName || safeName).slice(0, 40),
          city: safeCity,
          address: (typeof v.address === 'string' && v.address.trim()
            ? v.address
            : safeCity
          ).slice(0, 160),
          officialUrl:
            sanitizeHttpUrl(v.officialUrl) ||
            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${safeName} ${safeCity}`
            )}`
        };
      });
  } catch {
    return [];
  }
}
