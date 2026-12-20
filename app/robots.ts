import { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // /api/og stays open so X, LinkedIn and others can fetch share images.
      allow: ["/", "/api/og"],
      // Admin, API routes and short links are not pages to index.
      disallow: ["/admin", "/api/", "/u/", "/private"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
