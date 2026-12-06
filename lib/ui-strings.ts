// Every word the site's own code writes for a visitor — tool labels, states,
// errors, chrome copy — lives here by key. Pages pass uiStringsFor(language)
// into their client tools as props; a client component never imports
// lib/site-config.

export type ToolStrings = {
  presetLabel: string;
  presetAria: string;
  presetMinutes: string;
  typedLabel: string;
  typedPlaceholder: string;
  setLabel: string;
  volumeLabel: string;
  testLabel: string;
  testAria: string;
  startLabel: string;
  startNotReady: string;
  pauseLabel: string;
  resumeLabel: string;
  resetLabel: string;
  addMinute: string;
  removeMinute: string;
  fullscreenLabel: string;
  exitFullscreenLabel: string;
  endsAt: string;
  runningLabel: string;
  pausedLabel: string;
  timeUp: string;
  volumeSet: string;
  typedInvalid: string;
  typedTooShort: string;
  alarmNote: string;
  moreOptions: string;
};

export type ChromeStrings = {
  skipToContent: string;
  menuLabel: string;
};

const en: ToolStrings = {
  presetLabel: "Quick pick",
  presetAria: "Choose a preset duration in minutes",
  presetMinutes: "min",
  typedLabel: "Exact time",
  typedPlaceholder: "e.g. 7:30",
  setLabel: "Set",
  volumeLabel: "Alarm volume",
  testLabel: "Test",
  testAria: "Play a short sample of the end alarm",
  startLabel: "Start the countdown",
  startNotReady: "Pick a time first",
  pauseLabel: "Pause",
  resumeLabel: "Resume",
  resetLabel: "Reset",
  addMinute: "+1 min",
  removeMinute: "\u22121 min",
  fullscreenLabel: "Fullscreen",
  exitFullscreenLabel: "Exit fullscreen",
  endsAt: "Ends at",
  runningLabel: "Counting down",
  pausedLabel: "Paused",
  timeUp: "Time's up!",
  volumeSet: "Alarm at",
  typedInvalid: "Type a time like 7:30",
  typedTooShort: "Give the timer at least 10 seconds",
  alarmNote: "A chime plays when the ring closes.",
  moreOptions: "More options",
};

const contact = {stored:"Your message was received.", invalidEmail:"Enter a valid reply address.", error:"Your message was not sent. Please try again.", emailLabel:"Reply email", emailPlaceholder:"you@school.edu", messageLabel:"Message", messagePlaceholder:"How can we help?", send:"Send message"};
export function uiStringsFor(language: string): { tool: ToolStrings; chrome: ChromeStrings; contact: typeof contact } {
  void language;
  return { contact, tool: en, chrome: { skipToContent: "Skip to content", menuLabel: "Menu" } };
}
