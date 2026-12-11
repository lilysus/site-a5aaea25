"use client";

import { useEffect } from "react";

import { trackEvent } from "@/lib/track";

/**
 * Reports price_view through the site's one event helper (lib/track.ts) at the
 * moment the pricing page shows its plans — the visitor's decision point, once
 * per page view. Never a test or probe event: this only runs on the pricing
 * page itself, where the plans genuinely render.
 */
export default function PriceView(): null {
  useEffect(() => {
    trackEvent("price_view", { where: "pricing" });
  }, []);
  return null;
}
