import { Container } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type {NativeRouteProps} from "./registry";
import { copy } from "./Copy";

export default function PrivacyPage({config,content:d}:NativeRouteProps) {

  return (
    <>
      <SiteHeader config={config} currentPath="/privacy/"/>
      <main id="main">
        <Container>
          <section className="ct-pagehead">
            <h1>{d.h1}</h1>
            <p className="ct-lead">{d.heroText}</p>
          </section>
          <div className="ct-doc">
            {d.sections?.map((s) => (
              <section key={s.id} id={s.id} className="ct-section ct-prose">
                <h2>{s.title}</h2>
                <p>{copy(s.body)}</p>
              </section>
            ))}
            {d.faq && d.faq.length > 0 && (
              <section className="ct-section" aria-labelledby="privacy-faq">
                <h2 id="privacy-faq">Questions</h2>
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
          </div>
        </Container>
      </main>
      <SiteFooter config={config}/>
    </>
  );
}
