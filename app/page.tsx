import HomeView, { type HomeData } from "@/components/home/HomeView";
import { supabase } from "@/lib/supabase";
import { previewFromMarkdown } from "@/lib/plainText";
import { Database } from "@/types/supabase";

export const revalidate = 60; // ISR: Revalidate every 60 seconds

type Bio = Database["public"]["Tables"]["bio"]["Row"];
type Project = Database["public"]["Tables"]["projects"]["Row"];

async function getHomeData(): Promise<HomeData> {
  const [bioRes, projRes] = await Promise.all([
    supabase.from("bio").select("*").maybeSingle(),
    supabase
      .from("projects")
      .select("*")
      .eq("is_featured", true)
      .order("order_index", { ascending: true }),
  ]);

  if (bioRes.error) console.error("Bio fetch error:", bioRes.error);
  if (projRes.error) console.error("Featured projects fetch error:", projRes.error);

  const bio = bioRes.data as Bio | null;
  const projects = (projRes.data as Project[] | null) ?? [];

  return {
    name: bio?.name ?? "Eyitayo Obembe",
    tagline: bio?.tagline ?? null,
    photo: bio?.profile_image_url ?? null,
    projects: projects.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug || p.id,
      preview: previewFromMarkdown(p.description),
    })),
  };
}

export default async function HomePage() {
  const data = await getHomeData();
  return <HomeView data={data} />;
}
