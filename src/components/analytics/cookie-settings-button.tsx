"use client";

import { openAnalyticsConsentSettings } from "@/lib/analytics";

export function CookieSettingsButton() {
  return (
    <button
      className="min-h-11 rounded text-left text-blue-700 hover:underline focus-visible:outline-2"
      onClick={openAnalyticsConsentSettings}
      type="button"
    >
      Cookie設定
    </button>
  );
}
