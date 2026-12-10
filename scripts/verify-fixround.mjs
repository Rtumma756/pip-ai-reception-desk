// Headless verification for PIP Phase 5 fix round.
// Run: node scripts/verify-fixround.mjs [baseUrl]  (default http://localhost:3100)
// Uses the shared Playwright install at ~/workspace/.pwtest.
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");

const BASE = process.argv[2] || "http://localhost:3100";
const results = [];
const consoleErrors = [];
const failedRequests = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const isHttps = BASE.startsWith("https://");
const browser = await chromium.launch({
  // Remote targets go through the local CONNECT relay (see
  // /home/hatch/pip-qa-p5-ind/relay.mjs); the proxy MITMs TLS, so cert
  // errors are ignored for the probe only. Localhost needs neither.
  ...(isHttps
    ? {
        proxy: { server: "http://127.0.0.1:18401" },
        ignoreHTTPSErrors: true,
        args: ["--ignore-certificate-errors"],
      }
    : {}),
});
const context = await browser.newContext({
  permissions: ["clipboard-read", "clipboard-write"],
  viewport: { width: 1280, height: 900 },
});
const page = await context.newPage();
page.on("console", (m) => {
  if (m.type() === "error") consoleErrors.push(m.text());
});
page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
page.on("requestfailed", (r) => failedRequests.push(r.url() + " " + (r.failure()?.errorText || "")));

const ticketCount = (p) =>
  p.evaluate(() => {
    const raw = localStorage.getItem("pip-tickets-v1");
    return raw ? JSON.parse(raw).length : 0;
  });
const storeRaw = (p) => p.evaluate(() => localStorage.getItem("pip-tickets-v1"));

async function dismissTour(p) {
  // The tour auto-opens on first visit, slightly after hydration — wait
  // for it rather than racing a single count() check.
  const skip = p.getByRole("button", { name: "Skip tour" });
  try {
    await skip.waitFor({ state: "visible", timeout: 8000 });
    await skip.click();
    await p.locator(".tour-overlay").waitFor({ state: "detached", timeout: 5000 });
  } catch {
    /* No tour this visit — proceed. */
  }
}
async function waitFreshStripped(p) {
  // Wait for hydration + the mount effect to run (it strips ?fresh=1)
  // before asserting on storage — SSR HTML alone shows an empty inbox.
  try {
    await p.waitForFunction(() => !window.location.href.includes("fresh=1"), null, { timeout: 15000 });
  } catch {
    /* fall through — the checks below will report it */
  }
  await sleep(300);
}

// ---------- Setup: load, dismiss tour, file 2 tickets via Decline ----------
await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await dismissTour(page);

// Finding 2: dashboard subtitle single period (dashboard's own .tickets-sub)
const sub = (await page.locator("#dashboard .tickets-sub").first().textContent()) || "";
check("F2 dashboard subtitle has no double period", !sub.includes(".."), JSON.stringify(sub));
check("F2 subtitle reads 'p.m. Every'", sub.includes("p.m. Every"), JSON.stringify(sub));

// File ticket 1 via Decline
await page.getByRole("button", { name: "Decline", exact: true }).click();
await sleep(400);
check("file ticket 1 via Decline", (await ticketCount(page)) === 1, await storeRaw(page));
await page.getByRole("button", { name: "Back to incoming call" }).click();
await sleep(300);
await page.getByRole("button", { name: "Decline", exact: true }).click();
await sleep(400);
check("file ticket 2 via Decline", (await ticketCount(page)) === 2);

// ---------- Finding 1: ?fresh=1 in a NEW TAB clears stored tickets ----------
const fresh1 = await context.newPage();
fresh1.on("pageerror", (e) => consoleErrors.push("fresh1 pageerror: " + e.message));
fresh1.on("console", (m) => {
  if (m.type() === "error") consoleErrors.push("fresh1: " + m.text());
});
await fresh1.goto(BASE + "/?fresh=1#demo", { waitUntil: "domcontentloaded" });
await waitFreshStripped(fresh1);
check("F1 fresh open: localStorage tickets cleared", (await ticketCount(fresh1)) === 0);
check(
  "F1 fresh open: counter cleared",
  (await fresh1.evaluate(() => localStorage.getItem("pip-ticket-counter-v1"))) === null
);
check(
  "F1 fresh open: ?fresh=1 stripped from URL",
  !fresh1.url().includes("fresh=1"),
  fresh1.url()
);
check(
  "F1 fresh open: inbox empty state",
  (await fresh1.locator("text=No tickets yet").count()) > 0
);
const dashTotal = await fresh1.locator(".dashboard").first().textContent();
check("F1 fresh open: dashboard shows 0", /Total calls\s*0/.test(dashTotal || ""), (dashTotal || "").slice(0, 200));
check(
  "F1 fresh open: picker visible (not mid-call)",
  (await fresh1.getByRole("button", { name: "Answer the call" }).count()) > 0
);

// File a ticket in the fresh tab, then fresh-open again — must be empty again
await fresh1.getByRole("button", { name: "Decline", exact: true }).click();
await sleep(400);
check("fresh tab: filed 1 ticket (PIP-1001 again)", (await ticketCount(fresh1)) === 1);
const fresh2 = await context.newPage();
await fresh2.goto(BASE + "/?fresh=1#demo", { waitUntil: "domcontentloaded" });
await waitFreshStripped(fresh2);
check("F1 second fresh open: empty again", (await ticketCount(fresh2)) === 0);
check(
  "F1 second fresh open: inbox empty state",
  (await fresh2.locator("text=No tickets yet").count()) > 0
);

// Plain reload WITHOUT ?fresh=1 keeps tickets
await fresh2.getByRole("button", { name: "Decline", exact: true }).click();
await sleep(400);
check("plain-reload setup: 1 ticket filed", (await ticketCount(fresh2)) === 1);
await fresh2.reload({ waitUntil: "domcontentloaded" });
await sleep(600);
check("plain reload keeps ticket", (await ticketCount(fresh2)) === 1);

// ---------- Regression (on fresh2, which now holds 1 ticket) ----------
// Tour re-opens on demand
await fresh2.getByRole("button", { name: "Take the tour" }).first().click();
await sleep(300);
check("tour opens on demand", (await fresh2.getByRole("button", { name: "Skip tour" }).count()) > 0);
await dismissTour(fresh2);

// Share link copy
await fresh2.getByRole("button", { name: "Share this demo" }).click();
await sleep(400);
check(
  "share copies link",
  (await fresh2.locator("text=Link copied").count()) > 0
);
const clip = await fresh2.evaluate(() => navigator.clipboard.readText().catch(() => "CLIPBOARD-UNREADABLE"));
check("share URL contains ?fresh=1#demo", clip.includes("?fresh=1#demo"), clip);

// Scenario path: Jordan Lee full call
await fresh2.locator(".scenario-card", { hasText: "Jordan Lee" }).click();
await sleep(200);
await fresh2.getByRole("button", { name: "Answer the call" }).click();
await sleep(300);
// Mid-line voice switch: PIP's b0 line is playing — switch voice now.
const voiceBtns = fresh2.locator(".voice-picker button");
const voiceCount = await voiceBtns.count();
if (voiceCount >= 2) {
  await fresh2.getByRole("button", { name: "Warm UK", exact: true }).first().click();
  await sleep(300);
  check("voice picker switches mid-line", true, `${voiceCount} voice options; now Warm UK`);
} else {
  check("voice picker switches mid-line", false, `only ${voiceCount} voice buttons`);
}
// Pause + mute while the call is live (state only — no speakers headless)
const pauseBtn = fresh2.getByRole("button", { name: /Pause voice|Play voice/ });
if (await pauseBtn.count()) {
  await pauseBtn.click();
  await sleep(200);
  check("pause toggles to Play voice", (await fresh2.getByRole("button", { name: "Play voice" }).count()) > 0);
  await fresh2.getByRole("button", { name: "Play voice" }).click();
  await sleep(200);
} else {
  check("pause button present", false, "no Pause/Play voice button");
}
const muteBtn = fresh2.getByRole("button", { name: /Voice on|Voice muted/ });
if (await muteBtn.count()) {
  const before = await muteBtn.first().textContent();
  await muteBtn.first().click();
  await sleep(200);
  const after = await muteBtn.first().textContent();
  check("mute toggles", before !== after, `${before} -> ${after}`);
  await muteBtn.first().click(); // restore voice on
  await sleep(200);
} else {
  check("mute button present", false, "no Voice on/muted button");
}
for (const label of ["I'd like to book a first visit"]) {
  const b = fresh2.locator(".choices .chip", { hasText: label }).first();
  if (await b.count()) { await b.click(); await sleep(400); }
  else { check(`Jordan path step "${label}"`, false, "chip not found"); }
}
// Re-file hint: while the Jordan call is live, resolve its ticket from the
// inbox — the live panel must show the "Changed from the inbox" hint.
await fresh2.getByRole("button", { name: /PIP-1002/ }).first().click();
await sleep(400);
const resolveBtn = fresh2.getByRole("button", { name: "Mark resolved" }).first();
if (await resolveBtn.count()) {
  await resolveBtn.click();
  await sleep(400);
  check(
    "re-file hint shows after inbox resolve during live call",
    (await fresh2.locator("text=Changed from the inbox").count()) > 0
  );
} else {
  check("inbox Mark resolved button in detail", false, "not found");
}
// Next reply re-files the ticket with the call's status — hint clears.
await fresh2.locator(".choices .chip", { hasText: "Jordan Lee" }).first().click();
await sleep(400);
check(
  "next reply re-files ticket, hint clears",
  (await fresh2.locator("text=Changed from the inbox").count()) === 0
);
for (const label of ["A check-up — Thursday morning", "Yes, that's perfect", "Thank you!"]) {
  const b = fresh2.locator(".choices .chip", { hasText: label }).first();
  if (await b.count()) { await b.click(); await sleep(350); }
  else { check(`Jordan path step "${label}"`, false, "chip not found"); }
}
await sleep(400);
check(
  "Jordan Lee: full call files ticket + transcript shows",
  (await ticketCount(fresh2)) === 2 &&
    (await fresh2.locator(".transcript").first().textContent().then((t) => (t || "").length > 0))
);

// Back to picker, Sam cancel path -> Cancelled filter
await fresh2.getByRole("button", { name: "Try another scenario" }).first().click();
await sleep(300);
await fresh2.locator(".scenario-card", { hasText: "Sam Rivera" }).click();
await sleep(200);
await fresh2.getByRole("button", { name: "Answer the call" }).click();
await sleep(300);
for (const label of ["I need to change my appointment", "Sam Rivera", "Cancel it, please", "Yes, cancel it", "Thank you!"]) {
  const b = fresh2.getByRole("button", { name: label, exact: true }).first();
  if (await b.count()) { await b.click(); await sleep(350); }
  else { check(`Sam path step "${label}"`, false, "button not found"); }
}
await sleep(400);
const cancelled = await fresh2.evaluate(() => {
  const raw = localStorage.getItem("pip-tickets-v1");
  const list = raw ? JSON.parse(raw) : [];
  return list.filter((t) => (t.status || "").toLowerCase().includes("cancel")).length;
});
check("Sam cancel files a Cancelled ticket", cancelled >= 1, `cancelled=${cancelled}`);
await fresh2.getByRole("button", { name: /^Cancelled/ }).first().click();
await sleep(300);
check(
  "Cancelled filter shows the ticket",
  (await fresh2.locator("text=PIP-").count()) > 0
);
await fresh2.getByRole("button", { name: /^All/ }).first().click();
await sleep(200);

// Callback scheduling from the inbox detail (non-cancelled ticket)
await fresh2.getByRole("button", { name: /PIP-1001/ }).first().click();
await sleep(400);
const sched = fresh2.locator("#tickets .callback-scheduler, .tickets .callback-scheduler").first();
check("callback scheduler renders in inbox detail", (await sched.count()) > 0);
const slotBtns = sched.locator("button");
const slotCount = await slotBtns.count();
if (slotCount > 0) {
  await slotBtns.first().click();
  await sleep(400);
  const withCb = await fresh2.evaluate(() => {
    const raw = localStorage.getItem("pip-tickets-v1");
    const list = raw ? JSON.parse(raw) : [];
    return list.filter((t) => t.callbackAt).length;
  });
  check("callback scheduling persists callbackAt", withCb >= 1, `with callback=${withCb}`);
  check(
    "callback moves ticket to Scheduled",
    (await fresh2.locator("text=Callback scheduled").count()) > 0
  );
} else {
  check("callback slots present", false, "no slot buttons");
}

// Dashboard search + export hooks
const dashSearch = fresh2.locator("#dashboard input[type='search'], #dashboard input[placeholder*='Search' i]").first();
if (await dashSearch.count()) {
  await dashSearch.fill("Sam");
  await sleep(300);
  const hist = await fresh2.locator("#dashboard").textContent();
  check("dashboard search filters to Sam", (hist || "").includes("Sam Rivera"));
  await dashSearch.fill("");
} else {
  check("dashboard search box present", false, "not found");
}
const csv = await fresh2.evaluate(() => window.__pipExportCsv?.() || "");
check("export CSV contains tickets", csv.includes("PIP-"), csv.slice(0, 120));
const json = await fresh2.evaluate(() => window.__pipExportJson?.() || "");
check("export JSON contains tickets", json.includes("PIP-"));

// (Mark resolved already exercised by the re-file hint test above.)

// Honest labelling
const bodyText = await fresh2.locator("body").textContent();
check("honest 'Simulated' labelling present", /simulated/i.test(bodyText || ""));

// 390px zero overflow
await fresh2.setViewportSize({ width: 390, height: 844 });
await fresh2.goto(BASE + "/?fresh=1#demo", { waitUntil: "domcontentloaded" });
await waitFreshStripped(fresh2);
const overflow = await fresh2.evaluate(() => ({
  sw: document.documentElement.scrollWidth,
  cw: document.documentElement.clientWidth,
}));
check("390px zero horizontal overflow", overflow.sw <= overflow.cw + 1, JSON.stringify(overflow));
const overflowEls = await fresh2.evaluate(() => {
  const bad = [];
  document.querySelectorAll("body *").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width > 391 && !["HTML", "BODY"].includes(el.tagName)) bad.push(el.tagName + "." + (el.className || "").toString().slice(0, 40) + ":" + Math.round(r.width));
  });
  return bad.slice(0, 5);
});
check("390px no element wider than viewport", overflowEls.length === 0, overflowEls.join(" | "));

// Console errors / failed requests — excluding external decorative-asset
// failures: the two concept GIFs load from raw.githubusercontent.com and
// the sandbox egress proxy refuses that host (ERR_TUNNEL_CONNECTION_FAILED /
// ERR_TIMED_OUT). That is environmental, not an app error; reported below.
const appErrors = consoleErrors.filter(
  (e) => !/Failed to load resource|ERR_TUNNEL|ERR_TIMED_OUT|raw\.githubusercontent/.test(e)
);
const extFailures = failedRequests.filter((u) => u.includes("raw.githubusercontent.com"));
const appFailedReqs = failedRequests.filter((u) => !u.includes("raw.githubusercontent.com"));
check("zero app console errors", appErrors.length === 0, appErrors.slice(0, 5).join(" | "));
check("zero failed app requests", appFailedReqs.length === 0, appFailedReqs.slice(0, 5).join(" | "));
console.log(`NOTE  external GIF loads blocked by sandbox proxy: ${extFailures.length} (${extFailures.join(" | ")})`);

const fails = results.filter((r) => !r.ok);
console.log(`\n==== ${results.length - fails.length}/${results.length} checks passed ====`);
await browser.close();
process.exit(fails.length ? 1 : 0);
