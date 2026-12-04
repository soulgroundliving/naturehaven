export const CONSENT_KEY = 'nh_cookie_consent';
export const CONSENT_EVENT = 'nh-consent-change';

export function allowsAnalytics(raw: string | null): boolean {
  try { return JSON.parse(raw ?? 'null')?.analytics === true; } catch { return false; }
}

