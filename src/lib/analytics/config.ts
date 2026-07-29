const GA_ID_PATTERN = /^G-[A-Z0-9]+$/;
const CLARITY_ID_PATTERN = /^[a-z0-9]+$/i;

export function getAnalyticsConfig() {
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  const clarityProjectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim();
  const environment =
    process.env.NEXT_PUBLIC_ANALYTICS_ENVIRONMENT?.trim() ?? "disabled";
  const enabled = process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true";

  return {
    enabled,
    environment,
    gaMeasurementId: GA_ID_PATTERN.test(gaMeasurementId ?? "")
      ? gaMeasurementId
      : undefined,
    clarityProjectId: CLARITY_ID_PATTERN.test(clarityProjectId ?? "")
      ? clarityProjectId
      : undefined,
    searchConsoleConfigured: Boolean(
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim(),
    ),
  };
}

export function isProductionAnalyticsEnvironment(
  origin?: string,
  config = getAnalyticsConfig(),
) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!config.enabled || config.environment !== "production" || !appUrl) {
    return false;
  }
  try {
    return origin === new URL(appUrl).origin;
  } catch {
    return false;
  }
}

export function isAnalyticsConfigured() {
  const config = getAnalyticsConfig();
  return Boolean(config.gaMeasurementId || config.clarityProjectId);
}
