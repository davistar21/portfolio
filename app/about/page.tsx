import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import { shareMeta } from "@/lib/site";
import { Database } from "@/types/supabase";
import AboutView from "@/components/about/AboutView";

type Bio = Database["public"]["Tables"]["bio"]["Row"];
type Experience = Database["public"]["Tables"]["experience"]["Row"];
type Education = Database["public"]["Tables"]["education"]["Row"];

const description =
  "About Eyitayo Obembe, software engineer: background, timeline of work, volunteering and hackathon wins, and the tools he builds with.";

export const metadata: Metadata = {
  title: "About",
  description,
  alternates: { canonical: "/about" },
  ...shareMeta({
    path: "/about",
    title: "About | Eyitayo Obembe",
    description,
    alt: "About Eyitayo Obembe",
  }),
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
