import { CONSENT_KEY, CONSENT_EVENT, allowsAnalytics } from './analyticsConsent';
let sessionChoice: boolean | undefined;
let sessionReviewed = false;

export function currentAnalyticsChoice(): boolean {
  if (sessionReviewed) return true;
  try { return JSON.parse(localStorage.getItem(CONSENT_KEY) ?? 'null')?.version === 2; } catch { return false; }
}
export function analyticsAllowed(): boolean {
  if (sessionChoice !== undefined) return sessionChoice;
  try { return allowsAnalytics(localStorage.getItem(CONSENT_KEY)); } catch { return false; }
}

export function saveAnalyticsChoice(analytics: boolean): void {
  sessionChoice = analytics;
  sessionReviewed = true;
  try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics, functional: true, version: 2 })); } catch { /* Session choice still applies when storage is unavailable. */ }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function subscribeConsent(notify: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === CONSENT_KEY || event.key === null) { sessionChoice = undefined; sessionReviewed = false; notify(); }
  };
  window.addEventListener(CONSENT_EVENT, notify);
  window.addEventListener('storage', onStorage);
  return () => { window.removeEventListener(CONSENT_EVENT, notify); window.removeEventListener('storage', onStorage); };
}
