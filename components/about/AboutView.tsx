"use client";

import Image from "next/image";
import { Download } from "lucide-react";
import { Database } from "@/types/supabase";
import { Reveal, Stagger, RevealItem } from "@/components/motion/Reveal";
import YearRuler from "./YearRuler";
import { Ask } from "@/components/Ask";
import SkillsMarquee from "@/components/SkillsMarquee";

type Bio = Database["public"]["Tables"]["bio"]["Row"];
type Experience = Database["public"]["Tables"]["experience"]["Row"];
type Education = Database["public"]["Tables"]["education"]["Row"];

const ASK_SUGGESTIONS = [
  "What has he worked on?",
  "Which hackathons has he won?",
  "What is he doing right now?",
];

export default function AboutView({
  bio,
  experience,
  education,
}: {
  bio: Bio | null;
  experience: Experience[];
  education: Education[];
}) {
  return (
    <div className="mx-auto max-w-[600px] px-4 pt-10">
      <header>
        {bio?.profile_image_url ? (
          <Reveal kind="scale">
            <Image
              src={bio.profile_image_url}
              alt={bio.name}
              width={192}
              height={192}
              className="h-24 w-24 rounded-full object-cover"
            />
          </Reveal>
        ) : null}
        <Reveal as="h1" kind="blur" delay={0.08} className="mt-5 text-3xl font-bold tracking-[-0.03em]">
          About
        </Reveal>
        {bio?.description
          ? bio.description
              .split(/\n+/)
              .filter(Boolean)
              .map((para, i) => (
                <Reveal as="p" key={i} delay={0.16 + i * 0.08} className="mt-3 leading-relaxed text-muted-foreground">
                  {para}
                </Reveal>
              ))
          : null}
      </header>

      {experience.length > 0 ? (
        <section className="mt-12">
          <Reveal className="mb-4 flex items-baseline justify-between">
            <h2 className="text-[17px] font-bold">Timeline</h2>
            <span className="text-[13px] text-muted-foreground">Drag or tap a year</span>
          </Reveal>
          <Reveal delay={0.1}>
            <YearRuler items={experience} />
          </Reveal>
        </section>
      ) : null}

      {education.length > 0 ? (
        <section className="mt-10">
          <Reveal as="h2" className="mb-2 text-[17px] font-bold">
            Education
          </Reveal>
          <Stagger>
            {education.map((e) => (
              <RevealItem key={e.id} kind="left" className="py-1">
                <div className="flex justify-between gap-3">
                  <span className="font-semibold">{e.degree}</span>
                  <span className="text-[13px] text-muted-foreground">
                    {e.end_date ? new Date(e.end_date).getFullYear() : "Present"}
                  </span>
                </div>
                <div className="text-[15px] text-muted-foreground">{e.institution}</div>
              </RevealItem>
            ))}
          </Stagger>
        </section>
      ) : null}

      <Reveal kind="scale" className="mt-12">
        <Ask suggestions={ASK_SUGGESTIONS} defaultExpanded />
      </Reveal>

      <section className="mt-12">
        <Reveal as="h2" className="text-[17px] font-bold">
          Tools I reach for
        </Reveal>
        <div className="-mx-4 md:-mx-24">
          <SkillsMarquee />
        </div>
      </section>

      <Reveal kind="up">
        <a
          href="/resume"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 text-[15px] font-bold text-primary-foreground transition-transform active:scale-95"
        >
          <Download size={16} aria-hidden="true" /> Download CV
        </a>
      </Reveal>
    </div>
  );
}
