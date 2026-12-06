"use client";
// The site's measurement, mounted once per page: page_view on every page,
// price_view where prices stand, and the owner's analytics platforms — read
// from lib/site-config.json "analyticsTags", loaded on the production build
// only and never on a preview (owner-accounts.md, "Analytics"). Each tag
// bootstraps as ordinary code here; the owner has none configured yet, so
// nothing loads until Shipsite writes an id into the config.
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track, trackPageView } from "@/lib/measure";
import siteConfigJson from "@/lib/site-config.json";

export function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    trackPageView();
  }, [pathname]);
  return null;
}

export function PriceViewTracker() {
  useEffect(() => {
    track("price_view");
  }, []);
  return null;
}

type AnalyticsTags = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

export function AnalyticsLoader() {
  useEffect(() => {
    // Production build only: a preview never loads analytics.
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (siteConfigJson as { analyticsTags?: AnalyticsTags | null }).analyticsTags ?? {};
    const add = (src: string, attrs: Record<string, string> = {}) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [key, value] of Object.entries(attrs)) script.setAttribute(key, value);
      document.head.appendChild(script);
    };
    if (tags.ga4) {
      const w = window as typeof window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
      w.dataLayer = w.dataLayer || [];
      const gtag = (...args: unknown[]) => {
        w.dataLayer!.push(args);
      };
      w.gtag = gtag;
      gtag("js", new Date());
      gtag("config", tags.ga4);
      add(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }
    if (tags.plausible?.src) {
      add(tags.plausible.src, { "data-domain": tags.plausible.domain ?? "" });
    }
    if (tags.clarity) {
      const w = window as typeof window & { clarity?: (((...args: unknown[]) => void) & { q?: unknown[] }) | undefined };
      const clarity = ((...args: unknown[]) => {
        const q = (clarity as { q?: unknown[] }).q ?? [];
        q.push(args);
        (clarity as { q?: unknown[] }).q = q;
      }) as ((...args: unknown[]) => void) & { q?: unknown[] };
      w.clarity = w.clarity ?? clarity;
      add(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }
    if (tags.gtm) {
      const w = window as typeof window & { dataLayer?: unknown[] };
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      add(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }
    if (tags.cloudflare) {
      add("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }
  }, []);
  return null;
}
