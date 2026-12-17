import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import { OneMinutePage, TenMinutePage } from "./ToolPage";
import { FifteenMinutePage } from "./ToolPage";
import { FiveMinutePage } from "./ToolPage";
import { ContactPage } from "./InfoPage";
import { CookiesPage } from "./InfoPage";
import { ExamTimerPage } from "./ToolPage";
import { FullscreenPage } from "./ToolPage";
import { PricingPage } from "./InfoPage";
import { PrivacyPage } from "./InfoPage";
import { RefundPolicyPage } from "./InfoPage";
import { RefundPage } from "./InfoPage";
import { SensoryTimerPage } from "./ToolPage";
import { TermsPage } from "./InfoPage";
import { ThemedTimerPage } from "./ToolPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/1-minute-timer/": OneMinutePage,
  "/10-minute-timer/": TenMinutePage,
  "/15-minute-timer/": FifteenMinutePage,
  "/5-minute-timer/": FiveMinutePage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/exam-timer/": ExamTimerPage,
  "/fullscreen/": FullscreenPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund-policy/": RefundPolicyPage,
  "/refund/": RefundPage,
  "/sensory-timer/": SensoryTimerPage,
  "/terms/": TermsPage,
  "/themed-classroom-timer/": ThemedTimerPage,
};

