"use client";

import Image from "next/image";
import Link from "next/link";
import { Download } from "lucide-react";
import { Reveal, Stagger, RevealItem } from "@/components/motion/Reveal";
import { ScrollText } from "@/components/motion/ScrollMotion";

export type HomeData = {
  name: string;
  tagline: string | null;
  photo: string | null;
  projects: { id: string; title: string; slug: string; preview: string }[];
};

// Short, informal intro under the name. Edit freely.
const INTRO =
  "I mostly live on the backend: APIs, databases and the quiet bits that keep apps alive. I'll make the frontend pretty too if you ask nicely. Occasionally I win hackathons.";

export default function HomeView({ data }: { data: HomeData }) {
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="hero-band pointer-events-none absolute left-1/2 -top-14 h-[150px] w-screen -translate-x-1/2"
      />

      <div className="relative mx-auto max-w-[600px] px-4">
        <section className="pt-12 md:pt-20">
          {data.photo ? (
            <Reveal kind="scale" duration={0.8}>
              <Image
                src={data.photo}
                alt={data.name}
                width={160}
                height={160}
                priority
                className="h-20 w-20 rounded-full object-cover"
              />
            </Reveal>
          ) : null}

          <Reveal as="h1" kind="blur" delay={0.1} className="mt-5 text-[32px] md:text-4xl font-bold leading-tight tracking-[-0.04em]">
            {`${data.name.trim().split(/\s+/)[0]}.`}
          </Reveal>

          {data.tagline ? (
            <Reveal as="p" delay={0.2} className="mt-2.5 text-[17px] text-muted-foreground">
              {data.tagline}
            </Reveal>
          ) : null}

          <Reveal as="p" delay={0.3} className="mt-5 text-[15px] leading-relaxed text-muted-foreground">
            {INTRO}
          </Reveal>

          <Stagger delay={0.5} className="mt-7 flex gap-2.5">
            <RevealItem as="div" kind="up" className="flex-1 md:flex-none">
              <a
                href="/resume"
                data-track="download_cv"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-5 text-[15px] font-bold text-primary-foreground transition-transform active:scale-95"
              >
                <Download size={16} aria-hidden="true" /> Download CV
              </a>
            </RevealItem>
            <RevealItem as="div" kind="up" className="flex-1 md:flex-none">
              <a
                href="#connect"
                data-track="say_hello"
                className="flex min-h-12 items-center justify-center rounded-full border border-input px-6 text-[15px] font-semibold transition-colors hover:bg-muted"
              >
                Say hello
              </a>
            </RevealItem>
          </Stagger>
        </section>

        {data.projects.length > 0 ? (
          <section className="mt-16">
            <Reveal as="h2" className="mb-1 text-[17px] font-bold">
              Projects
            </Reveal>
            <ul>
              {data.projects.map((p, i) => (
                <li key={p.id}>
                  <Link href={`/projects/${p.slug}`} className="group block py-3.5">
                    <Reveal as="span" kind="left" delay={i * 0.05} className="block font-semibold">
                      {p.title}
                    </Reveal>
                    {p.preview ? (
                      <ScrollText
                        as="span"
                        text={p.preview}
                        className="mt-0.5 block text-[15px] leading-relaxed text-muted-foreground"
                      />
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
            <Reveal>
              <Link href="/projects" className="flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground">
                More projects →
              </Link>
            </Reveal>
          </section>
        ) : null}

        <section className="mt-10">
          <Reveal as="h2" className="mb-1 text-[17px] font-bold">
            Explore
          </Reveal>
          <Stagger className="flex flex-col text-[15px]">
            <RevealItem as="div" kind="left">
              <Link href="/about" className="link-quiet flex min-h-10 items-center">About me</Link>
            </RevealItem>
            <RevealItem as="div" kind="left">
              <Link href="/writing" className="link-quiet flex min-h-10 items-center">Writing</Link>
            </RevealItem>
          </Stagger>
        </section>
      </div>
    </div>
  );
}
