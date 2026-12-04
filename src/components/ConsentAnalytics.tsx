import { useSyncExternalStore } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { analyticsAllowed, subscribeConsent } from '@/lib/browserAnalyticsConsent';

// beforeSend checks the current choice on every event, including after an
// already-loaded vendor script survives a consent change or cross-tab update.
export default function ConsentAnalytics() {
  const allowed = useSyncExternalStore(subscribeConsent, analyticsAllowed, () => false);
  return allowed ? <Analytics beforeSend={(event) => analyticsAllowed() ? event : null} /> : null;
}
