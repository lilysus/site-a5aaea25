// The site's event record: one helper every report goes through
// (.shipsite/plan/owner-accounts.md, "Events"). Anonymous counts only — this
// site runs aggregate analytics, so no sid is sent and nothing is kept in the
// browser (no cookie, no sessionStorage, no localStorage). Task events share
// an in-memory attempt id generated for this page load; a later start carries
// props.retry.
//
// Each event is reported at the moment it happens, never on page load, three
// ways: pushed to window.__shipsiteEvents (preview and production), forwarded
// to every analytics platform the page has loaded (tags come from
// lib/site-config.json "analyticsTags"; none are configured yet, so the site
// loads no platform and this stays a no-op), and POSTed to
// /api/_site/events, which the Worker keeps in its shipsite_events table.
//
// purchase / refund / checkout_started / checkout_completed are written only
// by the Worker's payment code (ids "evs_..."); the browser never sends them
// and the route refuses them. checkout, purchase and first_paid_use have no
// moment on this site yet (free-first launch, no buy control) and export has
// no download yet; the names stay here so the first such moment reports.

export type SiteEventName =
  | "page_view"
  | "task_start"
  | "task_complete"
  | "task_error"
  | "export"
  | "price_view"
  | "tool_job";

type EventProps = Record<string, string | number | boolean>;

declare global {
  interface Window {
    __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
  }
}

// One attempt id per page load, kept only in memory.
const attemptBytes = new Uint8Array(8);
crypto.getRandomValues(attemptBytes);
const attemptId = Array.from(attemptBytes, (b) => b.toString(16).padStart(2, "0")).join("");
let taskStarted = false;
let attemptRetry = false;

let pageViewSent = false;

function report(name: SiteEventName, path: string, props: EventProps): void {
  const at = new Date().toISOString();
  try {
    (window.__shipsiteEvents ??= []).push({ name, path, at });
  } catch {
    /* the record must never break the page */
  }
  const w = window as unknown as {
    gtag?: (...args: unknown[]) => void;
    plausible?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  };
  try {
    // Only the platforms the page actually loaded answer here; with no
    // analyticsTags configured, none exist.
    w.gtag?.("event", name, { ...props });
    w.plausible?.(name, { props: { ...props } });
    w.clarity?.("event", name);
    w.clarity?.("set", "funnel_step", name);
  } catch {
    /* a half-loaded platform must not break the page */
  }
  try {
    const body = JSON.stringify({ name, path, props });
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon?.("/api/_site/events", blob)) return;
    void fetch("/api/_site/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    })
      .then((r) => r.body?.cancel())
      .catch(() => {});
  } catch {
    /* the record must never break the page */
  }
}

export function track(name: SiteEventName, props: EventProps = {}): void {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  const full: EventProps = { ...props };
  if (name === "task_start") {
    full.attempt_id = attemptId;
    if (taskStarted) full.retry = true;
    attemptRetry = taskStarted;
    taskStarted = true;
  } else if (name === "task_complete" || name === "task_error") {
    full.attempt_id = attemptId;
    if (attemptRetry) full.retry = true;
  }
  report(name, path, full);
}

// page_view, once per page view, the moment the page is seen. entrance marks
// the page that opened the visit: the referrer is empty or another host and
// this was not a reload. Nothing is kept in the browser for it.
export function trackPageView(): void {
  if (pageViewSent || typeof window === "undefined") return;
  pageViewSent = true;
  let entrance = false;
  try {
    const nav = performance.getEntriesByType("navigation")[0] as { type?: string } | undefined;
    const ref = document.referrer;
    const external = !ref || new URL(ref).host !== window.location.host;
    entrance = external && nav?.type !== "reload";
  } catch {
    /* keep the event, without the flag */
  }
  track("page_view", entrance ? { entrance: true } : {});
}
