import { useEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { track } from '@vercel/analytics';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { analyticsAllowed, currentAnalyticsChoice, subscribeConsent } from '@/lib/browserAnalyticsConsent';
import { googleAnalyticsConfigured, isProjectLineLink, sendGoogleEvent, updateGoogleConsent, vercelCustomEventsConfigured } from '@/lib/siteMeasurement';
import { isPrerender } from '@/lib/isPrerender';

export default function ConsentAnalytics() {
  const choice = useSyncExternalStore(subscribeConsent, () => {
    if (!analyticsAllowed()) return 'denied';
    return currentAnalyticsChoice() ? 'current' : 'legacy';
  }, () => 'denied');
  const { pathname } = useLocation();
  const allowed = choice !== 'denied' && !isPrerender();
  const googleAllowed = allowed && choice === 'current' && googleAnalyticsConfigured;

  useEffect(() => {
    if (!isPrerender()) updateGoogleConsent(googleAllowed);
  }, [googleAllowed]);

  useEffect(() => {
    if (googleAllowed) sendGoogleEvent('page_view', pathname);
  }, [googleAllowed, pathname]);

  useEffect(() => {
    if (!allowed || !import.meta.env.PROD) return;
    const onClick = (event: MouseEvent) => {
      if (!analyticsAllowed()) return;
      const target = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(target instanceof HTMLAnchorElement) || !isProjectLineLink(target.href)) return;
      // The guard's retry is part of the original contact intent.
      if (target.hasAttribute('data-line-guard-pass')) return;
      if (vercelCustomEventsConfigured) track('line_contact_click', { page_path: pathname });
      if (googleAllowed) sendGoogleEvent('line_contact_click', pathname);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [allowed, googleAllowed, pathname]);

  if (!allowed) return null;
  return <>
    <Analytics beforeSend={(event) => analyticsAllowed() ? event : null} />
    <SpeedInsights route={pathname} beforeSend={(event) => analyticsAllowed() ? { ...event, url: event.url.split(/[?#]/)[0] } : null} />
  </>;
}
