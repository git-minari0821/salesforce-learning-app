import type { Metadata } from "next";
import { APP_NAME } from "@/lib/brand";

export { APP_NAME };
export const APP_DESCRIPTION =
  "オリジナル問題、模試、復習、学習分析でSalesforce・AWS認定資格の学習を支援する非公式サービスです。";
export const DEFAULT_APP_URL = "https://salesforce-learning-app.vercel.app";
export const PUBLIC_SITEMAP_PATHS = [
  ["/", "daily", 1],
  ["/certifications", "daily", 0.9],
  ["/pricing", "monthly", 0.7],
  ["/beta", "monthly", 0.6],
  ["/contact", "monthly", 0.5],
  ["/cookies", "yearly", 0.3],
  ["/terms", "yearly", 0.3],
  ["/privacy", "yearly", 0.3],
  ["/legal", "yearly", 0.3],
] as const;

export function getAppUrl() {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  try {
    return new URL(configured || DEFAULT_APP_URL);
  } catch {
    return new URL(DEFAULT_APP_URL);
  }
}

export function absoluteUrl(path = "/") {
  return new URL(path, getAppUrl()).toString();
}

export function createPublicMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const canonical = absoluteUrl(path);
  return {
    title,
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      locale: "ja_JP",
      siteName: APP_NAME,
      title,
      description,
      url: canonical,
      images: [
        {
          url: absoluteUrl("/opengraph-image"),
          width: 1200,
          height: 630,
          alt: `${APP_NAME} - Salesforce資格対策`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteUrl("/opengraph-image")],
    },
  };
}

export const privatePageMetadata: Metadata = {
  robots: { index: false, follow: false, noarchive: true },
};

export function safeJsonLd(data: Record<string, unknown>) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function breadcrumbJsonLd(
  items: readonly { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
