import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import CountdownTimer from "./CountdownTimer";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import RichText from "@/components/site/RichText";

type SectionRecord = {
  id: string;
  title: string;
  body?: string;
  steps?: Array<{ title: string; body: string }>;
  items?: Array<{ title: string; body: string }>;
  table?: {
    caption: string;
    columns: string[];
    rows: Array<{ cells: string[] }>;
    lastCheckedAt?: string;
  };
};

export default function HomePage({ content, config }: { content: PageContent; config: unknown }) {
  void config;
  const ui = uiStringsFor("en");
  const sections = (content.sections ?? []) as unknown as SectionRecord[];
  const byId = (id: string) => sections.find((s) => s.id === id);

  return (
    <>
      <SiteHeader />
      <main className="wrap">
        <div className="stage" id="tool">
          <div>
            <p className="kicker">The last two minutes, on the wall.</p>
            <h1>Classroom Timer</h1>
            <p className="kicker">
              Set a countdown, project it fullscreen, and let the alarm tell the class when time is
              up — free, no sign-up.
            </p>
            <figure>
              <img
                className="hero-photo"
                src="/images/classroom-projector-countdown.png"
                alt="A teacher leads a lesson beside the classroom whiteboard while students take part"
                width={600}
                height={420}
              />
              <figcaption>A lesson running at the front of the room — where this clock lives.</figcaption>
            </figure>
          </div>

          <div className="tool-stack">
            <CountdownTimer ui={ui} toolId="countdown-timer" variant="standard" initialMinutes={5} />
            <div className="theme-timer-block">
              <h2>Themed countdown</h2>
              <p className="hint">
                The same countdown inside an animated scene — Space, Ocean, Seasons or Holidays.
              </p>
              <CountdownTimer ui={ui} toolId="theme-timer" variant="standard" initialMinutes={5} />
            </div>
          </div>
        </div>

        {sections.map((section) => {
          if (section.id === "how-to") {
            return (
              <section id="how-to" key={section.id}>
                <div className="steps-grid">
                  <div>
                    <h2>{section.title}</h2>
                    {section.body ? <RichText className="section-lead" text={section.body} /> : null}
                    <ol className="steps">
                      {(section.steps ?? []).map((step) => (
                        <li key={step.title}>
                          <span className="n" aria-hidden="true"></span>
                          <div>
                            <strong>{step.title}</strong>
                            <RichText text={step.body} />
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <figure>
                    <img
                      src="/images/classroom-front-row.png"
                      alt="Empty classroom with rows of desks and tall windows"
                      style={{ borderRadius: "14px", width: "100%" }}
                      width={600}
                      height={450}
                    />
                    <figcaption className="fig-note">
                      Rows of desks: the display is built to reach the last one.
                    </figcaption>
                  </figure>
                </div>
              </section>
            );
          }
          if (section.id === "features") {
            return (
              <section id="features" key={section.id}>
                <h2>{section.title}</h2>
                {section.body ? <RichText className="section-lead" text={section.body} /> : null}
                <div className="cards">
                  {(section.items ?? []).map((item) => (
                    <div className="card" key={item.title}>
                      <h3>{item.title}</h3>
                      <RichText text={item.body} />
                    </div>
                  ))}
                </div>
              </section>
            );
          }
          if (section.id === "common-countdowns" && section.table) {
            const table = section.table;
            return (
              <section id="common-countdowns" key={section.id}>
                <div className="two-col">
                  <div>
                    <h2>{section.title}</h2>
                    {section.body ? <RichText className="section-lead" text={section.body} /> : null}
                    <table>
                      <caption>{table.caption}</caption>
                      <thead>
                        <tr>
                          {table.columns.map((column) => (
                            <th key={column} scope="col">
                              {column}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {table.rows.map((row) => (
                          <tr key={row.cells.join("|")}>
                            {row.cells.map((cell, i) => (
                              <td key={i}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {table.lastCheckedAt ? (
                      <p className="hint" style={{ marginTop: "10px" }}>
                        Routine lengths last checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
                      </p>
                    ) : null}
                  </div>
                  <aside>
                    <figure>
                      <img
                        src="/images/teacher-desk-planning.png"
                        alt="A teacher sits at a desk reading a notebook beside an open laptop"
                        style={{ borderRadius: "14px", width: "100%" }}
                        width={440}
                        height={320}
                      />
                    </figure>
                    {(() => {
                      const paid = byId("paid-themes");
                      if (!paid) return null;
                      return (
                        <>
                          <h2 style={{ fontSize: "22px", marginTop: "18px" }}>{paid.title}</h2>
                          <RichText className="section-lead" text={paid.body ?? ""} />
                        </>
                      );
                    })()}
                    <div className="close">
                      <a className="btn btn-primary" href="#tool" style={{ flex: "0 1 auto" }}>
                        Start the countdown
                      </a>
                    </div>
                  </aside>
                </div>
              </section>
            );
          }
          if (section.id === "paid-themes") return null;
          return (
            <section id={section.id} key={section.id}>
              <h2>{section.title}</h2>
              {section.body ? <p>{<RichText text={section.body} />}</p> : null}
            </section>
          );
        })}
      </main>
      <SiteFooter />
    </>
  );
}
