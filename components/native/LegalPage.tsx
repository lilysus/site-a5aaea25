import type { NativeRouteProps } from "./registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageSections, PageFaq } from "@/components/site/PageSections";
import RichText from "@/components/site/RichText";

/* Legal document page: the approved sections in order, nothing composed. */
export default function LegalPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page-shell page-shell--narrow">
        <div className="page-hero">
          <h1>{content.h1}</h1>
          {content.heroText ? (
            <RichText className="hero-line" text={content.heroText} />
          ) : null}
        </div>
        <PageSections sections={content.sections} />
        <PageFaq faq={content.faq ?? []} />
      </main>
      <SiteFooter />
    </>
  );
}
