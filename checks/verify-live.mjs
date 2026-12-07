import { chromium, webkit } from "playwright";

const BASE = process.env.SHIPSITE_URL || "http://localhost:4173/";
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const pages = ["/", "/fullscreen/", "/5-minute-timer/", "/exam-timer/", "/sensory-timer/"];
const controls = [];
const consoleErrors = [];
const failedRequests = [];
const overflow = [];
let failures = 0;

function record(name, ok, detail) {
  controls.push({ name, ok, detail: String(detail).slice(0, 140) });
  if (!ok) failures++;
  console.error("STEP " + name + " " + (ok ? "ok" : "FAIL") + " " + String(detail).slice(0, 80));
}

async function drive(page, route, isPhoneLike) {
  const tag = route || "page";
  console.error("ROUTE " + tag + (isPhoneLike ? " [phone]" : ""));
  try {
  await page.goto(BASE.replace(/\/$/, "") + route, { waitUntil: "load" });
  const tool = page.locator('[data-capability="countdown-timer"]').first();
  await tool.waitFor({ state: "visible", timeout: 15000 });

  // Preset: pick 5 minutes, check the minutes readout follows
  await tool.locator('.presets button', { hasText: "5" }).first().click();
  const mins = await tool.locator("#ct-minutes").inputValue();
  record(tag + ":preset-5min", mins.trim() === "5", `minutes readout=${mins.trim()}`);

  // Label field reflects what is typed
  await tool.locator("#ct-label").fill("Reading time");
  const lbl = await tool.locator('[data-tool-input="label"]').inputValue();
  record(tag + ":label", lbl === "Reading time", `label=${lbl}`);

  // Per-digit steppers (only where the seconds field exists)
  if (await tool.locator("#ct-seconds").count()) {
    const plusBtn = tool.locator(".field:has(#ct-seconds) button").nth(1);
    await plusBtn.click();
    const secs = await tool.locator("#ct-seconds").inputValue();
    record(tag + ":stepper-seconds", secs.trim() === "1", `seconds readout=${secs.trim()}`);
    await tool.locator(".field:has(#ct-seconds) button").first().click();
  }

  // Theme select where present
  const theme = tool.locator("#ct-theme");
  if (await theme.count()) {
    await theme.selectOption("ocean");
    const v = await theme.inputValue();
    record(tag + ":theme", v === "ocean", `theme=${v}`);
  }

  // Start -> running, countdown decreasing, label reads Pause
  await tool.locator("button.btn-primary").click();
  await page.waitForTimeout(400);
  const statusRunning = await tool.locator(".status span, [class*=status] span").first().innerText();
  const primaryText = (await tool.locator("button.btn-primary").innerText()).trim();
  record(tag + ":start", /run|pause/i.test(statusRunning + primaryText), `status="${statusRunning}" primary="${primaryText}"`);
  // The digits live in [data-timer-output]; the sensory variant may hide them,
  // in which case the depleting ring's dash offset is the live readout.
  const digitsSel = "[data-timer-output]";
  const ringSel = "svg circle.fill";
  let t1 = await tool.locator(digitsSel).innerText().catch(() => "");
  let r1 = await tool.locator(ringSel).getAttribute("stroke-dashoffset").catch(() => "");
  await page.waitForTimeout(1300);
  let t2 = await tool.locator(digitsSel).innerText().catch(() => "");
  let r2 = await tool.locator(ringSel).getAttribute("stroke-dashoffset").catch(() => "");
  t1 = t1.trim(); t2 = t2.trim();
  const ticked = (t1 !== "" && t1 !== t2) || (r1 !== r2);
  record(tag + ":countdown-ticks", ticked, `${t1} -> ${t2} ring ${r1}->${r2}`);

  // Pause -> paused, label switches back to Start/Resume
  await tool.locator("button.btn-primary").click();
  await page.waitForTimeout(300);
  const pausedText = (await tool.locator("button.btn-primary").innerText()).trim();
  const p1 = await tool.locator("[class*=readout], [class*=time]").first().innerText().catch(() => "");
  await page.waitForTimeout(1200);
  const p2 = await tool.locator("[class*=readout], [class*=time]").first().innerText().catch(() => "");
  record(tag + ":pause", /start|resume/i.test(pausedText) && p1 === p2, `primary="${pausedText}" frozen=${p1 === p2}`);

  // Fullscreen toggles (Chromium uses the real API; WebKit may take the overlay)
  const fsBtn = tool.locator("button", { hasText: /fullscreen/i }).first();
  if (await fsBtn.count()) {
    await fsBtn.click();
    await page.waitForTimeout(500);
    const inFs = await page.evaluate(() => !!document.fullscreenElement || !!document.querySelector(".tool.fake-fs"));
    record(tag + ":fullscreen", inFs, `fullscreenElement or overlay=${inFs}`);
    await page.keyboard.press("Escape").catch(() => {});
    await page.waitForTimeout(400);
    const gone = () => page.evaluate(() => !document.fullscreenElement && !document.querySelector(".tool.fake-fs"));
    let exited = await gone();
    if (!exited) { const b2 = tool.locator("button", { hasText: /fullscreen|exit/i }).first(); if (await b2.count()) await b2.click(); await page.waitForTimeout(300); }
    record(tag + ":exit-fullscreen", await gone(), "escaped/exit");
  }

  // Volume slider + mute. The exam variant starts muted with quiet mode on
  // (silent exam alarm), so take the real visitor path first: unmute, then
  // uncheck quiet mode in settings, before the slider is enabled.
  const vol = tool.locator("#ct-vol");
  if (await vol.count()) {
    const muteBtn = tool.locator(".quiet-link").first();
    if (await muteBtn.count() && (await muteBtn.getAttribute("aria-pressed")) === "true") {
      await muteBtn.click();
      const pressed = await muteBtn.getAttribute("aria-pressed");
      record(tag + ":unmute", pressed === "false", `aria-pressed=${pressed}`);
    }
    const quietBox = tool.locator("label").filter({ hasText: /quiet/i }).locator('input[type="checkbox"]').first();
    if (await quietBox.count() && await quietBox.isChecked()) {
      const settingsBtn = tool.locator("details.settings summary");
      if (await settingsBtn.count()) {
        await settingsBtn.click();
        await quietBox.click();
        await settingsBtn.click();
      }
    }
    await page.waitForTimeout(200);
    if (await vol.isDisabled()) {
      record(tag + ":volume", false, "volume slider still disabled after unmuting");
    } else {
      await vol.fill("40");
      const shown = await tool.locator("output[for=ct-vol]").innerText();
      record(tag + ":volume", shown.trim() === "40", `volume output=${shown.trim()}`);
    }
    if (await muteBtn.count()) {
      await muteBtn.click();
      const pressed = await muteBtn.getAttribute("aria-pressed");
      record(tag + ":mute", pressed === "true", `aria-pressed=${pressed}`);
      await muteBtn.click();
    }
  }

  // Settings (kid-safe toggle)
  const settings = tool.locator("details.settings summary");
  if (await settings.count()) {
    await settings.click();
    const kid = tool.locator('input[type="checkbox"]').first();
    if (await kid.count()) {
      const before = await kid.isChecked();
      await kid.click();
      record(tag + ":kidsafe-toggle", (await kid.isChecked()) !== before, "kid-safe checkbox toggles");
    }
  }

  // Keyboard: focus a preset and activate with Space
  // Example control: fills the label and a real classroom duration
  if (await tool.locator("[data-shipsite-example]").count()) {
    await tool.locator("[data-shipsite-example]").click();
    const exMins = Number(await tool.locator("#ct-minutes").inputValue());
    const exLabel = (await tool.locator(".timer-label").innerText()).trim();
    if (exMins !== 5 || !/reading circle/i.test(exLabel)) throw new Error(`example failed: m=${exMins} label="${exLabel}"`);
  }

  const kbPreset = tool.locator(".presets button").first();
  await kbPreset.focus();
  await page.keyboard.press("Space");
  const kbMins = await tool.locator("#ct-minutes").inputValue();
  record(tag + ":keyboard-preset", !!kbMins, `after Space minutes=${kbMins.trim()}`);

  // Stop (hold) returns to ready. Resume first if the earlier pause left the
  // timer paused: hold-to-stop only works on a running timer.
  const stop = tool.locator("button.stop-label").first();
  if (await stop.count()) {
    const primaryNow = (await tool.locator("button.btn-primary").innerText()).trim();
    if (/resume/i.test(primaryNow)) { await tool.locator("button.btn-primary").click(); await page.waitForTimeout(300); }
    const box = await stop.boundingBox();
    if (!box) { record(tag + ":hold-stop", false, "stop button not visible to hold"); }
    else
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(1700);
    await page.mouse.up();
    await page.waitForTimeout(300);
    const stoppedText = (await tool.locator("button.btn-primary").innerText()).trim();
    record(tag + ":hold-stop", /start/i.test(stoppedText), `primary after hold="${stoppedText}"`);
  }

  // Overflow at this width
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  const vw = page.viewportSize().width;
  if (sw > vw + 1) overflow.push(`${tag}@${vw}: scrollWidth ${sw} > ${vw}`);

  // At desktop width after a run: inputs, primary button, result and its
  // controls all sit inside the first screen.
  if (page.viewportSize().width === 1440) {
    await page.evaluate(() => window.scrollTo(0, 0));
    const inView = await page.evaluate(() => {
      const root = document.querySelector('[data-capability="countdown-timer"]') || document;
      const sels = ['[data-tool-input="m"]', '[data-tool-input="s"]', "button.btn-primary", "[data-timer-output]", "button.stop-label"];
      return sels.map((s) => {
        const el = root.querySelector(s);
        if (!el) return { s, found: false };
        const b = el.getBoundingClientRect();
        return { s, found: true, bottom: Math.round(b.bottom), inViewport: b.bottom <= window.innerHeight + 2 && b.top >= -2 };
      });
    });
    const bad = inView.filter((r) => !r.found || !r.inViewport);
    record(tag + ":first-screen", bad.length === 0, bad.length ? JSON.stringify(bad) : "all controls within 900px");
  }
  } catch (e) {
    record(tag + ":drive-error", false, String(e && e.message || e).slice(0, 400));
  }
}

const browserType = BROWSER === "webkit" ? webkit : chromium;
const browser = await browserType.launch();

// Desktop pass
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  ctx.setDefaultTimeout(20000);
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on("console", (m) => { if (m.type() === "error" && !/Report Only|report-only/i.test(m.text())) consoleErrors.push(m.text().slice(0, 160)); });
  page.on("requestfailed", (r) => {
    // Chromium aborts the previous document when navigating; that is not the site.
    if (r.failure() && /ERR_ABORTED/.test(r.failure().errorText || "") && r.isNavigationRequest()) return;
    if (new URL(r.url()).origin === new URL(BASE).origin) failedRequests.push(r.url().slice(0, 160));
  });
  page.on("response", (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) failedRequests.push(`${r.status()} ${r.url().slice(0, 140)}`); });
  for (const route of pages) await drive(page, route, false);
  await ctx.close();
}

// Phone pass (chromium only, no WebGPU as on most phones)
if (BROWSER !== "webkit") {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { delete Navigator.prototype.gpu; });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !/Report Only|report-only/i.test(m.text())) consoleErrors.push("[phone] " + m.text().slice(0, 150)); });
  for (const route of pages) await drive(page, route, true);
  await ctx.close();
}

// Contact form + info pages (desktop)
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !/Report Only|report-only/i.test(m.text())) consoleErrors.push("[contact] " + m.text().slice(0, 150)); });
  try {
    await page.goto(BASE.replace(/\/$/, "") + "/contact/", { waitUntil: "load" });
    const form = page.locator("form[data-shipsite-contact]");
    await form.waitFor({ state: "visible", timeout: 10000 });
    await form.locator('input[name="email"]').fill("teacher@example.com");
    await form.locator('textarea[name="message"]').fill("Automated check: does the contact form store a message?");
    await form.locator('button[type="submit"]').click();
    const statusLine = page.locator("p[data-shipsite-status]");
    await statusLine.waitFor({ state: "visible", timeout: 10000 });
    const statusText = (await statusLine.innerText()).trim();
    record("contact:submit", statusText.length > 0 && !/error|failed/i.test(statusText), `status="${statusText}"`);
  } catch (e) {
    record("contact:drive-error", false, String(e && e.message || e).slice(0, 400));
  }
  for (const route of ["/pricing/", "/privacy/", "/terms/", "/refund-policy/"]) {
    try {
      await page.goto(BASE.replace(/\/$/, "") + route, { waitUntil: "load" });
      const h1 = (await page.locator("h1").first().innerText()).trim();
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      if (sw > 1440 + 1) overflow.push(`${route}@1440: scrollWidth ${sw}`);
      record(route + ":loads", h1.length > 0, `h1="${h1}"`);
    } catch (e) {
      record(route + ":load-error", false, String(e && e.message || e).slice(0, 120));
    }
  }
  await ctx.close();
}

await browser.close();

const ok = failures === 0 && overflow.length === 0 && consoleErrors.length === 0 && failedRequests.length === 0;
console.log("VERIFY_LIVE " + JSON.stringify({ controls, overflow, consoleErrors, failedRequests }));
process.exit(ok ? 0 : 1);
