const APP_ORIGIN = "https://app.local";

export function safeCallbackUrl(
  value: string | string[] | undefined,
  fallback = "/dashboard",
) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//")
  ) {
    return fallback;
  }
  if (/[\u0000-\u001f\\]/.test(value)) return fallback;

  try {
    const url = new URL(value, APP_ORIGIN);
    if (url.origin !== APP_ORIGIN) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
