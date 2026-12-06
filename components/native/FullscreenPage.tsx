import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import CountdownTimer from "./CountdownTimer";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageSections, PageFaq } from "@/components/site/PageSections";
import RichText from "@/components/site/RichText";

export default function FullscreenPage({ content, config }: { content: PageContent; config: unknown }) {
  void config;
  const ui = uiStringsFor("en");
  const sections = (content.sections ?? []) as PageContent["sections"];
  return (
    <div className="page-shell">
      <SiteHeader />
      <main id="main">
        <div className="tool-stage tool-stage--display">
          <h1>{content.h1}</h1>
          {content.heroText ? <RichText className="hero-line" text={content.heroText} /> : null}
          <CountdownTimer ui={ui} variant="fullscreen" toolId="countdown-timer" showTheme={false} />
        </div>
        <div className="page-body" id="tool">
          <PageSections sections={sections as never} />
          <PageFaq faq={content.faq ?? []} />
          <section className="closing">
            <p>
              Put the timer on the board now —{" "}
              <a href="#main">open the fullscreen timer</a>.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
