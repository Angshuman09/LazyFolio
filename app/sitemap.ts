import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/seo";
import { getPortfolioUrl } from "@/lib/utils/public-url";

export const revalidate = 3600; // Refresh sitemap at most once per hour

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/templates`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  // Include public portfolio subdomains and their published internal articles.
  // Wrapped in try/catch so static builds never fail if the DB is unreachable.
  try {
    const profiles = await prisma.profile.findMany({
      where: { username: { not: null } },
      select: {
        username: true,
        updatedAt: true,
        blogs: {
          where: {
            type: "INTERNAL",
            isPublished: true,
            isEnabled: true,
            slug: { not: null },
          },
          select: {
            slug: true,
            updatedAt: true,
          },
        },
      },
      take: 5000,
    });

    const portfolioRoutes: MetadataRoute.Sitemap = [];

    for (const profile of profiles) {
      if (!profile.username) continue;

      portfolioRoutes.push({
        url: getPortfolioUrl(profile.username, "/", siteUrl),
        lastModified: profile.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      });

      for (const blog of profile.blogs) {
        if (!blog.slug) continue;
        portfolioRoutes.push({
          url: getPortfolioUrl(profile.username, `/blogs/${blog.slug}`, siteUrl),
          lastModified: blog.updatedAt,
          changeFrequency: "monthly",
          priority: 0.7,
        });
      }
    }

    return [...staticRoutes, ...portfolioRoutes];
  } catch (error) {
    console.error("[sitemap] Failed to load dynamic portfolio routes:", error);
    return staticRoutes;
  }
}
