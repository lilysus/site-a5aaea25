// MEASURE: on every tool page the timer is the first screen's subject —
// at 1440x900 the input, primary action and digits are on screen, and on a
// phone (390x844) the tool is visible without scrolling.
import { chromium } from "playwright";

const URL = process.env.SHIPSITE_URL || "http://localhost:4173";
const ROUTES = ["/", "/fullscreen/", "/5-minute-timer/", "/10-minute-timer/", "/15-minute-timer/", "/exam-timer/", "/sensory-timer/", "/themed-classroom-timer/"];
const browser = await chromium.launch();
const results = [];
let allOk = true;

for (const width of [1440, 390]) {
  const height = width === 1440 ? 900 : 844;
  const page = await browser.newPage({ viewport: { width, height } });
  for (const route of ROUTES) {
    await page.goto(URL + route, { waitUntil: "networkidle" });
    const r = await page.evaluate(() => {
      const panel = document.querySelector("[data-timer-panel]") || document.querySelector("[data-capability]");
      if (!panel) return { tool: false };
      const b = panel.getBoundingClientRect();
      const out = panel.querySelector("[data-timer-output]");
      const outB = out ? out.getBoundingClientRect() : null;
      const btn = panel.querySelector("button.btn-primary");
      const btnB = btn ? btn.getBoundingClientRect() : null;
      const input = document.querySelector('[data-tool-input="minutes"]');
      const inputB = input ? input.getBoundingClientRect() : null;
      const share = (b.height * b.width) / (window.innerWidth * window.innerHeight);
      return {
        tool: true,
        toolTop: Math.round(b.top),
        toolShare: Number(share.toFixed(2)),
        digitsVisible: !!outB && outB.bottom > 0 && outB.top < window.innerHeight,
        primaryVisible: !!btnB && btnB.bottom > 0 && btnB.top < window.innerHeight,
        inputVisible: !!inputB && inputB.bottom > 0 && inputB.top < window.innerHeight,
      };
    });
    const ok = r.tool && r.digitsVisible && r.primaryVisible && (width === 1440 ? r.inputVisible : true) && r.toolShare >= 0.2;
    if (!ok) allOk = false;
    results.push({ width, route, ...r, ok });
  }
  await page.close();
}
await browser.close();
const bad = results.filter((r) => !r.ok).map((r) => `${r.route}@${r.width} share=${r.toolShare}`).join("; ");
const minShare = Math.min(...results.map((r) => r.toolShare));
console.log("MEASURE", JSON.stringify({ name: "tool dominates first screen", ok: allOk, unit: "ratio", value: minShare, detail: `16 route/width checks; min toolShare ${minShare}` + (bad ? `; failed: ${bad}` : "") }));
process.exit(allOk ? 0 : 1);
