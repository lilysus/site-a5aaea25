import { Container } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type {NativeRouteProps} from "./registry";
import ContactForm from "./ContactForm";
import { copy } from "./Copy";

type Item = { title: string; body: string };

export default function ContactPage({config,content:d}:NativeRouteProps) {
  const what = d.sections?.find((s) => s.id === "what-to-write");
  const notHandled = d.sections?.find((s) => s.id === "not-handled");

  return (
    <>
      <SiteHeader config={config} currentPath="/contact/"/>
      <main id="main">
        <Container>
          <section className="ct-pagehead">
            <h1>{d.h1}</h1>
            <p className="ct-lead">{d.heroText}</p>
          </section>

          <section className="ct-section" aria-labelledby="contact-form">
            <h2 id="contact-form">Write to us</h2>
            <ContactForm />
          </section>

          {what && (
            <section className="ct-section" aria-labelledby="what-to-write">
              <h2 id="what-to-write">{what.title}</h2>
              <p>{copy(what.body)}</p>
              <ul className="ct-points">
                {(what.items ?? []).map((i) => (
                  <li key={typeof i === "string" ? i : i.title}>
                    <strong>{typeof i === "string" ? i : i.title}</strong>
                    <p>{typeof i !== "string" && copy(i.body)}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {notHandled && (
            <section className="ct-section ct-prose" aria-labelledby="not-handled">
              <h2 id="not-handled">{notHandled.title}</h2>
              <p>{copy(notHandled.body)}</p>
            </section>
          )}
        </Container>
      </main>
      <SiteFooter config={config}/>
    </>
  );
}
