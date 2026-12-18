import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

// First-party analytics sink. The browser sends page views, time-on-page and
// clicks; this adds country/device from request headers and writes with the
// service-role key (the tables are closed to the public). IPs are never stored.
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EVENT_NAME = /^[a-z0-9_]{1,40}$/;
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|vercel|monitor|curl|wget|python|axios|node-fetch|facebookexternalhit|embedly|whatsapp|telegram/i;
const SKIP_PATH = /^\/(admin|api|u\/|private)/;

let client: SupabaseClient | null = null;
function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

const ok = () => new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });

function cleanPath(p: unknown) {
  if (typeof p !== "string" || !p.startsWith("/")) return null;
  const path = p.split(/[?#]/)[0].slice(0, 200) || "/";
  return SKIP_PATH.test(path) ? null : path;
}

function cleanText(v: unknown, max: number) {
  if (typeof v !== "string") return null;
  const t = v.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
  return t || null;
}

function referrerHost(ref: unknown, ownHost: string | null) {
  if (typeof ref !== "string" || !ref) return null;
  try {
    const host = new URL(ref).hostname.replace(/^www\./, "").replace(/^(l|lm|m)\./, "");
    if (!host || (ownHost && host === ownHost.replace(/^www\./, ""))) return null;
    // Group the common ones under one readable name
    if (/(^|\.)linkedin\.com$|^lnkd\.in$/.test(host)) return "LinkedIn";
    if (/(^|\.)(twitter|x)\.com$|^t\.co$/.test(host)) return "X (Twitter)";
    if (/(^|\.)google\./.test(host)) return "Google";
    if (/(^|\.)github\.com$/.test(host)) return "GitHub";
    if (/(^|\.)facebook\.com$/.test(host)) return "Facebook";
    if (/(^|\.)instagram\.com$/.test(host)) return "Instagram";
    if (/(^|\.)bing\.com$/.test(host)) return "Bing";
    if (/(^|\.)duckduckgo\.com$/.test(host)) return "DuckDuckGo";
    if (/(^|\.)(chatgpt|openai)\.com$/.test(host)) return "ChatGPT";
    return host.slice(0, 100);
  } catch {
    return null;
  }
}

function device(ua: string) {
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return "tablet";
  if (/Mobi|iPhone|iPod|Android|BlackBerry|Opera Mini|IEMobile/i.test(ua)) return "mobile";
  return "desktop";
}

function browser(ua: string) {
  if (/Edg\//.test(ua)) return "Edge";
  if (/OPR\/|Opera/.test(ua)) return "Opera";
  if (/SamsungBrowser/.test(ua)) return "Samsung Internet";
  if (/Firefox|FxiOS/.test(ua)) return "Firefox";
  if (/CriOS|Chrome/.test(ua)) return "Chrome";
  if (/Safari/.test(ua)) return "Safari";
  return "Other";
}

function os(ua: string) {
  if (/Windows/.test(ua)) return "Windows";
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Android/.test(ua)) return "Android";
  if (/Mac OS X|Macintosh/.test(ua)) return "macOS";
  if (/CrOS/.test(ua)) return "ChromeOS";
  if (/Linux/.test(ua)) return "Linux";
  return "Other";
}

export async function POST(req: NextRequest) {
  const ua = req.headers.get("user-agent") || "";
  if (!ua || BOT.test(ua)) return ok();

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 2000) return ok();
    body = JSON.parse(raw);
  } catch {
    return ok();
  }

  const supabase = db();
  if (!supabase) return ok();

  const country = (req.headers.get("x-vercel-ip-country") || "").toUpperCase().slice(0, 2) || null;
  let city: string | null = null;
  try {
    city = cleanText(decodeURIComponent(req.headers.get("x-vercel-ip-city") || ""), 80);
  } catch {}

  const t = body.t;
  try {
    if (t === "dur") {
      if (typeof body.id !== "string" || !UUID.test(body.id)) return ok();
      const ms = Math.round(Number(body.ms));
      if (!Number.isFinite(ms) || ms <= 0) return ok();
      const { error } = await supabase
        .from("site_page_views")
        .update({ duration_ms: Math.min(ms, 1_800_000) })
        .eq("id", body.id);
      if (error) console.warn("Analytics duration update failed:", error.code);
      return ok();
    }

    const v = body.v, s = body.s;
    if (typeof v !== "string" || !UUID.test(v) || typeof s !== "string" || !UUID.test(s)) return ok();

    if (t === "pv") {
      const path = cleanPath(body.p);
      if (!path || typeof body.id !== "string" || !UUID.test(body.id)) return ok();
      const source = cleanText(body.src, 60) || referrerHost(body.r, req.headers.get("host"));
      const { error } = await supabase.from("site_page_views").insert({
        id: body.id,
        visitor_id: v,
        session_id: s,
        path,
        referrer: source,
        country,
        city,
        device: device(ua),
        browser: browser(ua),
        os: os(ua),
      });
      if (error) console.warn("Analytics page view insert failed:", error.code);
    } else if (t === "ev") {
      const name = typeof body.n === "string" ? body.n : "";
      if (!EVENT_NAME.test(name)) return ok();
      const { error } = await supabase.from("site_events").insert({
        visitor_id: v,
        session_id: s,
        name,
        label: cleanText(body.l, 120),
        path: cleanPath(body.p),
        country,
      });
      if (error) console.warn("Analytics event insert failed:", error.code);
    }
  } catch (err) {
    console.warn("Analytics write failed:", err instanceof Error ? err.message : "unknown");
  }
  return ok();
}
