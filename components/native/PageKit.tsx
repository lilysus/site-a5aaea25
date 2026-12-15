import { SiteFooter, SiteHeader, SkipLink } from "../site/SiteChrome";
import { SiteEvents } from "../SiteEvents";
import { resolveHref } from "../../lib/content";
import { sectionHeadingId } from "../../lib/section-anchor";
import type { PageContent } from "../../lib/content";
import type { SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import type { ReactNode } from "react";

/** Shared English UI strings for server-rendered page copy. */
export const ui = uiStringsFor("en");

/** Content links are absolute paths ("/fullscreen/"); resolve them directly. */
export function linkHref(href: string): string {
  return resolveHref(href, []);
}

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
    const href = linkHref(target);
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

/** Card and item bodies share the section body's structure rules: blank
 *  lines split paragraphs and "- " lines render as bullets, at body size.
 *  A single-paragraph body renders exactly as before, one p. */
function Body({ body }: { body?: string }): ReactNode {
  if (!body) return null;
  const blocks = body.split(/\n{2,}/);
  if (blocks.length === 1 && !blocks[0].includes("\n")) {
    return <p><InlineText text={blocks[0]} /></p>;
  }
  const nodes: ReactNode[] = [];
  let bullets: string[] = [];
  const flush = (key: string) => {
    if (!bullets.length) return;
    nodes.push(
      <ul key={key} style={{ margin: 0, paddingInlineStart: "1.2em", display: "grid", gap: "var(--space-related)" }}>
        {bullets.map((item, index) => (
          <li key={index}><InlineText text={item} /></li>
        ))}
      </ul>,
    );
    bullets = [];
  };
  blocks.forEach((block, index) => {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length && lines.every((line) => line.startsWith("- "))) {
      bullets.push(...lines.map((line) => line.slice(2)));
      return;
    }
    flush(`ul-${index}`);
    nodes.push(<p key={`p-${index}`} style={{ margin: 0 }}><InlineText text={lines.join(" ")} /></p>);
  });
  flush("ul-end");
  return (
    <div style={{ display: "grid", gap: "var(--space-related)", alignContent: "start" }}>
      {nodes}
    </div>
  );
}

/** A section body may hold a scannable structure: blank lines split
 *  paragraphs and "- " lines render as bullets (the long-lead repair). A
 *  single-paragraph body renders exactly as before, one p.lead. */
function LeadProse({ text }: { text: string }): ReactNode {
  const blocks = text.split(/\n{2,}/);
  if (blocks.length === 1 && !blocks[0].includes("\n")) {
    return <p className="lead"><InlineText text={blocks[0]} /></p>;
  }
  const nodes: ReactNode[] = [];
  let bullets: string[] = [];
  const flush = (key: string) => {
    if (!bullets.length) return;
    nodes.push(
      <ul key={key} style={{ margin: 0, paddingInlineStart: "1.2em", display: "grid", gap: "var(--space-related)", maxWidth: "680px", fontSize: "var(--type-lead)", color: "var(--dim)" }}>
        {bullets.map((item, index) => (
          <li key={index}><InlineText text={item} /></li>
        ))}
      </ul>,
    );
    bullets = [];
  };
  blocks.forEach((block, index) => {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length && lines.every((line) => line.startsWith("- "))) {
      bullets.push(...lines.map((line) => line.slice(2)));
      return;
    }
    flush(`ul-${index}`);
    nodes.push(<p key={`p-${index}`} className="lead"><InlineText text={lines.join(" ")} /></p>);
  });
  flush("ul-end");
  return <>{nodes}</>;
}

type Section = PageContent["sections"][number];

export function SectionBlock({ section }: { section: Section }): ReactNode {
  const raw = section.table as
    | { caption?: string; columns?: string[]; headers?: string[]; rows?: ({ cells?: string[] } | string[])[] }
    | undefined;
  const table = raw && Array.isArray(raw.rows) && raw.rows.length > 0
    ? {
        headers: raw.columns ?? raw.headers,
        rows: raw.rows.map((row) => (Array.isArray(row) ? row : row.cells ?? [])),
        caption: raw.caption,
      }
    : undefined;
  return (
    <section id={section.id} className="section-grid" style={{ width: "100%", maxWidth: "var(--container)", margin: "0 auto", padding: "0 var(--gutter)", boxSizing: "border-box" }}>
      <h2 id={sectionHeadingId(section)} style={{ textWrap: "balance" }}>{section.title}</h2>
      {section.body ? <LeadProse text={section.body} /> : null}

      {section.steps ? (
        <ol className="ss-cards" style={{ listStyle: "decimal", paddingInlineStart: "1.4em", margin: 0, display: "grid", gap: "var(--space-group)", gridTemplateColumns: "repeat(auto-fit, minmax(min(320px, 100%), 1fr))", background: "none", border: "none", padding: 0 }}>
          {section.steps.map((step) => (
            <li key={step.title} className="ss-cards-item" style={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: "var(--space-group)", display: "grid", gap: "var(--space-related)", alignContent: "start", listStyle: "none" }}>
              <h3>{step.title}</h3>
              <Body body={step.body} />
            </li>
          ))}
        </ol>
      ) : null}

      {section.items ? (
        section.items.every((item) => typeof item === "string") ? (
          <ul style={{ margin: 0, paddingInlineStart: "1.2em", display: "grid", gap: "var(--space-related)", maxWidth: "72ch" }}>
            {(section.items as string[]).map((item, index) => (
              <li key={index}><InlineText text={item} /></li>
            ))}
          </ul>
        ) : (
          <div className="ss-cards" style={{ display: "grid", gap: "var(--space-group)", gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))" }}>
            {section.items.map((item, index) =>
              typeof item === "string" ? null : (
                <div key={item.title || index}>
                  <h3>{item.title}</h3>
                  <Body body={item.body} />
                </div>
              ),
            )}
          </div>
        )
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
          {table.caption ? <p className="table-caption">{table.caption}</p> : null}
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
    <section id="faq" className="section-grid" style={{ width: "100%", maxWidth: "var(--container)", margin: "0 auto", padding: "0 var(--gutter)", boxSizing: "border-box" }}>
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
      {/* The measurement kit: page_view (+ entrance) per page, task_start/task_complete
          from .ss-tool[data-state] frames, export, and the selling funnel's marks. */}
      <SiteEvents />
      <SkipLink />
      <SiteHeader config={config} currentPath={currentPath} />
      <main id="main"><article>{children}</article></main>
      <SiteFooter config={config} />
    </>
  );
}

export function PageHeader({ content }: { content: PageContent }): ReactNode {
  return (
    <div className="ss-container" style={{ padding: "var(--space-group) var(--gutter) 0", maxWidth: "var(--container)", margin: "0 auto", boxSizing: "border-box" }}>
      <h1 style={{ textWrap: "balance" }}>{content.h1}</h1>
      {content.heroText ? <p className="lead"><InlineText text={content.heroText} /></p> : null}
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
