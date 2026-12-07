import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import { FiveMinutePage } from "./ToolPage";
import { ExamTimerPage } from "./ToolPage";
import { FullscreenPage } from "./ToolPage";
import { SensoryTimerPage } from "./ToolPage";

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
  "/5-minute-timer/": FiveMinutePage,
  "/exam-timer/": ExamTimerPage,
  "/fullscreen/": FullscreenPage,
  "/sensory-timer/": SensoryTimerPage,
};

