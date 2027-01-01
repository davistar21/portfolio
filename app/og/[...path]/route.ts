// Share images at clean addresses with no query string, which link crawlers handle best:
// /og/home.png, /og/about.png, /og/projects/meridian.png. Drawn by /api/og.
import { GET as draw } from "@/app/api/og/route";

export const runtime = "nodejs";

export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const name = (await params).path.join("/");
  if (!name.endsWith(".png")) return new Response("Not found", { status: 404 });
  const page = name.slice(0, -4);
  const url = new URL("/api/og", req.url);
  url.searchParams.set("path", page === "home" ? "/" : `/${page}`);
  return draw(new Request(url));
}
