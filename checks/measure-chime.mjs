// MEASURE: the end-of-run chime renders through the Web Audio graph the tool
// really builds (3 sine notes with gain envelopes) and its peak stays under
// 0 dBFS, so a classroom projector never clips.
import { chromium } from "playwright";

const URL = process.env.SHIPSITE_URL || "http://localhost:4173";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(() => {
  class RecordingContext {
    constructor() {
      this.ctx = new OfflineAudioContext(2, 48000 * 3, 48000);
      window.__recording = this;
    }
    get currentTime() { return this.ctx.currentTime; }
    get state() { return "running"; }
    get destination() { return this.ctx.destination; }
    resume() { return Promise.resolve(); }
    createOscillator() { return this.ctx.createOscillator(); }
    createGain() { return this.ctx.createGain(); }
  }
  window.AudioContext = RecordingContext;
});

await page.goto(URL + "/fullscreen/?duration=3", { waitUntil: "networkidle" });
await page.locator("button.btn-primary").click();
await page.waitForSelector('[data-timer-panel][data-state="success"]', { timeout: 15000 });
await page.waitForFunction(() => !!window.__recording, undefined, { timeout: 15000 });
const r = await page.evaluate(async () => {
  const rec = window.__recording;
  if (!rec) return { recorded: false };
  const buf = await rec.ctx.startRendering();
  let peak = 0;
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
  }
  return { recorded: true, peak, seconds: buf.duration };
});
await browser.close();
const ok = r.recorded && r.peak > 0.01 && r.peak <= 0.99;
console.log("MEASURE", JSON.stringify({
  name: "chime peak under 0 dBFS",
  ok,
  value: r.recorded ? Number(r.peak.toFixed(3)) : "no graph",
  unit: "dBFS-rel",
  detail: "bounds 0.01..0.99, 3-note graph rendered offline",
}));
process.exit(ok ? 0 : 1);
