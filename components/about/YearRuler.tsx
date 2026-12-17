"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Database } from "@/types/supabase";
import { cn } from "@/lib/utils";

type Experience = Database["public"]["Tables"]["experience"]["Row"];

const TYPE_LABEL: Record<Experience["type"], string> = {
  job: "Work",
  volunteering: "Volunteer",
  achievement: "Win",
};

const yearOf = (d: string) => new Date(d).getFullYear();
const monthOf = (d: string) =>
  new Date(d).toLocaleDateString("en-GB", { month: "short" });

/**
 * Experience grouped by the year it started. Tap a year, or drag along the
 * ruler, to see that year's entries.
 */
export default function YearRuler({ items }: { items: Experience[] }) {
  const reduce = useReducedMotion();
  const byYear = useMemo(() => {
    const map = new Map<number, Experience[]>();
    for (const it of items) {
      const y = yearOf(it.start_date);
      map.set(y, [...(map.get(y) ?? []), it]);
    }
    for (const list of map.values())
      list.sort((a, b) => +new Date(b.start_date) - +new Date(a.start_date));
    return map;
  }, [items]);

  const years = useMemo(() => {
    if (byYear.size === 0) return [];
    const ys = [...byYear.keys()];
    const out: number[] = [];
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) out.push(y);
    return out;
  }, [byYear]);

  const [year, setYear] = useState<number | null>(years.at(-1) ?? null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  if (years.length === 0 || year === null) return null;

  const pickFromPointer = (clientX: number) => {
    const el = rulerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const i = Math.min(
      years.length - 1,
      Math.max(0, Math.floor(((clientX - r.left) / r.width) * years.length)),
    );
    if (years[i] !== year) setYear(years[i]);
  };

  const list = byYear.get(year) ?? [];

  return (
    <div>
      <div
        ref={rulerRef}
        role="tablist"
        aria-label="Years"
        className="relative flex gap-3.5 rounded-xl border bg-card px-3 pb-2.5 pt-3.5 touch-pan-y select-none"
        onPointerDown={(e) => {
          dragging.current = true;
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          pickFromPointer(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && pickFromPointer(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        {years.map((y, yi) => {
          const active = y === year;
          const count = byYear.get(y)?.length ?? 0;
          return (
            <button
              key={y}
              role="tab"
              aria-selected={active}
              onClick={() => setYear(y)}
              className="relative flex flex-1 flex-col gap-2 text-left outline-none"
            >
              {active && (
                <motion.span
                  layoutId="year-ruler-active"
                  className="absolute -inset-x-1.5 -inset-y-2 rounded-lg border border-foreground/35"
                  transition={{ type: "spring", stiffness: 400, damping: 34 }}
                />
              )}
              <span className="flex h-4 items-end justify-between" aria-hidden="true">
                {Array.from({ length: 12 }).map((_, i) => (
                  <motion.span
                    key={i}
                    initial={reduce ? false : { scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.15 + (yi * 12 + i) * 0.012, duration: 0.3 }}
                    style={{ originY: 1 }}
                    className={cn(
                      "w-px",
                      i === 0 ? "h-4" : "h-2.5",
                      active ? "bg-foreground" : "bg-input",
                    )}
                  />
                ))}
              </span>
              <span className="flex justify-between text-[13px]">
                <span className={cn(active ? "font-extrabold text-foreground" : "font-semibold text-muted-foreground")}>
                  {y}
                </span>
                <span className="text-muted-foreground/70">{count}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 min-h-24">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={year}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
          >
            <p className="text-[13px] text-muted-foreground">
              {year} · {list.length} {list.length === 1 ? "entry" : "entries"}
            </p>
            {list.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">Nothing recorded for this year.</p>
            ) : (
              <motion.ul
                initial="hidden"
                animate="shown"
                variants={{ shown: { transition: { staggerChildren: reduce ? 0 : 0.05 } } }}
              >
                {list.map((it) => (
                  <motion.li
                    key={it.id}
                    variants={{
                      hidden: reduce ? { opacity: 0 } : { opacity: 0, x: 14 },
                      shown: { opacity: 1, x: 0 },
                    }}
                    className="flex gap-3.5 border-b py-3"
                  >
                    <span className="w-12 shrink-0 pt-0.5 text-[13px] text-muted-foreground/80">
                      {monthOf(it.start_date)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug">{it.title}</span>
                      {it.organization_url ? (
                        <a
                          href={it.organization_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-quiet block text-sm text-muted-foreground"
                        >
                          {it.organization}
                        </a>
                      ) : (
                        <span className="block text-sm text-muted-foreground">{it.organization}</span>
                      )}
                    </span>
                    <span className="h-[22px] shrink-0 self-start rounded-full border border-input px-2 text-[11px] uppercase leading-[20px] tracking-wider text-muted-foreground">
                      {TYPE_LABEL[it.type]}
                    </span>
                  </motion.li>
                ))}
              </motion.ul>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
