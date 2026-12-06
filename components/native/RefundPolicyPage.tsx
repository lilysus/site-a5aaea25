import { Container } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type {NativeRouteProps} from "./registry";
import { copy } from "./Copy";

export default function RefundPolicyPage({config,content:d}:NativeRouteProps) {
  const steps = d.sections?.find((s) => s.id === "how-to-request");
  const details = d.sections?.find((s) => s.id === "details");

  return (
    <>
      <SiteHeader config={config} currentPath="/refund-policy/"/>
      <main id="main">
        <Container>
          <section className="ct-pagehead">
            <h1>{d.h1}</h1>
            <p className="ct-lead">{d.heroText}</p>
          </section>
          {steps && (
            <section className="ct-section" aria-labelledby="how-to-request">
              <h2 id="how-to-request">{steps.title}</h2>
              <p>{copy(steps.body)}</p>
              <ol className="ct-steps">
                {(steps.steps ?? []).map((st, i) => (
                  <li key={st.title}>
                    <span className="ct-step-n" aria-hidden="true">{i + 1}</span>
                    <div>
                      <strong>{st.title}</strong>
                      <p>{copy(st.body)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {details && (
            <section className="ct-section ct-prose" aria-labelledby="details">
              <h2 id="details">{details.title}</h2>
              <p>{copy(details.body)}</p>
            </section>
          )}
          {d.faq && d.faq.length > 0 && (
            <section className="ct-section" aria-labelledby="refund-faq">
              <h2 id="refund-faq">Refund questions</h2>
              <div className="ct-faq">
                {d.faq.map((f) => (
                  <details key={f.question}>
                    <summary>{f.question}</summary>
                    <p>{copy(f.answer)}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
        </Container>
      </main>
      <SiteFooter config={config}/>
    </>
  );
}
