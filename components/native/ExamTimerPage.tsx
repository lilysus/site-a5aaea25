import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import CountdownTimer from "./CountdownTimer";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageSections, PageFaq } from "@/components/site/PageSections";
import RichText from "@/components/site/RichText";

export default function ExamTimerPage({ content, config }: { content: PageContent; config: unknown }) {
  void config;
  const ui = uiStringsFor("en");
  const sections = (content.sections ?? []) as PageContent["sections"];
  return (
    <div className="page-shell">
      <SiteHeader />
      <main id="main">
        <div className="tool-stage tool-stage--exam">
          <h1>{content.h1}</h1>
          {content.heroText ? <RichText className="hero-line" text={content.heroText} /> : null}
          <CountdownTimer
            ui={ui}
            variant="exam"
            toolId="countdown-timer"
            initialMinutes={60}
            initialSeconds={0}
            showTheme={false}
          />
        </div>
        <div className="page-body">
          <PageSections sections={sections as never} />
          <PageFaq faq={content.faq ?? []} />
          <section className="closing">
            <p>
              Set the clock before students arrive — <a href="#main">open the exam timer</a>.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
