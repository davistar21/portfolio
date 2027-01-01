// Share images at clean addresses with no query string:
// /og/home.png, /og/about.png, /og/projects/meridian.png. Drawn by /api/og.
// They are drawn at build time and refreshed in the background, because link
// crawlers such as X's don't wait for an image that is generated on request.
import { GET as draw } from "@/app/api/og/route";
import { SITE_URL } from "@/lib/site";
import { supabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 3600;

export async function generateStaticParams() {
  const [{ data: projects }, { data: posts }] = await Promise.all([
    supabase.from("projects").select("slug").not("slug", "is", null),
    supabase.from("blog_posts").select("slug").eq("is_active", true).not("published_at", "is", null),
  ]);
  return [
    ...["home", "about", "projects", "writing"].map((p) => [`${p}.png`]),
    ...(projects ?? []).map((p) => ["projects", `${p.slug}.png`]),
    ...(posts ?? []).map((p) => ["writing", `${p.slug}.png`]),
  ].map((path) => ({ path }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const name = (await params).path.join("/");
  if (!name.endsWith(".png")) return new Response("Not found", { status: 404 });
  const page = name.slice(0, -4);
  const url = new URL("/api/og", SITE_URL);
  url.searchParams.set("path", page === "home" ? "/" : `/${page}`);
  const image = await draw(new Request(url));
  // A complete file rather than a stream, so it is sent with its length.
  return new Response(await image.arrayBuffer(), {
    status: image.status,
    headers: { "Content-Type": image.headers.get("Content-Type") ?? "image/png" },
  });
}
