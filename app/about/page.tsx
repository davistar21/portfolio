import { supabase } from "@/lib/supabase";
import { Database } from "@/types/supabase";
import AboutView from "@/components/about/AboutView";

type Bio = Database["public"]["Tables"]["bio"]["Row"];
type Experience = Database["public"]["Tables"]["experience"]["Row"];
type Education = Database["public"]["Tables"]["education"]["Row"];

export const metadata = {
  title: "About",
  description:
    "About Eyitayo Obembe, software engineer: background, timeline of work, volunteering and hackathon wins, and the tools he builds with.",
  alternates: { canonical: "/about" },
};

export const revalidate = 60;

export default async function AboutPage() {
  const [bioRes, expRes, eduRes] = await Promise.all([
    supabase.from("bio").select("*").maybeSingle(),
    supabase.from("experience").select("*").order("start_date", { ascending: false }),
    supabase.from("education").select("*").order("order_index", { ascending: true }),
  ]);
  if (bioRes.error) console.error("Bio fetch error:", bioRes.error);
  if (expRes.error) console.error("Experience fetch error:", expRes.error);
  if (eduRes.error) console.error("Education fetch error:", eduRes.error);

  return (
    <>
      <AboutView
        bio={(bioRes.data as Bio | null) ?? null}
        experience={(expRes.data as Experience[] | null) ?? []}
        education={(eduRes.data as Education[] | null) ?? []}
      />
    </>
  );
}
