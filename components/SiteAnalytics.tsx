"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { track, trackDuration, trackPageView } from "@/lib/analytics";

/**
 * Records a page view on every route change, how long each page stayed
 * visible, and clicks on anything marked data-track="name" (plus any
 * outbound or email link). Renders nothing.
 */
export default function SiteAnalytics() {
  const pathname = usePathname();
  const current = useRef<{ id: string; visibleMs: number; since: number | null } | null>(null);

  // Page views + visible time
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const id = trackPageView(pathname);
    current.current = id
      ? { id, visibleMs: 0, since: document.visibilityState === "visible" ? Date.now() : null }
      : null;

    const flush = () => {
      const c = current.current;
      if (!c) return;
      const total = c.visibleMs + (c.since ? Date.now() - c.since : 0);
      trackDuration(c.id, total);
    };
    const onVisibility = () => {
      const c = current.current;
      if (!c) return;
      if (document.visibilityState === "hidden") {
        if (c.since) c.visibleMs += Date.now() - c.since;
        c.since = null;
        trackDuration(c.id, c.visibleMs);
      } else {
        c.since = Date.now();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      flush();
      current.current = null;
    };
  }, [pathname]);

  // Clicks
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (location.pathname.startsWith("/admin")) return;
      const target = e.target as Element | null;
      const tagged = target?.closest<HTMLElement>("[data-track]");
      if (tagged) {
        track(tagged.dataset.track!, tagged.dataset.trackLabel || tagged.textContent?.trim() || undefined);
        return;
      }
      const link = target?.closest<HTMLAnchorElement>("a[href]");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      if (href.startsWith("mailto:")) return track("email_link", href.slice(7));
      try {
        const url = new URL(link.href);
        if (url.origin !== location.origin && /^https?:$/.test(url.protocol)) {
          track("outbound", url.hostname.replace(/^www\./, "") + url.pathname.replace(/\/$/, ""));
        }
      } catch {}
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
