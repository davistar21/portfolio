import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import BugHunt from "@/components/BugHunt";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default async function NotFound() {
  // Real projects the bug can send you to.
  const { data } = await supabase.from("projects").select("slug, title").not("slug", "is", null);
  const projects = (data ?? []).filter((p): p is { slug: string; title: string } => !!p.slug && !!p.title);
  return <BugHunt projects={projects} />;
}
