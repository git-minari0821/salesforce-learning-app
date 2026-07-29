import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { absoluteUrl, PUBLIC_SITEMAP_PATHS } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  let certifications: {
    id: string;
    updatedAt: Date;
  }[] = [];
  try {
    certifications = await db.certification.findMany({
      where: { isPublished: true, isVisible: true },
      select: { id: true, updatedAt: true },
      orderBy: { sortOrder: "asc" },
    });
  } catch {
    // Static public routes remain available if the DB is temporarily unavailable.
  }

  return [
    ...PUBLIC_SITEMAP_PATHS.map(([path, changeFrequency, priority]) => ({
      url: absoluteUrl(path),
      lastModified: now,
      changeFrequency,
      priority,
    })),
    ...certifications.map((certification) => ({
      url: absoluteUrl(`/certifications/${certification.id}`),
      lastModified: certification.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
