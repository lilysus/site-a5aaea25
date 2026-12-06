// Classroom countdown: turns the visitor's chosen duration (a preset in
// minutes or a typed m:ss value) into the seconds the timer counts down and
// the wall-clock time it will end. The timer component calls this runner for
// every start, so the parse lives in one place and is testable on its own.
import type {
  CapabilityResult,
  CapabilityRunner,
  CapabilityValue,
} from "../capability-runtime";

export function parseDuration(typed: string): number | null {
  const m = /^(\d{1,3}):([0-5]\d)$/.exec(typed.trim());
  if (!m) return null;
  const seconds = Number(m[1]) * 60 + Number(m[2]);
  return seconds > 0 ? seconds : null;
}

export function formatDuration(totalSeconds: number): string {
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, "0")}:${String(
    totalSeconds % 60,
  ).padStart(2, "0")}`;
}

const run: CapabilityRunner = async (
  values: Record<string, CapabilityValue>,
  context,
) => {
  const typed = typeof values.typed === "string" ? values.typed : "";
  const preset = typeof values.preset === "string" ? values.preset : "";
  let seconds: number | null = null;
  if (typed.trim()) seconds = parseDuration(typed);
  if (seconds === null && preset.trim()) {
    const minutes = Number(preset);
    if (Number.isFinite(minutes) && minutes > 0) seconds = Math.round(minutes * 60);
  }
  if (seconds === null) {
    return {
      status: "empty",
      message: "Choose a duration: pick a preset or type m:ss.",
    };
  }
  const params = context.params ?? {};
  const endLabel = params.endsAtLabel === true;
  const endsAt = new Date(Date.now() + seconds * 1000).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  return {
    status: "success",
    text: `Counting down ${formatDuration(seconds)}${endLabel ? ` — ends at ${endsAt}` : ""}`,
    value: { label: "Duration", value: formatDuration(seconds) },
    diagnostics: [
      { label: "Seconds", value: String(seconds) },
      ...(endLabel ? [{ label: "Ends at", value: endsAt }] : []),
    ],
  };
};

export default run;
