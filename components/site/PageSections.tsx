import type { PageSection, PageTable } from "@/lib/content";
import RichText from "./RichText";

/** Render a page's approved copy blocks: paragraph bodies, point lists,
 * numbered steps and real tables, each with the section's approved id. */
export function PageSections({ sections }: { sections: PageSection[] }) {
  return (
    <>
      {sections.map((s) => (
        <section key={s.id} id={s.id} className="page-section">
          <h2>{s.title}</h2>
          {s.body ? <RichText className="section-lead" text={s.body} /> : null}
          {s.items && s.items.length > 0 ? (
            <ul className="points">
              {s.items.map((it, i) =>
                typeof it === "string" ? (
                  <li key={i}>{it}</li>
                ) : (
                  <li key={i}>
                    {"title" in it && it.title ? <strong>{it.title}</strong> : null}
                    {"body" in it && it.body ? <RichText text={it.body} /> : null}
                  </li>
                ),
              )}
            </ul>
          ) : null}
          {s.steps && s.steps.length > 0 ? (
            <ol className="steps">
              {s.steps.map((st, i) => (
                <li key={i}>
                  <strong>{st.title}</strong>
                  {st.body ? <RichText text={st.body} /> : null}
                </li>
              ))}
            </ol>
          ) : null}
          {s.table ? <PageDataTable table={s.table} /> : null}
          {s.image ? (
            <figure className="page-figure">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image.src} alt={s.image.alt} loading="lazy" />
              {s.image.caption ? <figcaption>{s.image.caption}</figcaption> : null}
            </figure>
          ) : null}
        </section>
      ))}
    </>
  );
}

export function PageDataTable({ table }: { table: PageTable }) {
  return (
    <div className="table-wrap">
      <table>
        {table.caption ? <caption>{table.caption}</caption> : null}
        {table.lastCheckedAt ? (
          <caption>
            <time dateTime={table.lastCheckedAt.slice(0, 10)}>
              Checked {table.lastCheckedAt.slice(0, 10)}
            </time>
          </caption>
        ) : null}
        <thead>
          <tr>
            {table.columns.map((c, i) => (
              <th key={i} scope="col">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={i}>
              {r.cells.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PageFaq({ faq }: { faq: { question: string; answer: string }[] }) {
  return (
    <section id="faq" className="page-section">
      <h2>Questions teachers ask</h2>
      <div className="faq">
        {faq.map((f, i) => (
          <details key={i}>
            <summary>{f.question}</summary>
            <RichText text={f.answer} />
          </details>
        ))}
      </div>
    </section>
  );
}
