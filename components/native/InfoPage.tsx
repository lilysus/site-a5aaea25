import type { ReactNode } from "react";

import { FaqBlock, InlineText, PageHeader, PageShell, SectionBlock, containerStyle, ui } from "./PageKit";
import ContactForm from "./ContactForm";
import PriceView from "./PriceView";
import PricingCards, { type PlanItem } from "./PricingCards";
import type { PageContent } from "../../lib/content";
import { sectionHeadingId } from "../../lib/section-anchor";
import type { NativeRouteProps } from "./registry";

// The site's non-tool pages: legal documents, the pricing overview and the
// contact page. Each keeps its own shape: legal pages are a reading column,
// pricing puts the plans side by side with each paid tier's checkout, contact
// puts the form where the eye lands.

function ReadingPage({
  route,
  content,
  config,
  freshness,
}: NativeRouteProps & { freshness?: boolean }): ReactNode {
  // freshness renders the route's committed last-updated date (an honest
  // build-time stamp from lib/site-config.json), where the page's strategy
  // commits show_last_updated — the privacy policy shows it; the other
  // reading pages, whose strategy does not, stay as they are.
  const lastUpdated = route.lastModified ?? new Date().toISOString().slice(0, 10);
  return (
    <PageShell config={config} currentPath={route.path}>
      <PageHeader content={content} />
      <div style={{ paddingBlock: "var(--space-group) var(--space-section)" }}>
        <div
          className="section-grid"
          style={{ ...containerStyle(), maxWidth: "72ch" }}
        >
        {freshness ? (
          <p className="updated-note">
            Last updated:{" "}
            <time dateTime={lastUpdated}>
              {new Date(`${lastUpdated}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}
            </time>
          </p>
        ) : null}
        {content.sections.map((section) => (
          <SectionBlock key={section.id} section={section} />
        ))}
          <FaqBlock faq={content.faq} />
        </div>
      </div>
    </PageShell>
  );
}

export function PrivacyPage(props: NativeRouteProps): ReactNode {
  return <ReadingPage {...props} freshness />;
}

export function TermsPage(props: NativeRouteProps): ReactNode {
  return <ReadingPage {...props} />;
}

export function RefundPolicyPage(props: NativeRouteProps): ReactNode {
  return <ReadingPage {...props} />;
}

export function CookiesPage(props: NativeRouteProps): ReactNode {
  return <ReadingPage {...props} />;
}

export function RefundPage(props: NativeRouteProps): ReactNode {
  return <ReadingPage {...props} />;
}

export function ContactPage({ route, content, config }: NativeRouteProps): ReactNode {
  // The working form is where the eye lands, with the what-to-write guidance
  // beside it; what the site cannot help with follows below.
  const whatToWrite = content.sections.find((section) => section.id === "what-to-write");
  const rest = content.sections.filter((section) => section.id !== "what-to-write");
  const lastUpdated = route.lastModified ?? new Date().toISOString().slice(0, 10);
  return (
    <PageShell config={config} currentPath={route.path}>
      <PageHeader content={content} />
      <div style={{ paddingBlock: "var(--space-group) var(--space-section)" }}>
        <div className="contact-row" style={{ ...containerStyle(), width: "100%" }}>
        <ContactForm ui={ui} />
        {whatToWrite ? (
          <div className="contact-aside" id={whatToWrite.id}>
            <h2 style={{ textWrap: "balance" }}>{whatToWrite.title}</h2>
            {whatToWrite.body ? (
              <p className="lead">
                <InlineText text={whatToWrite.body} />
              </p>
            ) : null}
            <ul className="contact-topics">
              {(whatToWrite.items ?? []).map((item, index) =>
                typeof item === "string" ? (
                  <li key={index}>{item}</li>
                ) : (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <p>
                      <InlineText text={item.body ?? ""} />
                    </p>
                  </li>
                ),
              )}
            </ul>
            <p className="updated-note">
              Last updated:{" "}
              <time dateTime={lastUpdated}>
                {new Date(`${lastUpdated}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}
              </time>
            </p>
          </div>
        ) : null}
        </div>
      </div>
      {rest.map((section) => (
        <SectionBlock key={section.id} section={section} />
      ))}
    </PageShell>
  );
}

type PricingTable = {
  caption?: string;
  columns?: string[];
  rows?: { cells?: string[] }[];
  lastCheckedAt?: string;
};

// The comparison table: each row's first cell is its label, and the Teacher
// column — the recommended one — is tinted.
function ComparisonSection({ section }: { section: PageContent["sections"][number] }): ReactNode {
  const table = section.table as PricingTable | undefined;
  if (!table || !table.rows || table.rows.length === 0) return null;
  const columns = table.columns ?? [];
  const last = columns.length - 1;
  return (
    <section id={section.id} className="section-grid" style={containerStyle({ width: "100%" })}>
      <h2 id={sectionHeadingId(section)} style={{ textWrap: "balance" }}>{section.title}</h2>
      {section.body ? (
        <p className="lead">
          <InlineText text={section.body} />
        </p>
      ) : null}
      <div style={{ overflowX: "auto" }}>
        {table.caption ? <p className="table-caption">{table.caption}</p> : null}
        <table className="data-table plan-compare">
          <thead>
            <tr>
              {columns.map((header, index) => (
                <th key={header || "feature"} scope="col" className={index === last ? "rec-col" : undefined}>
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => {
              const cells = row.cells ?? [];
              return (
                <tr key={rowIndex}>
                  {cells.map((cell, cellIndex) =>
                    cellIndex === 0 ? (
                      <th key={cellIndex} scope="row">{cell}</th>
                    ) : (
                      <td key={cellIndex} className={cellIndex === cells.length - 1 ? "rec-col" : undefined}>
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {table.lastCheckedAt ? (
        <p className="table-checked">
          Checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
        </p>
      ) : null}
    </section>
  );
}

export function PricingPage({ route, content, config }: NativeRouteProps): ReactNode {
  // The content's own section order: plans (billing toggle + cards; the paid
  // tier shows a "Coming soon" marker while the site launches free first),
  // the comparison table, the trust row with the classroom photo, the FAQ.
  const plans = content.sections.find((section) => section.id === "plans");
  const planImage = plans?.image;
  const rest = content.sections.filter((section) => section.id !== "plans");
  return (
    <PageShell config={config} currentPath={route.path}>
      <PageHeader content={content} />
      <PriceView />
      <div style={{ paddingBlock: "var(--space-group) var(--space-section)" }}>
        <div className="section-grid">
        {plans ? (
          <section id={plans.id} className="section-grid" aria-label={plans.title} style={containerStyle({ width: "100%" })}>
            <h2 id={sectionHeadingId(plans)} style={{ textWrap: "balance" }}>{plans.title}</h2>
            {plans.body ? (
              <p className="lead">
                <InlineText text={plans.body} />
              </p>
            ) : null}
            <PricingCards
              ui={ui}
              items={(plans.items ?? []).filter((item) => typeof item !== "string") as PlanItem[]}
            />
          </section>
        ) : null}
        {rest.map((section) =>
          section.id === "comparison" ? (
            <ComparisonSection key={section.id} section={section} />
          ) : section.id === "trust" ? (
            <section key={section.id} id={section.id} className="trust-row" style={containerStyle({ width: "100%" })}>
              <div>
                <h2 id={sectionHeadingId(section)} style={{ textWrap: "balance" }}>{section.title}</h2>
                {section.body ? (
                  <p>
                    <InlineText text={section.body} />
                  </p>
                ) : null}
              </div>
              {planImage ? (
                <figure className="figure trust-figure">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={planImage.src} alt={planImage.alt} loading="lazy" />
                  <figcaption>
                    {planImage.credit}
                    {planImage.sourceUrl ? (
                      <>
                        {" · "}
                        <a href={planImage.sourceUrl} target="_blank" rel="noopener noreferrer">
                          Pexels
                        </a>
                      </>
                    ) : null}
                  </figcaption>
                </figure>
              ) : null}
            </section>
          ) : (
            <SectionBlock key={section.id} section={section} />
          ),
        )}
          <FaqBlock faq={content.faq} />
        </div>
      </div>
    </PageShell>
  );
}
