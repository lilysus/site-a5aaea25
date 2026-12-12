// The site's real-use gate. verify_live runs this in Chromium and WebKit
// against the deployed origin (SHIPSITE_URL), driving every control a
// visitor can use on every tool page: presets, label, minutes/seconds and
// their steppers, theme select, start/pause/resume (the play control twice),
// hold-to-stop, kid-safe hold, fullscreen, alarm volume, mute, quiet mode
// (exam page), the worked example, the copy-link export (round-tripped in a
// fresh page), the themed scenes, the contact form, and every info page.
// Overflow is measured at every page and both widths; the core flow repeats
// at phone size (390x844, isMobile, touch, no WebGPU on chromium).
import { chromium, webkit } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "http://localhost:4173").replace(/\/+$/, "");
const KIND = process.env.SHIPSITE_BROWSER || "chromium";
// A localhost static copy has no Worker, so same-origin POSTs to /api/ can
// never answer there; they stay checked on every deployed origin.
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])/.test(BASE);

const COUNTDOWN_PAGES = ["/", "/fullscreen/", "/5-minute-timer/", "/10-minute-timer/", "/15-minute-timer/", "/exam-timer/"];
const THEME_PAGES = ["/sensory-timer/", "/themed-classroom-timer/"];
const INFO_PAGES = ["/pricing/", "/privacy/", "/terms/", "/refund-policy/", "/cookies/", "/refund/"];

const consoleErrors = [];
const failedRequests = [];
const overflow = [];
const controls = [];
let failures = 0;

function record(name, ok, detail) {
  if (!ok) failures++;
  controls.push({ name, ok, detail: String(detail ?? "").slice(0, 140) });
}

function watch(page, tag) {
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (t.includes("Report Only") || t.includes("report-only")) return;
    // a localhost static copy has no Worker, so POST /api/ answers 501 and the
    // browser logs it; the deployed origin runs the Worker and stays checked
    if (LOCAL && t.includes("501") && t.includes("Failed to load resource")) return;
    consoleErrors.push(`${tag}: ${t.slice(0, 140)}`);
  });
  page.on("pageerror", (e) => consoleErrors.push(`${tag}: ${String(e).slice(0, 140)}`));
  page.on("requestfailed", (r) => {
    if (!r.url().startsWith(BASE)) return;
    if (LOCAL && r.url().startsWith(BASE + "/api/")) return;
    failedRequests.push(`${tag}: ${r.url().slice(0, 120)}`);
  });
  page.on("response", (r) => {
    if (!r.url().startsWith(BASE) || r.status() < 400) return;
    if (LOCAL && r.url().startsWith(BASE + "/api/")) return;
    failedRequests.push(`${tag}: ${r.status()} ${r.url().slice(0, 120)}`);
  });
}

async function overflowCheck(page, route, width) {
  const dims = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: window.innerWidth }));
  if (dims.sw > dims.vw + 1) overflow.push(`${route}@${width}: scrollWidth ${dims.sw} > ${dims.vw}`);
}

const digitsOf = (scope) => scope.locator("[data-timer-output]").innerText();
const runningOf = (scope) => scope.locator('[data-capability]:not([data-capability=""])').first();

async function driveCountdown(page, route) {
  const tag = `cd:${route}`;
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  const tool = page.locator('[data-capability="countdown-timer"]');
  await tool.waitFor({ state: "visible", timeout: 15000 });
  // the label/theme/volume controls live in the settings drawer — open it the
  // way a visitor does
  await tool.locator("details.settings summary").click();

  // label field (settings area input bound by the tool's hook contract)
  await tool.locator('[data-tool-input="label"]').fill("Reading time");
  const lab = await page.locator("#ct-label").inputValue();
  record(tag + ":label", lab === "Reading time", `label="${lab}"`);

  // presets by mouse and by keyboard (preset sets differ per keyword page)
  const five = tool.locator(".presets button", { hasText: /^5\b/ });
  const presetBtn = (await five.count()) ? five.first() : tool.locator(".presets button").nth(1);
  const presetNum = parseInt((await presetBtn.innerText()).trim(), 10);
  let mins;
  await presetBtn.click();
  mins = await page.locator("#ct-minutes").inputValue();
  record(tag + ":preset", mins === String(presetNum), `minutes=${mins} (preset ${presetNum})`);
  const ten = tool.locator(".presets button", { hasText: /^10\b/ });
  const kbBtn = (await ten.count()) ? ten.first() : tool.locator(".presets button").first();
  const kbNum = parseInt((await kbBtn.innerText()).trim(), 10);
  await kbBtn.focus();
  await page.keyboard.press("Enter");
  mins = await page.locator("#ct-minutes").inputValue();
  record(tag + ":preset-keyboard", mins === String(kbNum), `minutes=${mins} (preset ${kbNum})`);

  // seconds steppers: put seconds at a nonzero base, then − and + must both move it
  const secField = page.locator("#ct-seconds");
  await secField.fill("30");
  const secBefore = Number(await secField.inputValue());
  const steppers = tool.locator(".field:has(#ct-seconds) button");
  await steppers.first().click(); // −
  const secDown = Number(await secField.inputValue());
  await steppers.last().click(); // +
  const secAfter = Number(await secField.inputValue());
  record(tag + ":steppers", secBefore === 30 && secDown === 29 && secAfter === 30, `−: ${secBefore}→${secDown}, then +: →${secAfter}`);

  // theme select inside the settings drawer (opened above). The exam page
  // ships quiet-only and renders no theme select by design.
  const hasTheme = (await page.locator("#ct-theme").count()) > 0;
  if (hasTheme) {
    await page.locator("#ct-theme").selectOption("ocean");
    const theme = await page.locator("#ct-theme").inputValue();
    record(tag + ":theme", theme === "ocean", `theme=${theme}`);
  } else {
    record(tag + ":theme", true, "no theme select on this page (quiet exam timer)");
  }

  // alarm volume + mute (exam page ships quiet, so its slider is disabled)
  if (route === "/exam-timer/") {
    const disabled = await page.locator("#ct-vol").isDisabled();
    record(tag + ":exam-quiet", disabled, `slider disabled while quiet=${disabled}`);
    await tool.locator("details.settings label", { hasText: /quiet/i }).locator("input").click();
    const nowEnabled = !(await page.locator("#ct-vol").isDisabled());
    record(tag + ":quiet-off", nowEnabled, `slider enabled after unchecking quiet=${nowEnabled}`);
    await page.locator("#ct-vol").fill("40");
    const vol = (await page.locator('output[for="ct-vol"]').innerText()).trim();
    record(tag + ":volume", vol === "40", `volume=${vol}`);
  } else {
    await page.locator("#ct-vol").fill("40");
    const vol = (await page.locator('output[for="ct-vol"]').innerText()).trim();
    record(tag + ":volume", vol === "40", `volume=${vol}`);
    const mute = tool.locator(".quiet-link").first();
    await mute.click();
    let pressed = await mute.getAttribute("aria-pressed");
    record(tag + ":mute", pressed === "true", `aria-pressed=${pressed}`);
    await mute.click();
    pressed = await mute.getAttribute("aria-pressed");
    record(tag + ":unmute", pressed === "false", `aria-pressed=${pressed}`);
  }

  // the worked example restores a real classroom use (5 min, Reading circle)
  await tool.locator("[data-shipsite-example]").click();
  mins = await page.locator("#ct-minutes").inputValue();
  const exLabel = (await tool.locator(".timer-label").innerText()).trim();
  record(tag + ":example", mins === "5" && /reading circle/i.test(exLabel), `minutes=${mins} label="${exLabel}"`);

  // fullscreen: engaged for real, or the CSS overlay on engines that refuse.
  // fsReal settles on the fullscreenchange event, and React commits the
  // pressed state one tick later — so the wait must cover both, not just the
  // document state the instant the click returns.
  const fsEngaged = () => {
    const btn = [...document.querySelectorAll("button")].find((b) => /fullscreen/i.test(b.textContent || ""));
    return (
      !!(document.fullscreenElement || document.querySelector(".fake-fs")) &&
      btn != null &&
      btn.getAttribute("aria-pressed") === "true"
    );
  };
  const fsBtn = tool.locator("button.btn-secondary", { hasText: /fullscreen/i });
  await fsBtn.click();
  await page.waitForFunction(fsEngaged, null, { timeout: 4000 }).catch(() => {});
  let fs = await page.evaluate(fsEngaged);
  const fsPressed = await fsBtn.getAttribute("aria-pressed");
  record(tag + ":fullscreen", fs && fsPressed === "true", `engaged=${fs} pressed=${fsPressed}`);
  const fsExited = () => {
    const btn = [...document.querySelectorAll("button")].find((b) => /fullscreen/i.test(b.textContent || ""));
    return (
      !(document.fullscreenElement || document.querySelector(".fake-fs")) &&
      btn != null &&
      btn.getAttribute("aria-pressed") === "false"
    );
  };
  await fsBtn.click();
  await page.waitForFunction(fsExited, null, { timeout: 4000 }).catch(() => {});
  fs = await page.evaluate(fsExited);
  const fsAfter = await fsBtn.getAttribute("aria-pressed");
  record(tag + ":fullscreen-exit", fs && fsAfter === "false", `engaged=${fs} pressed=${fsAfter}`);

  // copy-link export: round-trip the link in a fresh page (chromium desktop)
  if (KIND === "chromium") {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
    const shareBtn = tool.locator('[data-shipsite-export="link"]');
    await shareBtn.click();
    // the copy is an async clipboard write; poll briefly instead of racing it
    let link = "";
    for (let i = 0; i < 8 && !/^https?:/.test(link); i++) {
      await page.waitForTimeout(250);
      try {
        link = await page.evaluate(() => navigator.clipboard.readText());
      } catch {
        link = "";
      }
    }
    if (/^https?:/.test(link)) {
      const fresh = await page.context().newPage();
      await fresh.goto(link, { waitUntil: "networkidle" });
      const fm = await fresh.locator("#ct-minutes").inputValue();
      let ft = "classic";
      if (hasTheme) ft = await fresh.locator("#ct-theme").inputValue();
      record(tag + ":share-roundtrip", fm === "5" && (!hasTheme || ft === "ocean"), `link=${link.slice(0, 80)} minutes=${fm} theme=${ft}`);
      await fresh.close();
    } else {
      record(tag + ":share-roundtrip", false, `clipboard empty (link="${link.slice(0, 60)}")`);
    }
  }

  // the run: start → pause → frozen → resume → hold-to-stop
  await tool.locator("button.btn-primary").click();
  let running = await tool.getAttribute("data-running");
  let btnText = (await tool.locator("button.btn-primary").innerText()).trim();
  record(tag + ":start", running === "true" && /pause/i.test(btnText), `running=${running} label="${btnText.replace(/\n/g, " ")}"`);
  const d1 = await digitsOf(tool);
  await page.waitForTimeout(1200);
  const d2 = await digitsOf(tool);
  record(tag + ":digits-tick", d1 !== d2, `${d1} → ${d2}`);
  await tool.locator("button.btn-primary").click();
  btnText = (await tool.locator("button.btn-primary").innerText()).trim();
  running = await tool.getAttribute("data-running");
  const f1 = await digitsOf(tool);
  await page.waitForTimeout(900);
  const f2 = await digitsOf(tool);
  record(tag + ":pause", running === "false" && /resume/i.test(btnText) && f1 === f2, `running=${running} label="${btnText.replace(/\n/g, " ")}" ${f1}`);
  await tool.locator("button.btn-primary").click();
  running = await tool.getAttribute("data-running");
  record(tag + ":resume", running === "true", `running=${running}`);

  const stopBtn = tool.locator("button.stop-label");
  const box = await stopBtn.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(900);
  await page.mouse.up();
  running = await tool.getAttribute("data-running");
  btnText = (await tool.locator("button.btn-primary").innerText()).trim();
  record(tag + ":hold-stop", running === "false" && /^start/i.test(btnText), `running=${running} label="${btnText.replace(/\n/g, " ")}"`);

  // kid-safe hold: a short press must NOT stop, the long hold does (1500ms).
  // Re-acquire the box each press: the early-release hint can shift the row.
  await tool.locator("details.settings label", { hasText: /kid/i }).locator("input").check();
  await tool.locator("button.btn-primary").click();
  let holdBox = await stopBtn.boundingBox();
  await page.mouse.move(holdBox.x + holdBox.width / 2, holdBox.y + holdBox.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  const shortPress = await tool.getAttribute("data-running");
  holdBox = await stopBtn.boundingBox();
  await page.mouse.move(holdBox.x + holdBox.width / 2, holdBox.y + holdBox.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(2300);
  await page.mouse.up();
  let longHold = await tool.getAttribute("data-running");
  for (let i = 0; i < 10 && longHold !== "false"; i++) {
    await page.waitForTimeout(150);
    longHold = await tool.getAttribute("data-running");
  }
  record(tag + ":kidsafe-hold", shortPress === "true" && longHold === "false", `short=${shortPress} long=${longHold}`);
  await tool.locator("details.settings label", { hasText: /kid/i }).locator("input").uncheck();

  // first screen: input, primary, digits, volume and export stay in view at
  // 1440x900. Earlier clicks may have scrolled the page (the settings drawer
  // sits below the fold), so measure from the top like a fresh visitor.
  await page.evaluate(() => window.scrollTo(0, 0));
  const inView = await page.evaluate(() => {
    const sel = ['[data-tool-input="minutes"]', "button.btn-primary", "[data-timer-output]", "#ct-vol", '[data-shipsite-export="link"]'];
    return sel.map((s) => {
      const el = document.querySelector(s);
      if (!el) return { s, missing: true };
      const b = el.getBoundingClientRect();
      return { s, bottom: Math.round(b.bottom), top: Math.round(b.top) };
    });
  });
  const vh = await page.evaluate(() => window.innerHeight);
  const off = inView.filter((x) => x.missing || x.bottom > vh + 1 || x.top < -1);
  record(tag + ":first-screen", off.length === 0, off.length ? off.map((x) => x.s + "@" + (x.bottom ?? "missing")).join(", ") : "all in view");
  await overflowCheck(page, route, 1440);
}

async function driveTheme(page, route) {
  const tag = `tt:${route}`;
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  const tool = page.locator('[data-capability="theme-timer"]');
  await tool.waitFor({ state: "visible", timeout: 15000 });

  // scene select drives stage and the label above the digits
  await tool.locator("#tt-theme").selectOption("ocean");
  const scene = await tool.locator("#tt-theme").inputValue();
  const stageTheme = await tool.locator("[data-theme-stage]").getAttribute("data-theme");
  const stageLabel = (await tool.locator(".timer-label").innerText()).trim();
  record(tag + ":scene", scene === "ocean" && stageTheme === "ocean" && /ocean/i.test(stageLabel), `scene=${scene} stage=${stageTheme} label="${stageLabel}"`);

  await page.locator("#tt-minutes").fill("1");
  await page.locator("#tt-seconds").fill("30");
  const set1 = (await digitsOf(tool)).trim();
  record(tag + ":set", set1 === "01:30", `digits=${set1}`);

  await tool.locator("button.btn-primary").click();
  let running = await tool.getAttribute("data-running");
  let btnText = (await tool.locator("button.btn-primary").innerText()).trim();
  record(tag + ":start", running === "true" && /pause/i.test(btnText), `running=${running} label="${btnText.replace(/\n/g, " ")}"`);
  const d1 = await digitsOf(tool);
  await page.waitForTimeout(1200);
  const d2 = await digitsOf(tool);
  record(tag + ":digits-tick", d1 !== d2, `${d1} → ${d2}`);
  await tool.locator("button.btn-primary").click();
  btnText = (await tool.locator("button.btn-primary").innerText()).trim();
  running = await tool.getAttribute("data-running");
  const f1 = await digitsOf(tool);
  await page.waitForTimeout(900);
  const f2 = await digitsOf(tool);
  record(tag + ":pause", running === "false" && /resume/i.test(btnText) && f1 === f2, `running=${running} label="${btnText.replace(/\n/g, " ")}" ${f1}`);
  await tool.locator("button.btn-primary").click();
  running = await tool.getAttribute("data-running");
  record(tag + ":resume", running === "true", `running=${running}`);
  await tool.locator("button.btn-secondary").click();
  running = await tool.getAttribute("data-running");
  btnText = (await tool.locator("button.btn-primary").innerText()).trim();
  const reset = (await digitsOf(tool)).trim();
  record(tag + ":stop", running === "false" && /^start/i.test(btnText) && reset === "01:30", `running=${running} digits=${reset}`);

  const inView = await page.evaluate(() => {
    const sel = ['[data-tool-input="minutes"]', '[data-tool-input="seconds"]', "button.btn-primary", "[data-timer-output]", "#tt-theme"];
    return sel.map((s) => {
      const el = document.querySelector(s);
      if (!el) return { s, missing: true };
      const b = el.getBoundingClientRect();
      return { s, bottom: Math.round(b.bottom), top: Math.round(b.top) };
    });
  });
  const vh = await page.evaluate(() => window.innerHeight);
  const off = inView.filter((x) => x.missing || x.bottom > vh + 1 || x.top < -1);
  record(tag + ":first-screen", off.length === 0, off.length ? off.map((x) => x.s + "@" + (x.bottom ?? "missing")).join(", ") : "all in view");
  await overflowCheck(page, route, 1440);
}

async function coreFlow(page, route, width) {
  const tag = `ph:${route}`;
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  const cdTool = page.locator('[data-capability="countdown-timer"]');
  const tool = (await cdTool.count()) ? cdTool : page.locator('[data-capability]:not([data-capability=""])').first();
  await tool.waitFor({ state: "visible", timeout: 15000 });
  const isTheme = (await tool.getAttribute("data-capability")) === "theme-timer";
  const mSel = isTheme ? "#tt-minutes" : "#ct-minutes";
  const sSel = isTheme ? "#tt-seconds" : "#ct-seconds";
  await page.locator(mSel).fill("0");
  await page.locator(sSel).fill("8");
  await tool.locator("button.btn-primary").click();
  let running = await tool.getAttribute("data-running");
  let btnText = (await tool.locator("button.btn-primary").innerText()).trim();
  record(tag + ":start", running === "true" && /pause/i.test(btnText), `running=${running} label="${btnText.replace(/\n/g, " ")}"`);
  await page.waitForTimeout(1100);
  const d1 = await digitsOf(tool);
  await page.waitForTimeout(1100);
  const d2 = await digitsOf(tool);
  record(tag + ":digits-tick", d1 !== d2, `${d1} → ${d2}`);
  await tool.locator("button.btn-primary").click();
  const f1 = await digitsOf(tool);
  await page.waitForTimeout(900);
  const f2 = await digitsOf(tool);
  running = await tool.getAttribute("data-running");
  record(tag + ":pause", running === "false" && f1 === f2, `running=${running} frozen=${f1 === f2}`);
  await tool.locator("button.btn-primary").click();
  running = await tool.getAttribute("data-running");
  record(tag + ":resume", running === "true", `running=${running}`);
  if (isTheme) {
    await tool.locator("button.btn-secondary").click();
  } else {
    const stopBtn = tool.locator("button.stop-label");
    const box = await stopBtn.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(900);
    await page.mouse.up();
  }
  running = await tool.getAttribute("data-running");
  record(tag + ":stop", running === "false", `running=${running}`);
  await overflowCheck(page, route, width);
}

async function main() {
  const browser = KIND === "webkit" ? await webkit.launch() : await chromium.launch();

  // desktop pass: every control on every tool page, then the info pages and
  // the contact form
  const dctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await dctx.newPage();
  watch(page, "d");
  for (const route of COUNTDOWN_PAGES) {
    try {
      await driveCountdown(page, route);
    } catch (e) {
      record(`cd:${route}:drive-error`, false, String((e && e.message) || e).slice(0, 120));
    }
  }
  for (const route of THEME_PAGES) {
    try {
      await driveTheme(page, route);
    } catch (e) {
      record(`tt:${route}:drive-error`, false, String((e && e.message) || e).slice(0, 120));
    }
  }
  for (const route of INFO_PAGES) {
    try {
      await page.goto(BASE + route, { waitUntil: "networkidle" });
      const h1 = (await page.locator("h1").first().innerText()).trim();
      record(route + ":loads", h1.length > 0, `h1="${h1.slice(0, 70)}"`);
      await overflowCheck(page, route, 1440);
    } catch (e) {
      record(route + ":load-error", false, String((e && e.message) || e).slice(0, 120));
    }
  }
  // contact form: a real submission reaches the Worker's D1 store
  try {
    await page.goto(BASE + "/contact/", { waitUntil: "networkidle" });
    const chip = page.locator('[data-shipsite-contact] [role="group"] button').first();
    if (await chip.count()) {
      await chip.click();
      const pressed = await chip.getAttribute("aria-pressed");
      record("contact:topic", pressed === "true", `aria-pressed=${pressed}`);
    }
    await page.locator('input[name="email"]').fill("teacher@example.com");
    await page.locator('textarea[name="message"]').fill("Verify-live test message — please ignore.");
    await page.locator('form[data-shipsite-contact] button[type="submit"]').click();
    await page.waitForFunction(() => ((document.querySelector("[data-shipsite-status]") || {}).textContent || "").trim().length > 0, undefined, { timeout: 20000 });
    const status = ((await page.locator("[data-shipsite-status]").innerText()) || "").trim();
    if (LOCAL) {
      // a localhost static copy has no Worker: what must hold there is that
      // the submission gets a graceful status, never a dead form
      record("contact:submit", status.length > 0, `static copy (no Worker): graceful status="${status.slice(0, 70)}"`);
    } else {
      record("contact:submit", /stor|sent|thank|received/i.test(status), `status="${status.slice(0, 90)}"`);
    }
  } catch (e) {
    record("contact:submit", false, String((e && e.message) || e).slice(0, 120));
  }
  await dctx.close();

  // phone pass: the core flow on every tool page, plus info-page overflow
  const pctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  if (KIND === "chromium") {
    await pctx.addInitScript(() => {
      delete Navigator.prototype.gpu;
    });
  }
  const ppage = await pctx.newPage();
  watch(ppage, "p");
  for (const route of [...COUNTDOWN_PAGES, ...THEME_PAGES]) {
    try {
      await coreFlow(ppage, route, 390);
    } catch (e) {
      record(`ph:${route}:drive-error`, false, String((e && e.message) || e).slice(0, 120));
    }
  }
  for (const route of INFO_PAGES) {
    try {
      await ppage.goto(BASE + route, { waitUntil: "networkidle" });
      await overflowCheck(ppage, route, 390);
    } catch (e) {
      record(`ph:${route}:load-error`, false, String((e && e.message) || e).slice(0, 120));
    }
  }
  await pctx.close();
  await browser.close();

  const ok = failures === 0 && overflow.length === 0 && consoleErrors.length === 0 && failedRequests.length === 0;
  console.log("VERIFY_LIVE " + JSON.stringify({ controls, overflow, consoleErrors, failedRequests }));
  process.exit(ok ? 0 : 1);
}

await main();
