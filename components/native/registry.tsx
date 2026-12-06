import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import Page5MinuteTimerPage from "./Page5MinuteTimerPage";
import ContactPage from "./ContactPage";
import ExamTimerPage from "./ExamTimerPage";
import FullscreenPage from "./FullscreenPage";
import PricingPage from "./PricingPage";
import LegalPage from "./LegalPage";
import SensoryTimerPage from "./SensoryTimerPage";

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
  "/5-minute-timer/": Page5MinuteTimerPage,
  "/contact/": ContactPage,
  "/exam-timer/": ExamTimerPage,
  "/fullscreen/": FullscreenPage,
  "/pricing/": PricingPage,
  "/privacy/": LegalPage,
  "/refund-policy/": LegalPage,
  "/sensory-timer/": SensoryTimerPage,
  "/terms/": LegalPage,
};

