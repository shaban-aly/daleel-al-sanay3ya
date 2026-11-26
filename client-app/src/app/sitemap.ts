import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/features/home";
import { getSiteUrl } from "@/lib/constants";

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const { categories, technicians } = await getSitemapEntries();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/categories`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/request-technician`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/about`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/terms`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/privacy`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((category) => ({
    url: `${siteUrl}/categories/${encodeURIComponent(category.slug)}`,
    lastModified: category.created_at ? new Date(category.created_at) : undefined,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const technicianRoutes: MetadataRoute.Sitemap = technicians.map((technician) => ({
    url: `${siteUrl}/technicians/${technician.id}`,
    lastModified: technician.created_at
      ? new Date(technician.created_at)
      : undefined,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes, ...technicianRoutes];
}
