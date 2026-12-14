// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  start: "Start the countdown",
  pause: "Pause",
  resume: "Resume",
  stop: "Stop",
  fullscreen: "Fullscreen",
  exitFullscreen: "Exit fullscreen",
  mute: "Mute alarm",
  unmute: "Unmute alarm",
  alarmVolume: "Alarm volume",
  settings: "More options",
  kidSafe: "Kid-safe stop (hold longer to end early)",
  presets: "Presets",
  loadExample: "Try an example: 5-minute reading circle",
  exampleCredit: "Free to use, no attribution required.",
  presetMinutes: "{n} min",
  statusReady: "Ready — press Start",
  statusRunning: "Running… hold Stop to end early",
  statusPaused: "Paused",
  statusEnded: "Time's up",
  rangeNoteEmpty: "At 0:00 there is nothing to count down: Start has no length to run, so pressing it will do nothing. Set the minutes or seconds above — even 1 minute suits a quick tidy-up — or tap a preset.",
  rangeNoteShort: "Only {n} seconds: the alarm will sound almost at once and the display will barely get going before time is up. For most classroom moments 1–5 minutes fits better — Start still runs exactly the length you set.",
  labelOptional: "Label (optional)",
  labelPlaceholder: "e.g. Tidy-up time",
  endNote: "Time's up — the alarm played and the screen flashed.",
  copyLink: "Copy link to this timer",
  linkCopied: "Link copied",
  idleHint: "Set the length, press Start — it fills the screen for the projector with one click.",
  runHint: "Controls fade for the class; press and hold Stop to end early.",
  holdHint: "Keep holding to end early…",
  minutes: "Minutes",
  seconds: "Seconds",
  theme: "Theme",
  themeLockedOption: "More themes (Teacher)",
  upgradeTitle: "That is all 5 free starter themes",
  upgradeBody: "Teacher adds the other 19 themes, exam mode and saved presets — the timer itself stays free.",
  upgradeCta: "See Teacher plans",
  upgradeDismiss: "Not now",
  upgradeFreeNote: "No account or card needed to keep timing.",
  decreaseMinutes: "Decrease minutes",
  increaseMinutes: "Increase minutes",
  decreaseSeconds: "Decrease seconds",
  increaseSeconds: "Increase seconds",
  brandName: "Classroom Timer",
  tabTitleSuffix: "Classroom Timer",
  skipToContent: "Skip to the timer",
  openMenu: "Menu",
  mainNav: "Site navigation",
  faqHeading: "Questions teachers ask",
  themeStripTitle: "Themed timers for the projector",
  themeStripBody: "Pick a scene, and the same countdown runs inside it.",
  quietMode: "Quiet mode (no sound, visual alert only)",
  remindLabel: "Remaining-time reminder",
  remindOff: "Off",
  remindAt: "{n} min left",
  remindLeft: "{n} minutes left on the countdown",
  hideDigits: "Calm display (hide the digits)",
  alarmPlayedSilent: "Time's up — visual alert shown (quiet mode).",
  formEmailLabel: "Your email (for the reply)",
  formMessageLabel: "Your message",
  formSend: "Send the message",
  formSending: "Sending…",
  formStored: "Thank you — the message is stored. We read every one and reply by email.",
  formFailed: "Sorry — the message did not go through. Please try again in a moment.",
  formInvalid: "Add your email and a short message first.",
  formNameLabel: "Your name (optional)",
  formTopicLabel: "What is it about?",
  formTopicBilling: "Billing or plans",
  formTopicBug: "Something broke",
  formTopicFeature: "A feature idea",
  formTopicOther: "Something else",
  planBillingLegend: "Billing",
  planBillingMonth: "Monthly",
  planBillingYear: "Yearly",
  planSave: "save 17%",
  planPopular: "Most popular",
  planCtaTeacher: "Get the Teacher plan",
  planCtaFree: "Start free on the homepage",
  planComingSoon: "Coming soon",
  planCtaSchool: "Contact us",
  themeUnit: "themes",
  planFreeLabel: "Free",
  planTeacherName: "Teacher",
  limitOfferButton: "Start Teacher — $3/mo",
  limitOfferTerms: "Renews at $3/month until you cancel.",
  toolCtaNote: "The live countdown opens on the homepage — set your length there and press Start.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
