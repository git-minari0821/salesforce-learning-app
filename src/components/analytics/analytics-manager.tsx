"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import {
  ANALYTICS_CONSENT_CHANGED_EVENT,
  getAnalyticsConfig,
  getAnalyticsConsent,
  isProductionAnalyticsEnvironment,
  trackPageView,
} from "@/lib/analytics";

const CLARITY_EXCLUDED_PREFIXES = [
  "/admin",
  "/account",
  "/contact",
  "/checkout",
];
const analyticsConfig = getAnalyticsConfig();

export function AnalyticsManager() {
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);
  const [gaReady, setGaReady] = useState(false);
  const config = analyticsConfig;
  const clarityAllowed = !CLARITY_EXCLUDED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );

  useEffect(() => {
    const update = () => {
      const nextAllowed =
        getAnalyticsConsent()?.choice === "analytics" &&
        isProductionAnalyticsEnvironment(window.location.origin, config);
      setAllowed(nextAllowed);
      if (!nextAllowed) {
        setGaReady(false);
        window.gtag?.("consent", "update", {
          analytics_storage: "denied",
        });
        window.clarity?.("consent", false);
      }
    };
    update();
    window.addEventListener(ANALYTICS_CONSENT_CHANGED_EVENT, update);
    return () =>
      window.removeEventListener(ANALYTICS_CONSENT_CHANGED_EVENT, update);
  }, [config]);

  useEffect(() => {
    if (allowed && gaReady && config.gaMeasurementId) trackPageView(pathname);
  }, [allowed, config.gaMeasurementId, gaReady, pathname]);

  useEffect(() => {
    if (allowed && config.clarityProjectId && window.clarity) {
      window.clarity(clarityAllowed ? "resume" : "pause");
    }
  }, [allowed, clarityAllowed, config.clarityProjectId]);

  if (!allowed) return null;

  return (
    <>
      {config.gaMeasurementId ? (
        <>
          <Script
            id="ga4-loader"
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.gaMeasurementId)}`}
            strategy="afterInteractive"
          />
          <Script
            id="ga4-init"
            onReady={() => setGaReady(true)}
            strategy="afterInteractive"
          >
            {`window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};window.gtag('js',new Date());window.gtag('config','${config.gaMeasurementId}',{send_page_view:false,allow_google_signals:false});`}
          </Script>
        </>
      ) : null}
      {config.clarityProjectId && clarityAllowed ? (
        <Script
          id="clarity-init"
          onReady={() => {
            window.clarity?.("consent", true);
            window.clarity?.("resume");
          }}
          strategy="lazyOnload"
        >
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script","${config.clarityProjectId}");`}
        </Script>
      ) : null}
    </>
  );
}
