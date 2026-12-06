import { Container } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type {NativeRouteProps} from "./registry";
import { copy } from "./Copy";

export default function TermsPage({config,content:d}:NativeRouteProps) {

  return (
    <>
      <SiteHeader config={config} currentPath="/terms/"/>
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
          </div>
        </Container>
      </main>
      <SiteFooter config={config}/>
    </>
  );
}
