"use client";

// The 404 game: a bug wanders the box; catch it three times and it "fixes" the page
// by sending you to one of the real projects.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bug } from "lucide-react";
import { track } from "@/lib/analytics";

type Project = { slug: string; title: string };

const CATCHES = 3;
const BUG = 48; // button size in px, also the tap target
const STEP_MS = 950; // how often it wanders on its own

export default function BugHunt({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, angle: 0 });
  const [caught, setCaught] = useState(0);
  const [squish, setSquish] = useState(false);
  const [target, setTarget] = useState<Project | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // Move to a random spot, turning to face the way it goes.
  const wander = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const maxX = el.clientWidth - BUG;
    const maxY = el.clientHeight - BUG;
    setPos((p) => {
      const x = Math.round(Math.random() * maxX);
      const y = Math.round(Math.random() * maxY);
      const angle = (Math.atan2(y - p.y, x - p.x) * 180) / Math.PI + 90;
      return { x, y, angle };
    });
  }, []);

  useEffect(() => {
    wander();
    if (reduced || target) return;
    const id = window.setInterval(wander, STEP_MS);
    return () => window.clearInterval(id);
  }, [wander, reduced, target]);

  const catchIt = () => {
    if (target) return;
    const n = caught + 1;
    setCaught(n);
    setSquish(true);
    window.setTimeout(() => setSquish(false), 160);
    if (n < CATCHES) {
      wander();
      return;
    }
    const pick = projects.length ? projects[Math.floor(Math.random() * projects.length)] : null;
    if (!pick) {
      setTarget({ slug: "", title: "the homepage" });
      window.setTimeout(() => router.push("/"), 1600);
      return;
    }
    setTarget(pick);
    track("bug_caught", pick.title);
    window.setTimeout(() => router.push(`/projects/${pick.slug}`), 1600);
  };

  const status = target
    ? `Fixed. Taking you to ${target.title}…`
    : caught === 0
      ? "Catch the bug three times."
      : `Caught ${caught} of ${CATCHES}.`;

  return (
    <div className="mx-auto max-w-xl px-4 py-14">
      <h1 className="text-4xl font-bold tracking-tight text-balance md:text-5xl">
        This page doesn&apos;t exist.
      </h1>
      <p className="mt-4 text-lg text-muted-foreground text-pretty">
        A bug got to it first. Catch the bug and it&apos;ll take you to one of my projects
        instead.
      </p>

      <div
        ref={box}
        className="relative mt-8 h-72 overflow-hidden rounded-xl border border-border bg-card md:h-80"
      >
        {!target && (
          <button
            type="button"
            onClick={catchIt}
            aria-label={`Catch the bug, ${CATCHES - caught} to go`}
            className="absolute left-0 top-0 flex cursor-pointer items-center justify-center rounded-full text-foreground outline-none focus-visible:ring-2 focus-visible:ring-foreground"
            style={{
              width: BUG,
              height: BUG,
              transform: `translate(${pos.x}px, ${pos.y}px)`,
              transition: reduced ? "none" : `transform ${STEP_MS - 150}ms cubic-bezier(.45,.05,.35,1)`,
            }}
          >
            <Bug
              aria-hidden="true"
              className="h-7 w-7"
              style={{
                transform: `rotate(${pos.angle}deg) scale(${squish ? 0.6 : 1})`,
                transition: reduced ? "none" : "transform 160ms ease-out",
              }}
            />
          </button>
        )}
        {target && (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
            {target.slug ? (
              <Link href={`/projects/${target.slug}`} className="text-xl font-semibold underline underline-offset-4">
                {target.title}
              </Link>
            ) : (
              <Link href="/" className="text-xl font-semibold underline underline-offset-4">
                Home
              </Link>
            )}
          </div>
        )}
      </div>

      <p className="mt-4 font-medium tabular-nums" aria-live="polite">
        {status}
      </p>

      <p className="mt-10 text-muted-foreground">
        Not in the mood?{" "}
        <Link href="/" className="text-foreground underline underline-offset-4">
          Go home
        </Link>{" "}
        or{" "}
        <Link href="/projects" className="text-foreground underline underline-offset-4">
          see all projects
        </Link>
        .
      </p>
    </div>
  );
}
