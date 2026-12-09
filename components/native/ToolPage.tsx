import type { ReactNode } from "react";

import CountdownTimer from "./CountdownTimer";
import { FaqBlock, InlineText, PageHeader, PageShell, SectionBlock, containerStyle, linkHref } from "./PageKit";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

const ui = uiStringsFor("en");

type TimerProps = {
  variant?: "standard" | "exam" | "sensory" | "fullscreen";
  initialMinutes?: number;
  initialSeconds?: number;
  showTheme?: boolean;
};

// One tool-page arc: header, headline + one sentence, the timer, the
// sections in the approved copy's order, the FAQ, and a last action back
// at the tool. Each page passes its own timer preset.
export function ToolPage({
  route,
  content,
  config,
  timer,
  relatedLinks,
}: NativeRouteProps & {
  timer: TimerProps;
  // Quiet related-page links rendered just under the tool (a tool_variant
  // page links to the sibling preset the frozen copy names).
  relatedLinks?: { label: string; href: string }[];
}): ReactNode {
  return (
    <PageShell config={config} currentPath={route.path}>
      <PageHeader content={content} />
      <div style={containerStyle({ paddingBlock: "var(--space-group)" })}>
        <section id="tool" aria-label={ui.start}>
          <CountdownTimer ui={ui} toolId="countdown-timer" {...timer} />
        </section>
        {relatedLinks?.length ? (
          <p style={{ margin: "var(--space-related) 0 0" }}>
            {relatedLinks.map((link) => (
              <a key={link.href} className="quiet-link" href={link.href}>
                {link.label}
              </a>
            ))}
          </p>
        ) : null}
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
      relatedLinks={[{ label: "Need a longer block? Try the 15 minute timer", href: linkHref("/15-minute-timer/") }]}
    />
  );
}

export function FiveMinutePage(props: NativeRouteProps): ReactNode {
  return (
    <ToolPage
      {...props}
      timer={{ variant: "standard", initialMinutes: 5 }}
      relatedLinks={[{ label: "Need a longer block? Try the 15 minute timer", href: linkHref("/15-minute-timer/") }]}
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
  return <ToolPage route={route} content={content} config={config} timer={{ variant: "standard", initialMinutes: 10 }} relatedLinks={relatedLinks} />;
}

export function FifteenMinutePage({ route, content, config }: NativeRouteProps): ReactNode {
  // The frozen copy's own CTAs ("Open the fullscreen countdown", "Need
  // shorter? Try the 5 minute timer") render as the quiet links under the
  // timer, to the sibling pages they name.
  const relatedLinks = (content.ctas ?? [])
    .filter((cta): cta is { label: string; href: string } =>
      Boolean(cta) && typeof (cta as { label?: unknown }).label === "string" && typeof (cta as { href?: unknown }).href === "string" && String((cta as { href?: unknown }).href).startsWith("/"))
    .map((cta) => ({ label: cta.label, href: linkHref(cta.href) }));
  return <ToolPage route={route} content={content} config={config} timer={{ variant: "standard", initialMinutes: 15 }} relatedLinks={relatedLinks} />;
}

export function ExamTimerPage(props: NativeRouteProps): ReactNode {
  return <ToolPage {...props} timer={{ variant: "exam", initialMinutes: 15, showTheme: false }} />;
}

export function SensoryTimerPage(props: NativeRouteProps): ReactNode {
  return <ToolPage {...props} timer={{ variant: "sensory", initialMinutes: 5 }} />;
}
