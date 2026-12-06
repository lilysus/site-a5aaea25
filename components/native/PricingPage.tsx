import type { NativeRouteProps } from "./registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageSections, PageFaq } from "@/components/site/PageSections";
import RichText from "@/components/site/RichText";

/*
 * Conventional pricing page: tiers side by side, the recommended yearly tier
 * first (it is the cheapest way in), the monthly Teacher tier beside it as
 * the comparison, one comparison table, then the FAQ.
 */
const PLANS: { tierId: string; featured: boolean }[] = [
  { tierId: "teacher-annual", featured: true },
  { tierId: "teacher", featured: false },
  { tierId: "free", featured: false },
];

export default function PricingPage({ content, config }: NativeRouteProps) {
  const plans = content.sections.find((s) => s.id === "plans");
  const compare = content.sections.find((s) => s.id === "compare" || s.table);
  const rest = content.sections.filter((s) => s !== plans && s !== compare);

  return (
    <>
      <SiteHeader />
      <main id="main" className="page-shell">
        <div className="page-hero">
          <h1>{content.h1}</h1>
          {content.heroText ? (
            <RichText className="hero-line" text={content.heroText} />
          ) : null}
        </div>

        {plans ? (
          <section className="page-section" id={plans.id} aria-labelledby={`sec-${plans.id}`}>
            <h2 id={`sec-${plans.id}`}>{plans.title}</h2>
            {plans.body ? (
              <RichText className="section-lead" text={plans.body} />
            ) : null}
            <div className="plans-grid">
              {PLANS.map((plan, i) => {
                const wanted =
                  plan.tierId === "free" ? "Free" : plan.tierId === "teacher" ? "Teacher" : "Teacher yearly";
                const item = plans.items?.find((it) => it.title === wanted) ?? plans.items?.[i];
                void i;
                if (!item) return null;
                return (
                  <article
                    key={plan.tierId}
                    className={"plan-card" + (plan.featured ? " plan-card--featured" : "")}
                  >
                    <h3>{item.title}</h3>
                    <RichText className="plan-copy" text={item.body} />
                    {plan.tierId === "free" ? (
                      <a className="btn btn--ghost" href="/">Start the free timer</a>
                    ) : (
                      <a
                        className="btn btn--primary"
                        href={`/api/pay/checkout?plan=${plan.tierId}`}
                        data-shipsite-checkout
                        data-product={plan.tierId}
                      >
                        {plan.featured ? "Get Teacher yearly" : "Get Teacher monthly"}
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}

        {compare?.table ? (
          <section className="page-section" aria-labelledby="sec-compare">
            <h2 id="sec-compare">{compare.title}</h2>
            <div className="table-wrap">
              <table>
                <caption>{compare.table.caption}</caption>
                <thead>
                  <tr>
                    {compare.table.columns.map((c) => (
                      <th key={c} scope="col">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {compare.table.rows.map((r) => (
                    <tr key={r.cells[0]}>
                      {r.cells.map((cell, ci) =>
                        ci === 0 ? <th key={ci} scope="row">{cell}</th> : <td key={ci}>{cell}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {compare.table.lastCheckedAt ? (
              <p className="table-note">
                Checked <time dateTime={compare.table.lastCheckedAt}>{compare.table.lastCheckedAt}</time>
              </p>
            ) : null}
          </section>
        ) : null}

        {rest.map((s) => (
          <section key={s.id} className="page-section" aria-labelledby={`sec-${s.id}`}>
            <h2 id={`sec-${s.id}`}>{s.title}</h2>
            {s.body ? <RichText className="section-lead" text={s.body} /> : null}
            {s.items ? (
              <ul className="points">
                {s.items.map((it) => (
                  <li key={it.title ?? it.body}>
                    {it.title ? <strong>{it.title}</strong> : null}
                    {it.body ? <RichText text={it.body} /> : null}
                  </li>
                ))}
              </ul>
            ) : null}
            {s.steps ? (
              <ol className="steps">
                {s.steps.map((st) => (
                  <li key={st.title ?? st.body}>
                    {st.title ? <strong>{st.title}</strong> : null}
                    {st.body ? <RichText text={st.body} /> : null}
                  </li>
                ))}
              </ol>
            ) : null}
            {s.table ? (
              <div className="table-wrap">
                <table>
                  <caption>{s.table.caption}</caption>
                  <thead>
                    <tr>{s.table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
                  </thead>
                  <tbody>
                    {s.table.rows.map((r) => (
                      <tr key={r.cells[0]}>
                        {r.cells.map((cell, ci) =>
                          ci === 0 ? <th key={ci} scope="row">{cell}</th> : <td key={ci}>{cell}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>
        ))}

        <PageFaq faq={content.faq ?? []} />
      </main>
      <SiteFooter />
    </>
  );
}
