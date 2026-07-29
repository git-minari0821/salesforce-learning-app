import type { AnalyticsConsent, AnalyticsConsentChoice } from "./types";

export const ANALYTICS_CONSENT_STORAGE_KEY =
  "salesforce-learning.analytics-consent";
export const ANALYTICS_CONSENT_VERSION = 1 as const;
export const ANALYTICS_CONSENT_CHANGED_EVENT = "analytics-consent-changed";
export const ANALYTICS_CONSENT_OPEN_EVENT = "analytics-consent-open";

export function parseAnalyticsConsent(value: string | null) {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<AnalyticsConsent>;
    if (
      parsed.version !== ANALYTICS_CONSENT_VERSION ||
      !["necessary", "analytics"].includes(parsed.choice ?? "") ||
      typeof parsed.acceptedAt !== "string"
    ) {
      return null;
    }
    return parsed as AnalyticsConsent;
  } catch {
    return null;
  }
}

export function getAnalyticsConsent() {
  if (typeof window === "undefined") return null;
  return parseAnalyticsConsent(
    window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY),
  );
}

export function setAnalyticsConsent(choice: AnalyticsConsentChoice) {
  if (typeof window === "undefined") return;
  const consent: AnalyticsConsent = {
    choice,
    version: ANALYTICS_CONSENT_VERSION,
    acceptedAt: new Date().toISOString(),
  };
  window.localStorage.setItem(
    ANALYTICS_CONSENT_STORAGE_KEY,
    JSON.stringify(consent),
  );
  window.dispatchEvent(
    new CustomEvent(ANALYTICS_CONSENT_CHANGED_EVENT, { detail: consent }),
  );
}

export function clearAnalyticsConsent() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ANALYTICS_CONSENT_STORAGE_KEY);
  window.dispatchEvent(
    new CustomEvent(ANALYTICS_CONSENT_CHANGED_EVENT, { detail: null }),
  );
}

export function isAnalyticsAllowed() {
  return getAnalyticsConsent()?.choice === "analytics";
}

export function openAnalyticsConsentSettings() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(ANALYTICS_CONSENT_OPEN_EVENT));
}
