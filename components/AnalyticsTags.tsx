"use client";

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

type ClarityStub = ((...args: unknown[]) => void) & { q: unknown[][] };

type AnalyticsWindow = {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ClarityStub;
};

/** Renders nothing: in a production build's effect it reads the owner's
 * analytics tags from lib/site-config.json and appends each vendor's script
 * to <head>. Ids come from the config only (Shipsite keeps them current), the
 * gate is the workflow's explicit NEXT_PUBLIC_BUILD_ENV=production compile,
 * so a preview never loads a tag. Every URL below is one of the five
 * vendor endpoints; the Plausible src is read, never written here. */
export default function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;

    const appendScript = (src: string, attributes: Record<string, string> = {}) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [key, value] of Object.entries(attributes)) {
        script.setAttribute(key, value);
      }
      document.head.appendChild(script);
    };

    const win = window as unknown as AnalyticsWindow;

    // Google Analytics 4: bootstrap the gtag queue, then load gtag.js.
    if (tags.ga4) {
      win.dataLayer = win.dataLayer || [];
      const gtag = (...args: unknown[]) => {
        win.dataLayer?.push(args);
      };
      win.gtag = gtag;
      gtag("js", new Date());
      gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    // Microsoft Clarity: bootstrap the clarity queue, then load its tag.
    if (tags.clarity) {
      if (!win.clarity) {
        const clarity = ((...args: unknown[]) => {
          clarity.q.push(args);
        }) as ClarityStub;
        clarity.q = [];
        win.clarity = clarity;
      }
      appendScript(`https://www.clarity.ms/tag/${tags.clarity}`);
    }

    // Google Tag Manager: the dataLayer gtm.start event, then the container.
    if (tags.gtm) {
      win.dataLayer = win.dataLayer || [];
      win.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    // Cloudflare Web Analytics: the beacon with its token attribute.
    if (tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible: src and data-domain both come from the config.
    if (tags.plausible?.src) {
      const attributes: Record<string, string> = {};
      if (tags.plausible.domain) attributes["data-domain"] = tags.plausible.domain;
      appendScript(tags.plausible.src, attributes);
    }
  }, []);

  return null;
}
