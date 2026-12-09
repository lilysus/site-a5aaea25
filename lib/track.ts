// The site's own analytics helper. Every funnel event the plan names goes
// through here once: it reaches the visitor-side analytics (the dataLayer and
// gtag queue components/AnalyticsTags.tsx bootstraps) and the site's own event
// record (POST /api/_site/events, kept in shipsite_events in D1), so a funnel
// step can be read afterwards. Fire-and-forget: analytics never blocks a tool.
//
// Payment-truth events (purchase, refund, checkout_started,
// checkout_completed) are never sent from a browser: the backend refuses them
// by name and the verified payment webhook writes them itself (ids evs_...).

type EventProps = Record<string, string | number | boolean | null | undefined>;

type AnalyticsWindow = {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: (...args: unknown[]) => void;
};

export function trackEvent(name: string, props: EventProps = {}): void {
  if (typeof window === "undefined") return;
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(props)) {
    if (value !== undefined && value !== null) clean[key] = value;
  }
  try {
    const win = window as unknown as AnalyticsWindow;
    win.dataLayer = win.dataLayer ?? [];
    win.dataLayer.push({ event: name, ...clean });
    win.gtag?.("event", name, clean);
    win.clarity?.("event", name);
    win.clarity?.("set", "funnel_step", name);
  } catch {
    /* the analytics push must never break the tool */
  }
  try {
    let sid = "";
    try {
      sid = window.localStorage.getItem("ct-sid") ?? "";
      if (!sid) {
        sid = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());
        window.localStorage.setItem("ct-sid", sid);
      }
    } catch {
      sid = "";
    }
    void fetch("/api/_site/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        name,
        path: window.location.pathname,
        props: clean,
        sid: sid.slice(0, 64),
      }),
    }).catch(() => {
      /* the event record is best-effort */
    });
  } catch {
    /* best-effort */
  }
}
