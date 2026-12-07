import type { ReactNode } from "react";

import CountdownTimer from "./CountdownTimer";
import { FaqBlock, InlineText, PageHeader, PageShell, SectionBlock, containerStyle } from "./PageKit";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

const ui = uiStringsFor("en");

type TimerProps = {
  variant?: "standard" | "exam" | "sensory" | "fullscreen";
  initialMinutes?: number;
  initialSeconds?: number;
  showTheme?: boolean;
};

// One tool-page arc: header, headline + one sentence, the timer, the
// sections in the approved copy's order, the FAQ, and a last action back
// at the tool. Each page passes its own timer preset.
export function ToolPage({
  route,
  content,
  config,
  timer,
}: NativeRouteProps & { timer: TimerProps }): ReactNode {
  return (
    <PageShell config={config} currentPath={route.path}>
      <PageHeader content={content} />
      <div style={containerStyle({ paddingBlock: "var(--space-group)" })}>
        <section id="tool" aria-label={ui.start}>
          <CountdownTimer ui={ui} toolId="countdown-timer" {...timer} />
        </section>
      </div>
      <div className="section-grid" style={{ gap: "var(--space-section)", paddingBlock: "var(--space-section) 0" }}>
        {content.sections.map((section) => (
          <SectionBlock key={section.id} section={section} />
        ))}
        <FaqBlock faq={content.faq} />
        <div style={containerStyle({ paddingBottom: "var(--space-section)" })}>
          <p>
            <a className="btn btn-primary" href="#tool">
              {ui.start}
            </a>
          </p>
        </div>
      </div>
    </PageShell>
  );
}

export function FullscreenPage(props: NativeRouteProps): ReactNode {
  return <ToolPage {...props} timer={{ variant: "fullscreen", initialMinutes: 10 }} />;
}

export function FiveMinutePage(props: NativeRouteProps): ReactNode {
  return <ToolPage {...props} timer={{ variant: "standard", initialMinutes: 5 }} />;
}

export function ExamTimerPage(props: NativeRouteProps): ReactNode {
  return <ToolPage {...props} timer={{ variant: "exam", initialMinutes: 15, showTheme: false }} />;
}

export function SensoryTimerPage(props: NativeRouteProps): ReactNode {
  return <ToolPage {...props} timer={{ variant: "sensory", initialMinutes: 5 }} />;
}
