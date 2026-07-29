export function initializeAnalytics() {
  return typeof window !== "undefined" && typeof window.gtag === "function";
}
