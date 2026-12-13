import type { ReactNode } from "react";

import CountdownTimer from "./CountdownTimer";
import ThemeTimer from "./ThemeTimer";
import { FaqBlock, InlineText, PageShell, SectionBlock, containerStyle, linkHref } from "./PageKit";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

const ui = uiStringsFor("en");

type TimerProps = {
  variant?: "standard" | "exam" | "sensory" | "fullscreen";
  initialMinutes?: number;
  initialSeconds?: number;
  showTheme?: boolean;
  toolId?: string;
};

// One tool-page arc: header, headline + one sentence, the timer, the
// sections in the approved copy's order, the FAQ, and a last action back
// at the tool. Each page passes its own timer preset. `freshness` renders
// the route's committed last-updated date (an honest build-time stamp from
// lib/site-config.json), where the page's strategy commits show_last_updated.
export function ToolPage({
  route,
  content,
  config,
  timer,
  toolNode,
  relatedLinks,
  freshness,
}: NativeRouteProps & {
  // Either a CountdownTimer config (`timer`) or a ready-made tool node
  // (`toolNode`, the theme-timer pages carry one).
  timer?: TimerProps;
  toolNode?: ReactNode;
  // Quiet related-page links rendered just under the tool (a tool_variant
  // page links to the sibling preset the frozen copy names).
  relatedLinks?: { label: string; href: string }[];
  freshness?: boolean;
}): ReactNode {
  const lastUpdated = route.lastModified ?? new Date().toISOString().slice(0, 10);
  return (
    <PageShell config={config} currentPath={route.path}>
      <div className="tool-head">
        <div style={{ ...containerStyle(), textAlign: "center" }}>
          <h1 style={{ textWrap: "balance", margin: "0 auto" }}>{content.h1}</h1>
        </div>
      </div>
      <div className="tool-wrap">
        <div style={containerStyle()}>
        <section id="tool" aria-label={ui.start} className="narrow-tool">
          {toolNode ?? <CountdownTimer ui={ui} {...(timer ?? {})} toolId={timer?.toolId ?? "countdown-timer"} />}
        </section>
        <div className="hero-intro">
          {content.heroText ? (
            <p>
              <InlineText text={content.heroText} />
            </p>
          ) : null}
          {relatedLinks?.length ? (
            <p className="hero-links">
              {relatedLinks.map((link) => (
                <a key={link.href} className="quiet-link" href={link.href}>
                  {link.label}
                </a>
              ))}
            </p>
          ) : null}
          {freshness ? (
            <p className="updated-note">
              Last updated:{" "}
              <time dateTime={lastUpdated}>
                {new Date(`${lastUpdated}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}
              </time>
            </p>
          ) : null}
          </div>
        </div>
      </div>
      <div className="section-grid" style={{ gap: "var(--space-section)", paddingBlock: "var(--space-section) 0" }}>
        {content.sections.map((section) => (
          <SectionBlock key={section.id} section={section} />
        ))}
        <FaqBlock faq={content.faq} />
        <div style={containerStyle({ paddingBottom: "var(--space-section)" })}>
          <p>
            <a className="btn btn-primary" href="#tool">
              {ui.start}
            </a>
          </p>
        </div>
      </div>
    </PageShell>
  );
}

export function FullscreenPage(props: NativeRouteProps): ReactNode {
  return (
    <ToolPage
      {...props}
      timer={{ variant: "fullscreen", initialMinutes: 10 }}
      freshness
      relatedLinks={[{ label: "Need a longer block? Try the 15 minute timer", href: linkHref("/15-minute-timer/") }]}
    />
  );
}

export function FiveMinutePage(props: NativeRouteProps): ReactNode {
  return (
    <ToolPage
      {...props}
      timer={{ variant: "standard", initialMinutes: 5 }}
      freshness
      relatedLinks={[
        { label: "Need a longer block? Try the 15 minute timer", href: linkHref("/15-minute-timer/") },
        { label: "Want themed scenes? Try the themed classroom timer", href: linkHref("/themed-classroom-timer/") },
      ]}
    />
  );
}

export function TenMinutePage({ route, content, config }: NativeRouteProps): ReactNode {
  // The frozen copy's own CTA ("Open it fullscreen") renders as the quiet
  // link under the timer, back to the sibling page it names.
  const relatedLinks = (content.ctas ?? [])
    .filter((cta): cta is { label: string; href: string } =>
      Boolean(cta) && typeof (cta as { label?: unknown }).label === "string" && typeof (cta as { href?: unknown }).href === "string" && String((cta as { href?: unknown }).href).startsWith("/"))
    .map((cta) => ({ label: cta.label, href: linkHref(cta.href) }));
  return (
    <ToolPage
      route={route}
      content={content}
      config={config}
      timer={{ variant: "standard", initialMinutes: 10 }}
      relatedLinks={[
        ...relatedLinks,
        { label: "Want themed scenes? Try the themed classroom timer", href: linkHref("/themed-classroom-timer/") },
      ]}
    />
  );
}

export function FifteenMinutePage({ route, content, config }: NativeRouteProps): ReactNode {
  // The frozen copy's own CTAs ("Open the fullscreen countdown", "Need
  // shorter? Try the 5 minute timer") render as the quiet links under the
  // timer, to the sibling pages they name.
  const relatedLinks = (content.ctas ?? [])
    .filter((cta): cta is { label: string; href: string } =>
      Boolean(cta) && typeof (cta as { label?: unknown }).label === "string" && typeof (cta as { href?: unknown }).href === "string" && String((cta as { href?: unknown }).href).startsWith("/"))
    .map((cta) => ({ label: cta.label, href: linkHref(cta.href) }));
  return (
    <ToolPage
      route={route}
      content={content}
      config={config}
      timer={{ variant: "standard", initialMinutes: 15 }}
      relatedLinks={[
        ...relatedLinks,
        { label: "Want themed scenes? Try the themed classroom timer", href: linkHref("/themed-classroom-timer/") },
      ]}
    />
  );
}

export function ExamTimerPage(props: NativeRouteProps): ReactNode {
  return (
    <ToolPage
      {...props}
      timer={{ variant: "exam", initialMinutes: 45, showTheme: false }}
      relatedLinks={[{ label: "Teaching younger classes? Try the themed classroom timer", href: linkHref("/themed-classroom-timer/") }]}
    />
  );
}

export function ThemedTimerPage({ route, content, config }: NativeRouteProps): ReactNode {
  // The themed page's frozen CTAs render as the quiet links under the timer;
  // the self-anchoring one ("Run the themed timer") is dropped so the page
  // does not link to itself, the sibling preset it names stays.
  const relatedLinks = (content.ctas ?? [])
    .filter((cta): cta is { label: string; href: string } =>
      Boolean(cta) && typeof (cta as { label?: unknown }).label === "string" && typeof (cta as { href?: unknown }).href === "string" && String((cta as { href?: unknown }).href).startsWith("/") && String((cta as { href?: unknown }).href) !== route.path)
    .map((cta) => ({ label: cta.label, href: linkHref(cta.href) }));
  // The themed page's declared tool is theme-timer: the scene picker and the
  // stage carry the countdown, with the same Start/Pause/Stop contract.
  return (
    <ToolPage
      route={route}
      content={content}
      config={config}
      toolNode={<ThemeTimer ui={ui} initialMinutes={10} initialSeconds={0} />}
      relatedLinks={relatedLinks}
    />
  );
}

export function SensoryTimerPage({ route, content, config }: NativeRouteProps): ReactNode {
  // The sensory page's declared tool is theme-timer too, in its calm
  // presentation: the scene sets the mood, the digits stay quiet.
  return (
    <ToolPage
      route={route}
      content={content}
      config={config}
      toolNode={<ThemeTimer ui={ui} variant="calm" initialTheme="Ocean" initialMinutes={5} initialSeconds={0} />}
    />
  );
}
