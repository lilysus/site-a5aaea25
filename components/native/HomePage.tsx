import type { ReactNode } from "react";

import CountdownTimer from "./CountdownTimer";
import ThemeTimer from "./ThemeTimer";
import { FaqBlock, InlineText, PageShell, SectionBlock, containerStyle, ui } from "./PageKit";
import { linkHref } from "./PageKit";
import type { NativeRouteProps } from "./registry";

// Home: the projector stage. Left column carries the headline, the one
// lede, the two approved calls to action and the compact themed-timer
// strip; the right column is the countdown itself, the first screen's
// protagonist. Below: how-to, features, the FAQ, and a last action back
// at the tool.

export default function HomePage({ route, content, config }: NativeRouteProps): ReactNode {
  const primaryCta = content.ctas[0];
  const secondaryCta = content.ctas[1];
  return (
    <PageShell config={config} currentPath={route.path}>
      <div className="ss-container" style={containerStyle({ display: "grid", gap: "var(--space-group)", gridTemplateColumns: "minmax(0, 4fr) minmax(0, 8fr)", paddingBlock: "var(--space-section)" })}>
        <div style={{ display: "grid", gap: "var(--space-group)", alignContent: "start", minWidth: 0 }}>
          <div style={{ display: "grid", gap: "var(--space-related)" }}>
            <h1 style={{ textWrap: "balance" }}>{content.h1}</h1>
            <p className="lead"><InlineText text={content.heroText ?? ""} /></p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-related)" }}>
              {primaryCta ? (
                <a className="btn btn-primary" href={linkHref(primaryCta.href)}>
                  {primaryCta.label}
                </a>
              ) : null}
              {secondaryCta ? (
                <a className="btn btn-secondary" href={linkHref(secondaryCta.href)}>
                  {secondaryCta.label}
                </a>
              ) : null}
            </div>
          </div>
          <section id="themed" className="section-grid" aria-label={ui.themeStripTitle} style={{ gap: "var(--space-related)" }}>
            <h2 style={{ fontSize: "var(--type-heading)" }}>{ui.themeStripTitle}</h2>
            <p style={{ color: "var(--dim)" }}>{ui.themeStripBody}</p>
            <ThemeTimer ui={ui} />
          </section>
        </div>
        <section id="tool" aria-label={ui.start} className="narrow-tool">
          <CountdownTimer ui={ui} toolId="countdown-timer" variant="standard" initialMinutes={5} />
        </section>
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
