import { ANALYTICS_EVENTS } from "./types";
import type { AnalyticsEventName, AnalyticsParameter } from "./types";

const allowedEvents = new Set<string>(ANALYTICS_EVENTS);
const allowedParameters = new Set<AnalyticsParameter>([
  "certification_slug",
  "practice_mode",
  "question_count",
  "result_bucket",
  "source_page",
]);

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

export function sanitizeAnalyticsParameters(
  parameters: Record<string, unknown> = {},
) {
  return Object.fromEntries(
    Object.entries(parameters)
      .filter(([key]) => allowedParameters.has(key as AnalyticsParameter))
      .map(([key, value]) => [
        key,
        typeof value === "string"
          ? value.slice(0, 100)
          : typeof value === "number" || typeof value === "boolean"
            ? value
            : undefined,
      ])
      .filter(([, value]) => value !== undefined),
  );
}

export function trackEvent(
  name: AnalyticsEventName,
  parameters: Record<string, unknown> = {},
) {
  if (typeof window === "undefined" || !allowedEvents.has(name)) return;
  window.gtag?.("event", name, sanitizeAnalyticsParameters(parameters));
}

export function trackPageView(path: string) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", "page_view", {
    page_path: path.split("?")[0]?.slice(0, 200) || "/",
  });
}
