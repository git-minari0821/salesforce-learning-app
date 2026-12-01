import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/layout/site-header";
import { ToastProvider } from "@/components/ui/toast";
import { SiteFooter } from "@/components/marketing/site-footer";
import { AnalyticsManager } from "@/components/analytics/analytics-manager";
import { CookieConsent } from "@/components/analytics/cookie-consent";
import {
  APP_DESCRIPTION,
  APP_NAME,
  APP_TAGLINE,
  getAppUrl,
  safeJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: getAppUrl(),
  title: {
    default: `${APP_NAME} | ${APP_TAGLINE}`,
    template: `%s | ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  authors: [{ name: APP_NAME }],
  creator: APP_NAME,
  publisher: APP_NAME,
  category: "education",
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/apple-icon",
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  openGraph: {
    type: "website",
    locale: "ja_JP",
    siteName: APP_NAME,
    title: `${APP_NAME} | ${APP_TAGLINE}`,
    description: APP_DESCRIPTION,
    url: "/",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: `${APP_NAME} - ${APP_TAGLINE}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${APP_NAME} | ${APP_TAGLINE}`,
    description: APP_DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a
          className="fixed top-2 left-2 z-[100] -translate-y-20 rounded bg-white px-4 py-3 font-semibold shadow focus:translate-y-0"
          href="#main-content"
        >
          本文へ移動
        </a>
        <header className="border-b bg-white/90 backdrop-blur">
          <SiteHeader />
        </header>
        <ToastProvider>
          <div className="contents" id="main-content" tabIndex={-1}>
            {children}
          </div>
        </ToastProvider>
        <SiteFooter />
        <CookieConsent />
        <AnalyticsManager />
        <script
          dangerouslySetInnerHTML={{
            __html: safeJsonLd({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  name: APP_NAME,
                  url: getAppUrl().toString(),
                  description: APP_DESCRIPTION,
                  inLanguage: "ja",
                },
                {
                  "@type": "SoftwareApplication",
                  name: APP_NAME,
                  applicationCategory: "EducationalApplication",
                  operatingSystem: "Web",
                  description: APP_DESCRIPTION,
                  offers: {
                    "@type": "Offer",
                    price: "0",
                    priceCurrency: "JPY",
                    description:
                      "現在は課金制御を無効化した公開準備中の無料提供です。",
                  },
                },
              ],
            }),
          }}
          type="application/ld+json"
        />
      </body>
    </html>
  );
}
