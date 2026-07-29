import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: [
        "/",
        "/pricing",
        "/beta",
        "/contact",
        "/cookies",
        "/terms",
        "/privacy",
        "/legal",
        "/certifications",
      ],
      disallow: [
        "/api/",
        "/admin/",
        "/account/",
        "/dashboard",
        "/practice/",
        "/mock-exams/",
        "/history",
        "/review",
        "/favorites",
        "/login",
        "/checkout/",
      ],
    },
    host: absoluteUrl("/"),
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
