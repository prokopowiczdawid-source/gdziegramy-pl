export type AnalyticsEventName =
  | 'app_view'
  | 'sport_select'
  | 'city_switch'
  | 'filter_change'
  | 'venue_select'
  | 'booking_modal_open'
  | 'booking_inquiry_copy'
  | 'outbound_website_click'
  | 'outbound_maps_click'
  | 'venue_submit'
  | 'venue_claim'
  | 'web_vital'
  | 'runtime_error';

export interface AnalyticsPayload {
  [key: string]: string | number | boolean | undefined;
}

interface SessionMetricsSnapshot {
  startedAt: string;
  events: Record<string, number>;
  lastLcpMs?: number;
}

const SESSION_METRICS_KEY = 'movetoday_session_metrics_v1';
let initialized = false;

function bumpSessionCounter(name: AnalyticsEventName, lcpMs?: number): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.sessionStorage.getItem(SESSION_METRICS_KEY);
    const current: SessionMetricsSnapshot = raw
      ? (JSON.parse(raw) as SessionMetricsSnapshot)
      : { startedAt: new Date().toISOString(), events: {} };

    current.events[name] = (current.events[name] || 0) + 1;
    if (typeof lcpMs === 'number' && Number.isFinite(lcpMs)) {
      current.lastLcpMs = Math.round(lcpMs);
    }
    window.sessionStorage.setItem(SESSION_METRICS_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota or private browsing restrictions
  }
}

/**
 * Privacy-first, zero-cookie telemetry (never collects GPS coordinates or PII).
 */
export function trackEvent(name: AnalyticsEventName, payload: AnalyticsPayload = {}): void {
  if (typeof window === 'undefined') return;

  const lcpMs = typeof payload.lcpMs === 'number' ? payload.lcpMs : undefined;
  bumpSessionCounter(name, lcpMs);

  const eventBody = {
    event: name,
    path: window.location.pathname,
    ts: Date.now(),
    ...payload
  };

  try {
    window.dispatchEvent(new CustomEvent('movetoday:track', { detail: eventBody }));
  } catch {
    // Ignore CustomEvent failure
  }

  const endpoint = import.meta.env.VITE_ANALYTICS_ENDPOINT as string | undefined;
  if (endpoint) {
    try {
      const json = JSON.stringify(eventBody);
      if (navigator.sendBeacon) {
        const blob = new Blob([json], { type: 'application/json' });
        navigator.sendBeacon(endpoint, blob);
      } else {
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: json,
          keepalive: true
        }).catch(() => {});
      }
    } catch {
      // Never block UI on telemetry
    }
  }
}

export function initPrivacyAnalytics(): void {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;

  // Optional explicit Cloudflare Web Analytics token fallback (when automatic proxy mode is off)
  const cfToken = import.meta.env.VITE_CF_BEACON_TOKEN as string | undefined;
  if (cfToken && !document.querySelector('script[src*="cloudflareinsights.com"]')) {
    const script = document.createElement('script');
    script.defer = true;
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.setAttribute('data-cf-beacon', JSON.stringify({ token: cfToken }));
    document.head.appendChild(script);
  }

  // Observe Largest Contentful Paint without blocking main thread
  if (typeof PerformanceObserver !== 'undefined') {
    try {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) {
          trackEvent('web_vital', { metric: 'LCP', lcpMs: Math.round(last.startTime) });
        }
      });
      observer.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {
      // Browser may not support LCP entry type
    }
  }

  window.addEventListener('error', (ev) => {
    trackEvent('runtime_error', {
      source: 'window.error',
      message: (ev.message || 'Unknown error').slice(0, 140)
    });
  });

  window.addEventListener('unhandledrejection', (ev) => {
    const msg =
      ev.reason instanceof Error
        ? ev.reason.message
        : typeof ev.reason === 'string'
        ? ev.reason
        : 'Unhandled rejection';
    trackEvent('runtime_error', {
      source: 'unhandledrejection',
      message: msg.slice(0, 140)
    });
  });
}
