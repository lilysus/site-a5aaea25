import { SiteFooter, SiteHeader, SkipLink } from "../site/SiteChrome";
import { resolveHref } from "../../lib/content";
import type { PageContent, SiteConfig } from "../../lib/site-config";
import type { ReactNode } from "react";

// Shared page building blocks. Pages are composed from these plus the
// design system's classes in app/globals.css; sections always render in
// content.sections' own order.

export function InlineText({ text }: { text: string }): ReactNode {
  const parts: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const [, label, target] = match;
    const href = target.startsWith("/") ? resolveHref(target) : target;
    const external = !target.startsWith("/");
    parts.push(
      <a key={match.index} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {label}
      </a>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

function Body({ body }: { body?: string }): ReactNode {
  if (!body) return null;
  return (
    <p>
      <InlineText text={body} />
    </p>
  );
}

type Section = PageContent["sections"][number];

export function SectionBlock({ section }: { section: Section }): ReactNode {
  const table = section.table as { headers?: string[]; rows?: string[][] } | undefined;
  return (
    <section id={section.id} className="section-grid" style={{ maxWidth: "var(--container)", margin: "0 auto", padding: "0 var(--gutter)", boxSizing: "border-box" }}>
      <h2 style={{ textWrap: "balance" }}>{section.title}</h2>
      {section.body ? <p className="lead"><InlineText text={section.body} /></p> : null}

      {section.steps ? (
        <ol className="ss-cards" style={{ listStyle: "decimal", paddingInlineStart: "1.4em", margin: 0, display: "grid", gap: "var(--space-group)", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", background: "none", border: "none", padding: 0 }}>
          {section.steps.map((step) => (
            <li key={step.title} className="ss-cards-item" style={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: "var(--space-group)", display: "grid", gap: "var(--space-related)", alignContent: "start", listStyle: "none" }}>
              <h3>{step.title}</h3>
              <Body body={step.body} />
            </li>
          ))}
        </ol>
      ) : null}

      {section.items ? (
        <div className="ss-cards" style={{ display: "grid", gap: "var(--space-group)", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
          {section.items.map((item) => (
            <div key={item.title}>
              <h3>{item.title}</h3>
              <Body body={item.body} />
            </div>
          ))}
        </div>
      ) : null}

      {section.image ? (
        <figure className="figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={section.image.src} alt={section.image.alt} loading="lazy" />
          <figcaption>
            {section.image.credit}
            {section.image.sourceUrl ? (
              <>
                {" · "}
                <a href={section.image.sourceUrl} target="_blank" rel="noopener noreferrer">
                  Pexels
                </a>
              </>
            ) : null}
          </figcaption>
        </figure>
      ) : null}

      {table && Array.isArray(table.rows) && table.rows.length > 0 ? (
        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            {table.headers ? (
              <thead>
                <tr>
                  {table.headers.map((header) => (
                    <th key={header} scope="col">{header}</th>
                  ))}
                </tr>
              </thead>
            ) : null}
            <tbody>
              {table.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

export function FaqBlock({ faq }: { faq: PageContent["faq"] }): ReactNode {
  if (!faq || faq.length === 0) return null;
  return (
    <section id="faq" className="section-grid" style={{ maxWidth: "var(--container)", margin: "0 auto", padding: "0 var(--gutter)", boxSizing: "border-box" }}>
      <h2>Questions teachers ask</h2>
      <div className="faq-list">
        {faq.map((item) => (
          <details className="faq-item" key={item.question}>
            <summary>{item.question}</summary>
            <div className="faq-body">
              <InlineText text={item.answer} />
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

/** Header, main landmark and footer every page renders. */
export function PageShell({
  config,
  currentPath,
  children,
}: {
  config: SiteConfig;
  currentPath?: string;
  children: ReactNode;
}): ReactNode {
  return (
    <>
      <SkipLink />
      <SiteHeader config={config} currentPath={currentPath} />
      <main id="main">{children}</main>
      <SiteFooter config={config} />
    </>
  );
}

export function PageHeader({ content }: { content: PageContent }): ReactNode {
  return (
    <div className="ss-container" style={{ padding: "var(--space-section) var(--gutter) 0", maxWidth: "var(--container)", margin: "0 auto", boxSizing: "border-box" }}>
      <h1 style={{ textWrap: "balance" }}>{content.h1}</h1>
      {content.heroText ? <p className="lead">{content.heroText}</p> : null}
    </div>
  );
}

export function containerStyle(extra?: React.CSSProperties): React.CSSProperties {
  return {
    maxWidth: "var(--container)",
    margin: "0 auto",
    padding: "0 var(--gutter)",
    boxSizing: "border-box",
    ...extra,
  };
}
