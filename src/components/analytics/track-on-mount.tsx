"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";
import type { AnalyticsEventName } from "@/lib/analytics";

export function TrackOnMount({
  event,
  parameters,
}: {
  event: AnalyticsEventName;
  parameters?: Record<string, unknown>;
}) {
  useEffect(() => {
    trackEvent(event, parameters);
  }, [event, parameters]);
  return null;
}
