import { supabase } from "@/lib/supabase";
import { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date().toISOString();

  // 1. Static routes
  const staticRoutes: MetadataRoute.Sitemap = [
    { path: "", priority: 1 },
    { path: "/about", priority: 0.9 },
    { path: "/projects", priority: 0.9 },
    { path: "/writing", priority: 0.8 },
  ].map(({ path, priority }) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority,
  }));

  // 2. Published posts
  const { data: posts } = await supabase
    .from("blog_posts")
    .select("slug, published_at, updated_at")
    .eq("is_active", true)
    .not("published_at", "is", null);

  const postRoutes: MetadataRoute.Sitemap = (posts ?? [])
    .filter((post) => post.slug)
    .map((post) => ({
      url: `${SITE_URL}/writing/${post.slug}`,
      lastModified: post.updated_at || post.published_at || now,
      changeFrequency: "monthly",
      priority: 0.7,
    }));

  // 3. All projects
  const { data: projects } = await supabase
    .from("projects")
    .select("slug, updated_at, created_at");

  const projectRoutes: MetadataRoute.Sitemap = (projects ?? [])
    .filter((project) => project.slug)
    .map((project) => ({
      url: `${SITE_URL}/projects/${project.slug}`,
      lastModified: project.updated_at || project.created_at || now,
      changeFrequency: "monthly",
      priority: 0.7,
    }));

  return [...staticRoutes, ...projectRoutes, ...postRoutes];
}
