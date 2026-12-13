// PIP D-W6 INDEPENDENT spot re-QA probe (fresh variants, own cases).
// Headless Chromium, stubbed SpeechRecognition plainly (real voice/mic/
// iOS Safari = user's batched phone test), external routes aborted,
// clock fixed 2026-12-11T15:08Z.
// Run: node scripts/verify-dw6-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = (process.argv[2] || "http://localhost:3259").replace(/\/$/, "");
const results = [];
const allErrors = [];
const check = (grp, n, ok, d = "") => {
  results.push({ grp, n, ok: !!ok });
  console.log(`${ok ? "PASS" : "FAIL"}  [${grp}] ${n}${d ? " — " + d : ""}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const OPS = "pip-operations-v1";
const FRONT = "pip-frontdesk-v1";

async function freshPage(store = {}, opts = {}) {
  const ctx = await browser.newContext({
    timezoneId: "America/Toronto",
    viewport: opts.viewport || { width: 1440, height: 950 },
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => allErrors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().startsWith("Failed to load resource"))
      allErrors.push("console: " + m.text());
  });
  await page.clock.install({ time: new Date("2026-12-11T15:08:00Z") });
  await page.addInitScript((inj) => {
    window.__nextPhrase = "";
    class StubSR {
      start() { const p = window.__nextPhrase; setTimeout(() => { if (this.onresult && p) this.onresult({ results: [{ 0: { transcript: p }, isFinal: true }] }); }, 30); }
      stop() {} abort() {}
    }
    window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
    try {
      if (!sessionStorage.getItem("__dw6_injected")) {
        for (const [k, v] of Object.entries(inj))
          localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
        sessionStorage.setItem("__dw6_injected", "1");
      }
      localStorage.setItem("pip-tour-seen-v1", "1");
      localStorage.setItem("pip-privacy-seen-v1", "1");
    } catch { /* ignore */ }
  }, store);
  await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" }).catch(() => {});
  await page.waitForFunction(
    () => window.__pipOps && window.__pipFront, null, { timeout: 30000 },
  ).catch(() => {});
  await sleep(500);
  return { ctx, page };
}
const settle = async (page) => {
  await page.waitForFunction(
    () => window.__pipOps && window.__pipFront, null, { timeout: 30000 },
  ).catch(() => {});
  await sleep(500);
};
const hook = (page, h) => page.evaluate((x) => window[x]?.() ?? null, h);
const clone = (o) => JSON.parse(JSON.stringify(o));

// --- genuine first visit seeds normally ---
{
  const { ctx, page } = await freshPage();
  const ops = await hook(page, "__pipOps");
  const front = await hook(page, "__pipFront");
  check("first-visit", "ops seeds: Maya active, Grace revoked",
    ops?.consents?.some((c) => c.patient === "Maya Patel" && c.status === "active") &&
    ops?.consents?.some((c) => c.patient === "Grace Liu" && c.status === "revoked"),
    JSON.stringify(ops?.consents?.map((c) => [c.patient, c.status])));
  check("first-visit", "front seeds: Tom opted out, outreach NOT paused",
    front?.optOuts?.includes("Tom Becker") && !front?.outreachPaused,
    JSON.stringify({ o: front?.optOuts, p: !!front?.outreachPaused }));
  var seedFront = clone(front);
  await ctx.close();
}

// --- present-but-corrupt store strings: ops fails closed, front pauses ---
for (const v of ["", " ", "null", "[]"]) {
  const label = JSON.stringify(v);
  {
    const { ctx, page } = await freshPage({ [OPS]: v });
    const ops = await hook(page, "__pipOps");
    check("ops-store", `ops=${label}: consents [] (no seed resurrection)`,
      Array.isArray(ops?.consents) && ops.consents.length === 0,
      `consents=${ops?.consents?.length}`);
    await ctx.close();
  }
  {
    const { ctx, page } = await freshPage({ [FRONT]: v });
    const front = await hook(page, "__pipFront");
    check("front-store", `front=${label}: outreach paused, seed opt-out preserved`,
      front?.outreachPaused === true && front?.optOuts?.includes("Tom Becker"),
      JSON.stringify({ o: front?.optOuts, p: !!front?.outreachPaused }));
    await ctx.close();
  }
}

// --- blank / non-string opt-out entries pause; valid names preserved ---
const optCases = [
  [[null], []],
  [[""], []],
  [[" "], []],
  [[123], []],
  [[{}], []],
  [["Maya Patel", "", "Tom Becker"], ["Maya Patel", "Tom Becker"]],
  [["Sam Rivera", null], ["Sam Rivera"]],
  [["Nadia Hassan", "  ", 42], ["Nadia Hassan"]],
];
for (const [entries, preserved] of optCases) {
  const store = clone(seedFront);
  store.optOuts = entries;
  delete store.outreachPaused;
  const { ctx, page } = await freshPage({ [FRONT]: store });
  const front = await hook(page, "__pipFront");
  check("optouts", `optOuts=${JSON.stringify(entries)}: paused + names preserved, no blanks kept`,
    front?.outreachPaused === true &&
    preserved.every((n) => front.optOuts.includes(n)) &&
    front.optOuts.every((n) => typeof n === "string" && n.trim()),
    JSON.stringify({ o: front?.optOuts, p: !!front?.outreachPaused }));
  await ctx.close();
}
// healthy list must not false-pause
{
  const store = clone(seedFront);
  store.optOuts = ["Tom Becker", "Maya Patel"];
  delete store.outreachPaused;
  const { ctx, page } = await freshPage({ [FRONT]: store });
  const front = await hook(page, "__pipFront");
  check("optouts", "healthy optOuts: NOT paused, names intact",
    !front?.outreachPaused && front.optOuts.length === 2,
    JSON.stringify({ o: front?.optOuts, p: !!front?.outreachPaused }));
  await ctx.close();
}

// --- revoke -> store becomes "" -> reload: no resurrection ---
{
  const { ctx, page } = await freshPage();
  await page.getByRole("button", { name: /Revoke consent for Maya Patel/ }).first().click();
  await sleep(600);
  let ops = await hook(page, "__pipOps");
  check("revoke", "UI revoke: Maya revoked in store",
    ops?.consents?.find((c) => c.patient === "Maya Patel")?.status === "revoked");
  await page.evaluate((k) => localStorage.setItem(k, ""), OPS);
  await page.reload({ waitUntil: "domcontentloaded" }).catch(() => {});
  await settle(page);
  ops = await hook(page, "__pipOps");
  check("revoke", 'revoke -> ops="" -> reload: consents [], Maya NOT active again',
    Array.isArray(ops?.consents) && ops.consents.length === 0,
    `consents=${JSON.stringify(ops?.consents)}`);
  // second reload: still fail-closed (app must not re-seed on save)
  await page.reload({ waitUntil: "domcontentloaded" }).catch(() => {});
  await settle(page);
  ops = await hook(page, "__pipOps");
  check("revoke", "second reload still fail-closed",
    Array.isArray(ops?.consents) && ops.consents.length === 0);
  await ctx.close();
}

// --- front "" persists paused across reloads ---
{
  const { ctx, page } = await freshPage({ [FRONT]: "" });
  await page.reload({ waitUntil: "domcontentloaded" }).catch(() => {});
  await settle(page);
  const front = await hook(page, "__pipFront");
  check("front-store", 'front="" reload: still paused (no self-heal to unpaused)',
    front?.outreachPaused === true);
  await ctx.close();
}

// --- resume after pause: opt-outs still excluded from outreach ---
{
  const store = clone(seedFront);
  store.optOuts = ["Maya Patel", ""];
  delete store.outreachPaused;
  const { ctx, page } = await freshPage({ [FRONT]: store });
  let front = await hook(page, "__pipFront");
  check("resume", "mixed valid+blank starts paused", front?.outreachPaused === true);
  // outreach attempt while paused sends to nobody
  await page.getByRole("button", { name: /Send simulated recall outreach to all due/ }).first().click();
  await sleep(600);
  front = await hook(page, "__pipFront");
  check("resume", "send-all while paused: nobody contacted",
    front.records.filter((r) => r.kind === "recall")
      .every((r) => !r.state.startsWith("Simulated outreach sent")));
  await page.getByRole("button", { name: /Staff reviewed opt-out list/ }).first().click();
  await sleep(600);
  front = await hook(page, "__pipFront");
  check("resume", "staff resume clears pause, Maya opt-out kept",
    !front?.outreachPaused && front.optOuts.includes("Maya Patel"),
    JSON.stringify({ o: front?.optOuts, p: !!front?.outreachPaused }));
  await page.getByRole("button", { name: /Send simulated recall outreach to all due/ }).first().click();
  await sleep(600);
  front = await hook(page, "__pipFront");
  const maya = front.records.find((r) => r.id === "front-recall-maya");
  const sam = front.records.find((r) => r.id === "front-recall-sam");
  check("resume", "send-all after resume: Maya (opted out) excluded, Sam sent",
    maya.state.startsWith("Recall due") && sam.state.startsWith("Simulated outreach sent"),
    `maya=${maya.state} | sam=${sam.state}`);
  await page.reload({ waitUntil: "domcontentloaded" }).catch(() => {});
  await settle(page);
  front = await hook(page, "__pipFront");
  check("resume", "reload after resume: pause stays cleared, opt-out persists",
    !front?.outreachPaused && front.optOuts.includes("Maya Patel"));
  await ctx.close();
}

// --- viewports: zero horizontal overflow ---
for (const w of [390, 834, 1440]) {
  const { ctx, page } = await freshPage({}, { viewport: { width: w, height: 900 } });
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("viewport", `${w}px zero horizontal overflow`, overflow <= 0, `overflow=${overflow}`);
  await ctx.close();
}

check("console", "zero console/page errors across probe", allErrors.length === 0,
  allErrors.slice(0, 3).join(" | "));
await browser.close();
const pass = results.filter((r) => r.ok).length;
console.log(`\nD-W6 independent probe: ${pass}/${results.length} PASS`);
process.exit(pass === results.length ? 0 : 1);
