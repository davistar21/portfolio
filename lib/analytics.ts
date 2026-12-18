// Tiny first-party analytics client. Sends to /api/track.
// - visitor id: random, kept in localStorage (no cookies, nothing personal)
// - session id: random, renewed after 30 idle minutes
// Skipped entirely: on localhost (unless localStorage pf_track_dev=1), for
// browsers flagged by the admin page (pf_no_track=1), and with Do Not Track.

const VISITOR_KEY = "pf_vid";
const SESSION_KEY = "pf_sid";
const SESSION_IDLE_MS = 30 * 60 * 1000;

function uuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16),
  );
}

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function trackingEnabled() {
  if (typeof window === "undefined") return false;
  const ls = storage();
  if (ls?.getItem("pf_no_track") === "1") return false;
  if (navigator.doNotTrack === "1") return false;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (local && ls?.getItem("pf_track_dev") !== "1") return false;
  return true;
}

function visitorId() {
  const ls = storage();
  let id = ls?.getItem(VISITOR_KEY);
  if (!id) {
    id = uuid();
    ls?.setItem(VISITOR_KEY, id);
  }
  return id;
}

function sessionId() {
  const ls = storage();
  const now = Date.now();
  try {
    const saved = JSON.parse(ls?.getItem(SESSION_KEY) || "null");
    if (saved?.id && now - saved.last < SESSION_IDLE_MS) {
      ls?.setItem(SESSION_KEY, JSON.stringify({ id: saved.id, last: now }));
      return saved.id as string;
    }
  } catch {}
  const id = uuid();
  ls?.setItem(SESSION_KEY, JSON.stringify({ id, last: now }));
  return id;
}

function send(payload: Record<string, unknown>) {
  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) return;
  } catch {}
  fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
}

/** Record a page view; returns its id (used to report time on page). */
export function trackPageView(path: string): string | null {
  if (!trackingEnabled()) return null;
  const id = uuid();
  const params = new URLSearchParams(location.search);
  send({
    t: "pv",
    id,
    v: visitorId(),
    s: sessionId(),
    p: path,
    r: document.referrer || null,
    src: params.get("utm_source") || params.get("ref") || params.get("source"),
  });
  return id;
}

/** Report how long a page was actually visible. */
export function trackDuration(id: string, ms: number) {
  if (!trackingEnabled() || ms < 500) return;
  send({ t: "dur", id, ms: Math.round(ms) });
}

/** Record a click or action, e.g. track("download_cv"). Names: a-z, 0-9, _ */
export function track(name: string, label?: string) {
  if (!trackingEnabled()) return;
  send({
    t: "ev",
    v: visitorId(),
    s: sessionId(),
    n: name,
    l: label?.slice(0, 120) ?? null,
    p: location.pathname,
  });
}
