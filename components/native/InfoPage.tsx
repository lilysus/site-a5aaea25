import type { ReactNode } from "react";

import { FaqBlock, InlineText, PageHeader, PageShell, SectionBlock, containerStyle, ui } from "./PageKit";
import ContactForm from "./ContactForm";
import PriceView from "./PriceView";
import type { NativeRouteProps } from "./registry";

// The site's non-tool pages: legal documents, the pricing overview and the
// contact page. Each keeps its own shape: legal pages are a reading column,
// pricing puts the plans side by side, contact puts the form where the eye
// lands. None of them carries a buy or sign-in control: the site launches
// free first.

function ReadingPage({ route, content, config }: NativeRouteProps): ReactNode {
  return (
    <PageShell config={config} currentPath={route.path}>
      <PageHeader content={content} />
      <div
        className="section-grid"
        style={{ ...containerStyle({ paddingBlock: "var(--space-group) var(--space-section)" }), maxWidth: "72ch" }}
      >
        {content.sections.map((section) => (
          <SectionBlock key={section.id} section={section} />
        ))}
        <FaqBlock faq={content.faq} />
      </div>
    </PageShell>
  );
}

export function PrivacyPage(props: NativeRouteProps): ReactNode {
  return <ReadingPage {...props} />;
}

export function TermsPage(props: NativeRouteProps): ReactNode {
  return <ReadingPage {...props} />;
}

export function RefundPolicyPage(props: NativeRouteProps): ReactNode {
  return <ReadingPage {...props} />;
}

export function ContactPage({ route, content, config }: NativeRouteProps): ReactNode {
  const beforeForm = content.sections.slice(0, 1);
  const afterForm = content.sections.slice(1);
  return (
    <PageShell config={config} currentPath={route.path}>
      <PageHeader content={content} />
      <div className="section-grid" style={containerStyle({ maxWidth: "72ch", paddingBlock: "var(--space-group)" })}>
        {beforeForm.map((section) => (
          <SectionBlock key={section.id} section={section} />
        ))}
        <ContactForm ui={ui} />
        {afterForm.map((section) => (
          <SectionBlock key={section.id} section={section} />
        ))}
        <FaqBlock faq={content.faq} />
      </div>
    </PageShell>
  );
}

export function PricingPage({ route, content, config }: NativeRouteProps): ReactNode {
  const plans = content.sections[0];
  const rest = content.sections.slice(1);
  return (
    <PageShell config={config} currentPath={route.path}>
      <PageHeader content={content} />
      <PriceView />
      <div className="section-grid" style={containerStyle({ paddingBlock: "var(--space-group) var(--space-section)" })}>
        {plans ? (
          <section id={plans.id} className="section-grid" aria-label={plans.title}>
            <h2 style={{ textWrap: "balance" }}>{plans.title}</h2>
            {plans.body ? (
              <p className="lead">
                <InlineText text={plans.body} />
              </p>
            ) : null}
            <div className="ss-cards" style={{ display: "grid", gap: "var(--space-group)", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
              {(plans.items ?? [])
                .filter((item): item is { title: string; body: string } => typeof item !== "string")
                .map((item, index) => (
                <div
                  key={item.title}
                  className="ss-cards-item"
                  style={
                    index === 0
                      ? { background: "var(--surface)", border: "2px solid var(--accent)", borderRadius: "var(--radius)", padding: "var(--space-group)", display: "grid", gap: "var(--space-related)", alignContent: "start" }
                      : { background: "var(--surface)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: "var(--space-group)", display: "grid", gap: "var(--space-related)", alignContent: "start" }
                  }
                >
                  <h3 style={{ fontSize: "var(--type-heading)" }}>{item.title}</h3>
                  <p style={{ color: "var(--dim)" }}>
                    <InlineText text={item.body ?? ""} />
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null}
        {rest.map((section) => (
          <SectionBlock key={section.id} section={section} />
        ))}
        <FaqBlock faq={content.faq} />
        <p style={{ ...containerStyle({ paddingBottom: "var(--space-section)" }) }}>
          <a className="btn btn-primary" href="/#tool">
            {ui.start}
          </a>
        </p>
      </div>
    </PageShell>
  );
}
