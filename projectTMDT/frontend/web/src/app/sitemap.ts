import type { MetadataRoute } from "next";
import { CATALOG_SKUS, PLANS } from "@/lib/mock-data";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, priority: 1.0, changeFrequency: "weekly" },
    { url: `${siteUrl}/danh-muc`, priority: 0.9, changeFrequency: "weekly" },
    { url: `${siteUrl}/trac-nghiem`, priority: 0.9, changeFrequency: "monthly" },
  ];

  const planPages: MetadataRoute.Sitemap = PLANS.map((p) => ({
    url: `${siteUrl}/goi/${p.slug}`,
    priority: 0.9,
    changeFrequency: "weekly",
  }));

  const skuPages: MetadataRoute.Sitemap = CATALOG_SKUS.map((s) => ({
    url: `${siteUrl}/san-pham/${s.slug}`,
    priority: 0.7,
    changeFrequency: "weekly",
  }));

  return [...staticPages, ...planPages, ...skuPages];
}
