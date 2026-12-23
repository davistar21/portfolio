import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

export type NavItem = { href: string; title: string };

// Previous and next links at the end of a project or post, in the same order as its list page.
export default function PrevNextNav({
  prev,
  next,
  label,
}: {
  prev: NavItem | null;
  next: NavItem | null;
  label: string;
}) {
  if (!prev && !next) return null;
  return (
    <nav aria-label={label} className="mt-16 grid grid-cols-2 gap-3 border-t border-border pt-8">
      {prev ? (
        <Link
          href={prev.href}
          className="group flex items-center gap-2 rounded-xl border border-border bg-card p-3 sm:gap-3 sm:p-4 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-sm text-muted-foreground">Previous</span>
            <span className="block break-words font-semibold">{prev.title}</span>
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link
          href={next.href}
          className="group flex items-center justify-end gap-2 rounded-xl border border-border bg-card p-3 sm:gap-3 sm:p-4 text-right transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="min-w-0">
            <span className="block text-sm text-muted-foreground">Next</span>
            <span className="block break-words font-semibold">{next.title}</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}

// The items either side of `slug` in an ordered list.
export function neighbours<T extends { slug: string | null; title: string }>(
  list: T[],
  slug: string,
  base: string,
): { prev: NavItem | null; next: NavItem | null } {
  const items = list.filter((x) => x.slug);
  const i = items.findIndex((x) => x.slug === slug);
  if (i === -1) return { prev: null, next: null };
  const at = (j: number) =>
    items[j] ? { href: `${base}/${items[j].slug}`, title: items[j].title } : null;
  return { prev: at(i - 1), next: at(i + 1) };
}
