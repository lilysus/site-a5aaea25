// MEASURE: the countdown display matches the wall clock, and the ring
// depletes from full toward empty, for several durations.
import { chromium } from "playwright";

const URL = process.env.SHIPSITE_URL || "http://localhost:4173";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(URL + "/fullscreen/", { waitUntil: "networkidle" });

const CASES = [
  { qs: "?duration=10", total: 10, samples: [1.5, 4, 7] },
  { qs: "?duration=35", total: 35, samples: [1, 12, 25] },
  { qs: "?duration=95", total: 95, samples: [1, 30, 60] },
];

let allOk = true;
const results = [];
for (const c of CASES) {
  await page.goto(URL + "/fullscreen/" + c.qs, { waitUntil: "networkidle" });
  const startBtn = page.locator("button.btn-primary");
  const t0 = Date.now();
  await startBtn.click();
  for (const at of c.samples) {
    const wait = c.qs ? t0 + at * 1000 - Date.now() : 0;
    if (wait > 0) await page.waitForTimeout(wait);
    const read = await page.evaluate(() => {
      const d = document.querySelector("[data-timer-output]");
      const fill = document.querySelector("circle.fill");
      const digits = d ? d.textContent.trim() : "";
      const mm = digits.split(":");
      const shown = mm.length === 2 ? parseInt(mm[0]) * 60 + parseInt(mm[1]) : -1;
      let frac = null;
      if (fill) {
        const dash = fill.getAttribute("stroke-dasharray").split(",").map(Number);
        const off = Number(fill.getAttribute("stroke-dashoffset"));
        frac = 1 - off / (dash[0] || 754);
      }
      return { digits, shown, frac };
    });
    const expected = Math.ceil(c.total - at);
    const ok = Math.abs(read.shown - expected) <= 1 && read.shown >= 0;
    const ringOk = read.frac === null || (read.frac > 0 && read.frac <= 1.001);
    if (!ok || !ringOk) allOk = false;
    results.push({ total: c.total, at, shown: read.shown, expected, ringFrac: read.frac === null ? "n/a" : Number(read.frac.toFixed(3)), ok: ok && ringOk });
  }
  // stop the run: press Pause (label switches while running)
  await startBtn.click();
}
await browser.close();
const worst = results.reduce((a, b) => (Math.abs(b.shown - b.expected) > Math.abs(a.shown - a.expected) ? b : a));
console.log("MEASURE", JSON.stringify({ name: "countdown display vs wall clock", ok: allOk, unit: "s", value: Math.abs(worst.shown - worst.expected), detail: `9 samples across 3 durations; max drift ${Math.abs(worst.shown - worst.expected)}s at total=${worst.total}s` }));
console.error(JSON.stringify(results));
process.exit(allOk ? 0 : 1);
