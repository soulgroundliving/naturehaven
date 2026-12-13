import { PROPERTY } from '@/data/propertyFacts';
import { analyticsAllowed, currentAnalyticsChoice } from './browserAnalyticsConsent';

const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim() ?? '';
export const googleAnalyticsConfigured = /^G-[A-Z0-9]+$/.test(measurementId);
export const vercelCustomEventsConfigured = import.meta.env.VITE_VERCEL_CUSTOM_EVENTS === 'true';

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};
let googleInitialized = false;

export function updateGoogleConsent(allowed: boolean) {
  if (!googleAnalyticsConfigured || !import.meta.env.PROD) return;
  const browser = window as AnalyticsWindow;
  Reflect.set(browser, 'ga-disable-' + measurementId, !allowed);
  if (!allowed) {
    browser.gtag?.('consent', 'update', { analytics_storage: 'denied' });
    return;
  }
  if (googleInitialized) {
    browser.gtag?.('consent', 'update', { analytics_storage: 'granted' });
    return;
  }
  googleInitialized = true;
  browser.dataLayer = browser.dataLayer ?? [];
  browser.gtag = function () {
    // gtag.js expects the native arguments object in dataLayer.
    // eslint-disable-next-line prefer-rest-params
    browser.dataLayer!.push(arguments);
  };
  browser.gtag('consent', 'default', {
    analytics_storage: 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied',
  });
  browser.gtag('consent', 'update', { analytics_storage: 'granted' });
  browser.gtag('js', new Date());
  browser.gtag('config', measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: window.location.origin + window.location.pathname,
    page_referrer: document.referrer ? new URL(document.referrer).origin : '',
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
  document.head.appendChild(script);
}

export function sendGoogleEvent(event: 'page_view' | 'line_contact_click', pathname: string) {
  if (!googleInitialized || !analyticsAllowed() || !currentAnalyticsChoice()) return;
  (window as AnalyticsWindow).gtag?.('event', event, {
    send_to: measurementId,
    page_location: window.location.origin + pathname,
    page_path: pathname,
    page_referrer: document.referrer ? new URL(document.referrer).origin : '',
  });
}

// Count contact intent, not a LINE message or successful booking. Only match
// this project's OA and only report the site's path, never the deep-link text.
export function isProjectLineLink(href: string): boolean {
  try {
    const url = new URL(href);
    return url.protocol === 'https:' && url.hostname === 'line.me' &&
      [`/R/ti/p/${PROPERTY.lineId}`, `/R/oaMessage/${PROPERTY.lineId}/`].includes(decodeURIComponent(url.pathname));
  } catch { return false; }
}
