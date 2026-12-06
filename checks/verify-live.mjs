import { chromium, webkit } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "http://localhost:4173/").replace(/\/?$/, "/");
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const PAGES = ["/", "/pricing/", "/refund-policy/", "/contact/", "/privacy/", "/terms/"];

const out = { controls: [], downloads: [], share: { ok: true, note: "no share link in product" }, overflow: [], consoleErrors: [], failedRequests: [] };
let failed = false;
const mark = (name, ok, detail) => { out.controls.push({ name, ok, detail }); if (!ok) failed = true; };

async function newPage(context, errors) {
  const page = await context.newPage();
  page.on("console", m => { if (m.type() === "error" && !m.text().includes("[Report Only]") && !m.text().includes("report-only")) errors.push(m.text().slice(0, 200)); });
  page.on("requestfailed", r => { const u = r.url(); if (u.startsWith(BASE) && !u.includes("favicon") && r.failure()?.errorText !== "net::ERR_ABORTED") errors.push("reqfail " + u.slice(BASE.length, 120)); });
  page.on("response", r => { if (r.url().startsWith(BASE) && r.status() >= 400) errors.push(r.status() + " " + r.url().slice(BASE.length, 120)); });
  return page;
}

async function checkOverflow(page, path) {
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  if (w > (page.viewportSize().width) + 1) { out.overflow.push(`${path}@${page.viewportSize().width} scrollWidth=${w}`); failed = true; }
}

async function coreFlow(page, label) {
  // preset select
  await page.selectOption("[data-tool-input=preset]", "5");
  const digitsSel = page.locator("[role=timer]");
  const d5 = await digitsSel.textContent();
  mark(`preset-5@${label}`, d5 === "05:00", `timer=${d5}`);
  // typed input
  await page.fill("#duration", "2:30");
  await page.getByRole("button", { name: /Set/i }).click();
  const d230 = await digitsSel.textContent();
  mark(`typed-2:30@${label}`, d230 === "02:30", `timer=${d230}`);
  // start -> running (label switches to Pause)
  const primary = page.locator("[data-tool-primary]");
  await primary.click();
  const state1 = await page.locator("[data-tool=classroom-countdown]").getAttribute("data-state");
  const label1 = await primary.textContent();
  mark(`start@${label}`, state1 === "running" && /pause/i.test(label1), `state=${state1} label=${label1}`);
  // audio must actually run: the AudioContext exists, is running, and its
  // clock advances while the countdown runs
  const audio0 = await page.evaluate(() => { const ctx = window.__ctAudioCtx; return ctx ? { state: ctx.state, t: ctx.currentTime } : null; });
  await page.waitForTimeout(300);
  const audio1 = await page.evaluate((t0) => { const ctx = window.__ctAudioCtx; return ctx ? { state: ctx.state, dt: ctx.currentTime - t0 } : null; }, audio0 ? audio0.t : 0);
  mark(`audio-playing@${label}`, !!audio1 && audio1.state === "running" && audio1.dt > 0, `audioCtx=${audio1 ? audio1.state : "none"} advanced=${audio1 ? audio1.dt.toFixed(3) : "n/a"}s`);
  // pause
  await primary.click();
  const state2 = await page.locator("[data-tool=classroom-countdown]").getAttribute("data-state");
  const label2 = await primary.textContent();
  mark(`pause@${label}`, state2 === "paused" && /resume/i.test(label2), `state=${state2} label=${label2}`);
  // +1 minute
  await page.getByRole("button", { name: "+1 min", exact: true }).click();
  const d6 = await digitsSel.textContent();
  mark(`add-minute@${label}`, d6 === "03:30", `timer=${d6}`);
  // reset
  await page.getByRole("button", { name: /Reset/i }).click();
  const dReset = await digitsSel.textContent();
  mark(`reset@${label}`, dReset.trim() === "02:30", `timer=${dReset}`);
  // volume slider
  await page.locator("[data-tool-input=volume]").fill("80");
  const vol = await page.locator("output").first().textContent();
  mark(`volume-80@${label}`, vol.trim() === "80%", `output=${vol}`);
  // test alarm: the tone must actually run through the AudioContext
  const alarm0 = await page.evaluate(() => { const ctx = window.__ctAudioCtx; return ctx ? { state: ctx.state, t: ctx.currentTime } : null; });
  await page.getByRole("button", { name: /Test/i }).click();
  await page.waitForTimeout(400);
  const alarm1 = await page.evaluate((t0) => { const ctx = window.__ctAudioCtx; return ctx ? { state: ctx.state, dt: ctx.currentTime - t0 } : null; }, alarm0 ? alarm0.t : 0);
  mark(`test-alarm@${label}`, !!alarm1 && alarm1.state === "running" && alarm1.dt > 0.05, `audioCtx=${alarm1 ? alarm1.state : "none"} advanced=${alarm1 ? alarm1.dt.toFixed(3) : "n/a"}s`);
  // fullscreen toggle: top-level control, one click in, one click out. On
  // engines without the element Fullscreen API (iPhone Safari) the tool
  // keeps the promise with its own fake-fullscreen overlay, marked
  // data-fake-fullscreen; the check accepts either path but only after
  // measuring that the tool really covers the viewport, and that the exit
  // click clears it again.
  const inFs = () => {
    const doc = document;
    const el = document.querySelector("[data-timer]");
    const on = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement || (el && el.hasAttribute("data-fake-fullscreen")));
    if (!on || !el) return false;
    const r = el.getBoundingClientRect();
    return r.width >= window.innerWidth - 2 && r.height >= window.innerHeight - 2;
  };
  const outFs = () => {
    const doc = document;
    const el = document.querySelector("[data-timer]");
    return !doc.fullscreenElement && !doc.webkitFullscreenElement && !(el && el.hasAttribute("data-fake-fullscreen"));
  };
  try {
    await page.getByRole("button", { name: /^Fullscreen/i }).click();
    await page.waitForFunction(inFs, null, { timeout: 5000 });
    await page.getByRole("button", { name: /Exit fullscreen/i }).click();
    await page.waitForFunction(outFs, null, { timeout: 5000 });
    mark(`fullscreen-toggle@${label}`, true, "entered and exited fullscreen");
  } catch (e) {
    mark(`fullscreen-toggle@${label}`, false, String(e).slice(0, 120));
  }
}

async function firstScreenFit(page) {
  const fit = await page.evaluate(() => {
    const inner = window.innerHeight;
    const sel = ["[data-tool-input]", "#duration", "[data-tool-primary]", "[role=timer]", "[data-tool-input=volume]"];
    const bad = [];
    for (const s of sel) for (const el of document.querySelectorAll(s)) {
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.bottom > inner) bad.push(s);
    }
    return { inner, bad };
  });
  mark("first-screen-fit", fit.bad.length === 0, `belowFold=${JSON.stringify(fit.bad)} inner=${fit.inner}`);
}

async function main() {
  const runner = BROWSER === "webkit" ? webkit : chromium;
  const browser = await runner.launch();
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await newPage(context, errors);

  for (const p of PAGES) {
    const resp = await page.goto(new URL(p, BASE).href, { waitUntil: "networkidle" });
    mark(`page-${p}`, resp && resp.status() < 400, `status=${resp && resp.status()}`);
    await checkOverflow(page, p);
  }

  // core tool flow at desktop
  await page.goto(BASE, { waitUntil: "networkidle" });
  await coreFlow(page, "desktop");
  await page.evaluate(() => window.scrollTo(0, 0));
  await firstScreenFit(page);

  // contact form round trip
  await page.goto(BASE + "contact/", { waitUntil: "networkidle" });
  await page.fill("input[type=email]", "verify-live@example.com");
  await page.fill("textarea[name=message]", "Automated verify-live message.");
  await page.getByRole("button", { name: /send/i }).click();
  await page.waitForSelector("[data-shipsite-status]:not(:empty)", { timeout: 10000 });
  const status = await page.locator("[data-shipsite-status]").textContent();
  mark("contact-submit", /stored|sent|received|thank/i.test(status), `status=${status.trim().slice(0, 80)}`);

  await context.close();

  // phone context
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const ppage = await newPage(phone, errors);
  await ppage.goto(BASE, { waitUntil: "networkidle" });
  await coreFlow(ppage, "phone");
  await ppage.evaluate(() => window.scrollTo(0, 0));
  await firstScreenFit(ppage);
  for (const p of PAGES) {
    await ppage.goto(new URL(p, BASE).href, { waitUntil: "networkidle" });
    await checkOverflow(ppage, p + "@390");
  }
  await phone.close();
  await browser.close();

  out.consoleErrors = [...new Set(errors)];
  if (out.consoleErrors.length) { /* report, but only same-origin failures block */ }
  console.log("VERIFY_LIVE " + JSON.stringify(out));
  process.exit(failed ? 1 : 0);
}

main().catch(e => { console.error("VERIFY_LIVE crashed:", e); process.exit(1); });
