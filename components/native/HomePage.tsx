import type { ReactNode } from "react";

import CountdownTimer from "./CountdownTimer";
import ThemeTimer from "./ThemeTimer";
import { FaqBlock, InlineText, PageShell, SectionBlock, containerStyle, ui, linkHref } from "./PageKit";
import type { NativeRouteProps } from "./registry";

// Home: the projector stage, per the approved comp. One compact headline
// line centred over the tool; the countdown card is the first screen's
// protagonist; the intro sentence and the page's quiet links sit under the
// tool, never above it. Below the first screen: the themed-timer strip, the
// approved sections in their order, the FAQ, and a last action back at the
// tool. Every top-level block is a full-width band with one container
// (containerStyle) inside, so header, sections and footer read from one
// content edge — the platform's .ss-container second system is not used.

export default function HomePage({ route, content, config }: NativeRouteProps): ReactNode {
  const lastUpdated = new Date().toISOString().slice(0, 10);
  // The approved CTAs render as quiet links under the intro; one that points
  // at this page itself is dropped (the page does not link to itself).
  const ctas = (content.ctas ?? []).filter((cta) => cta.href !== route.path);
  return (
    <PageShell config={config} currentPath={route.path}>
      <div style={{ paddingBlock: "var(--space-group) var(--space-section)" }}>
        <div style={containerStyle()}>
          <h1 style={{ textAlign: "center", textWrap: "balance", margin: "0 auto var(--space-related)" }}>{content.h1}</h1>
          <section id="tool" aria-label={ui.start} className="narrow-tool">
            <CountdownTimer ui={ui} toolId="countdown-timer" variant="standard" initialMinutes={5} rememberDuration />
          </section>
          <div className="hero-intro">
            <p>
              <InlineText text={content.heroText ?? ""} />
            </p>
            {ctas.length ? (
              <p className="hero-links">
                {ctas.map((cta) => (
                  <a key={cta.href} className="quiet-link" href={linkHref(cta.href)}>
                    {cta.label}
                  </a>
                ))}
              </p>
            ) : null}
            <p className="updated-note">
              Last updated:{" "}
              <time dateTime={lastUpdated}>
                {new Date(`${lastUpdated}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}
              </time>
            </p>
          </div>
        </div>
      </div>
      <section id="themed" aria-label={ui.themeStripTitle} style={{ paddingBlock: "0 min(40px, var(--space-section))" }}>
        <div className="section-grid" style={containerStyle({ gap: "var(--space-related)" })}>
          <h2 style={{ fontSize: "var(--type-heading)" }}>{ui.themeStripTitle}</h2>
          <p style={{ color: "var(--dim)" }}>{ui.themeStripBody}</p>
          <ThemeTimer ui={ui} />
        </div>
      </section>
      <div className="section-grid" style={{ gap: "min(40px, var(--space-section))", paddingBlock: "min(40px, var(--space-section)) 0" }}>
        {content.sections.map((section) => (
          <SectionBlock key={section.id} section={section} />
        ))}
        <FaqBlock faq={content.faq} />
        <div style={containerStyle({ paddingBottom: "min(40px, var(--space-section))" })}>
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
