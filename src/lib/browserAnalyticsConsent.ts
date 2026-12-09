import { CONSENT_KEY, CONSENT_EVENT, allowsAnalytics } from './analyticsConsent';
let sessionChoice: boolean | undefined;
export function analyticsAllowed(): boolean {
  if (sessionChoice !== undefined) return sessionChoice;
  try { return allowsAnalytics(localStorage.getItem(CONSENT_KEY)); } catch { return false; }
}

export function saveAnalyticsChoice(analytics: boolean): void {
  sessionChoice = analytics;
  try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics, functional: true })); } catch { /* Session choice still applies when storage is unavailable. */ }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function subscribeConsent(notify: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === CONSENT_KEY || event.key === null) { sessionChoice = undefined; notify(); }
  };
  window.addEventListener(CONSENT_EVENT, notify);
  window.addEventListener('storage', onStorage);
  return () => { window.removeEventListener(CONSENT_EVENT, notify); window.removeEventListener('storage', onStorage); };
}
