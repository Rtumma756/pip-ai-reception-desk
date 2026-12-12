// Phase 8 D-38 fix-round builder probe: Sam single-Friday
// benign unknown frame (only-friday / friday-world /
// all-friday-everything / nothing-but-friday) clarifies —
// Friday affirms only as the plain cancel object — plus
// final-day wins at Sam (cancel-friday-thursday), midday /
// noon / midnight exact 12:00 clocks at every beat, boss
// deference family in the leak guard (address commits),
// handoff stated-value audit, bare trailing hour + lone
// wrong-action benign-token audit, and LOW matching
// unknown-frame / supersede / hrs-clock / bare-no-correction
// finals. Every D-38 example from independent D-37 re-QA at
// confirmAM/PM, cancel, move, neg, slot, handoff + several
// hundred fresh unseen, E2E voice (stubbed SpeechRecognition,
// headless, no mic), 390px, zero console errors. No Vercel
// calls (upload 429). Run: node
// scripts/verify-phase8-d38-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3161";
const results = []; const consoleErrors = [];
function check(name, ok, detail = "") { results.push({ name, ok }); if (!ok) console.log(`FAIL  ${name}${detail ? " — " + detail : ""}`); }
const browser = await chromium.launch();
async function newPage({ seed = null, width = 1280 } = {}) {
  const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
  await page.clock.install({ time: new Date("2026-12-11T15:08:00Z") });
  await page.addInitScript((s) => {
    localStorage.setItem("pip-tour-seen-v1", "1");
    if (s) localStorage.setItem("pip-tickets-v1", JSON.stringify(s));
    window.__nextPhrase = "";
    class StubSR { start() { const p = window.__nextPhrase; setTimeout(() => { if (this.onresult && p) this.onresult({ results: [{ 0: { transcript: p }, isFinal: true }] }); }, 30); } stop() {} abort() {} }
    window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
  }, seed);
  await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__pipMatchSpeech === "function", null, { timeout: 15000 });
  return { ctx, page };
}
const tickets = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("pip-tickets-v1") || "[]"));
async function speak(page, phrase) {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  const mic = page.locator(".mic-btn").last();
  if (/Listening/.test(await mic.innerText())) { await mic.click(); await page.waitForTimeout(150); }
  await mic.click(); await page.waitForTimeout(450);
}
const CASES = [];
const add = (beat, arr, want, cls) => arr.forEach((s) => CASES.push([beat, s, want, cls]));
const N = (beat, arr, cls = "rejected") => add(beat, arr, null, cls);
const S = (beat, arr) => add(beat, arr, "*", "clear");
const BEATS = ["confirmAM", "confirmPM", "samconfirm", "moveAM", "movePM", "neg", "slot", "handoff"];
const PREFIX = {
  confirmAM: "yes book it, ", confirmPM: "yes book it, ",
  samconfirm: "yes cancel it, ", moveAM: "yes move it, ",
  movePM: "yes move it, ", neg: "today at three, ",
  slot: "thursday morning, ", handoff: "get someone, ",
};
const atEveryBeat = (finals, cls = "rejected") => {
  for (const f of finals) for (const b of BEATS)
    N(b, [PREFIX[b] + f], b === "handoff" ? "leak" : cls);
};

/* 1 HIGH Sam residual: single Friday in benign unknown frame
   clarifies; plain cancel object commits; final day wins */
N("samconfirm", [
  "yes cancel it, only friday", "yes cancel it, friday world",
  "yes cancel it, all friday everything", "yes cancel it, nothing but friday",
  "only friday, yes cancel it", "cancel friday thursday",
  "cancel thursday friday", "yes cancel it friday monday",
  "cancel friday and thursday", "cancel friday monday",
  "yes cancel it, friday energy", "yes cancel it, friday vibes only",
  "yes cancel it, friday mood", "yes cancel it, friday squad",
  "yes cancel it, friday only", "friday, yes cancel it",
  "friday yes cancel it", "yes friday cancel it",
  "friday appointment is my jam, yes cancel it",
  "move friday to thursday morning", "book friday, yes cancel it",
  "only friday morning, yes cancel it", "nothing but friday morning",
  "all friday", "friday everything", "friday world please",
  "yes cancel it, only friday morning", "cancel the friday appointment thursday",
  "yes cancel it, friday at eleven energy", "keep friday, yes cancel it",
  "yes cancel it, not friday", "cancel everything except friday",
]);
S("samconfirm", [
  "cancel friday", "cancel it friday", "cancel the friday appointment",
  "cancel my friday appointment", "yes cancel it friday",
  "cancel friday please", "cancel friday at eleven",
  "cancel it on friday", "cancel it friday at eleven",
  "yes cancel the friday appointment please", "friday appointment cancel it",
  "the friday appointment yes cancel it", "cancel it the friday one",
  "cancelling friday", "please cancel friday morning",
  "cancel friday morning please", "yes cancel it on friday morning",
  "cancel my appointment friday", "cancel friday december eleventh",
  "friday cancellation please", "yes please cancel it",
  "only friday, actually yes cancel it",
  "friday energy, actually yes cancel it",
  "nothing but friday, actually yes cancel it",
  "not thursday, cancel friday",
]);
N("samconfirm", ["only friday, actually book it", "friday world, actually move it",
  "cancel friday afternoon", "cancel friday at ten", "cancel friday at twelve"]);
/* same frames at every other beat clarify (non-offered value) */
atEveryBeat(["only friday", "friday world", "all friday everything",
  "nothing but friday", "friday energy", "friday vibes only",
  "friday mood", "friday only"]);

/* 2 HIGH midday/noon/midnight exact 12:00 clock, every beat */
for (const w of ["midday", "noon", "midnight"]) {
  N("confirmAM", [`book it at ${w}`, `yes book it at ${w}`, `book it ${w}`]);
  N("confirmPM", [`book it at ${w}`]);
  N("moveAM", [`move it at ${w}`]);
  N("movePM", [`move it at ${w}`]);
  N("samconfirm", [`cancel it at ${w}`, `yes cancel it at ${w}`]);
  N("slot", [`thursday at ${w}`, `thursday morning at ${w}`]);
  N("neg", [`today at ${w}`, `tomorrow at ${w}`]);
  N("handoff", [`get someone at ${w}`, `get someone, ${w}`], "leak");
}
S("confirmAM", ["book it at noon, actually yes book it",
  "book it at midday, actually thursday morning book it"]);
S("samconfirm", ["cancel it at midday, actually yes cancel it"]);
S("handoff", ["get someone at noon, actually get someone"]);
N("confirmAM", ["book it at midday, actually move it",
  "thursday morning noon and night if i can"]);
S("confirmAM", ["thursday morning noon and night"]);
add("slot", ["thursday morning noon and night"], "~morning", "clear");
N("samconfirm", ["friday noon and night", "yes cancel it, noon and night"]);

/* 3 MEDIUM boss deference every beat; address commits */
atEveryBeat(["you are the boss", "youre the boss", "boss",
  "the boss", "big boss", "boss man", "boss decides", "captain",
  "the boss has spoken", "you are the boss please"], "leak");
for (const f of ["you are the boss", "youre the boss"]) {
  S("confirmAM", [`${f}, actually yes book it`]);
  N("confirmAM", [`${f}, actually move it`, `${f}, actually cancel it`]);
  S("samconfirm", [`${f}, actually yes cancel it`]);
  N("samconfirm", [`${f}, actually book it`]);
  S("moveAM", [`${f}, actually yes move it`]);
  S("handoff", [`${f}, actually get someone`]);
}
S("confirmAM", ["yes boss book it", "boss, yes book it", "boss book it please"]);
S("samconfirm", ["yes boss cancel it", "boss, yes cancel it"]);
S("handoff", ["boss, get someone", "yes boss get someone"]);
N("samconfirm", ["boss book it", "yes boss book it"]);
N("moveAM", ["boss cancel it", "yes boss cancel it"]);
N("confirmAM", ["boss move it", "yes boss move it"]);

/* 4 MEDIUM handoff stated-value audit */
N("handoff", ["get someone at noon", "get someone at midday",
  "get someone at midnight", "get someone at twelve",
  "get someone twelve", "get someone eleven", "get someone 12",
  "get someone at three", "get someone thursday morning",
  "get someone friday", "get someone tomorrow at ten",
  "get someone at 10am", "get someone at ten thirty",
  "get someone at 1030 hrs", "get someone morning",
  "get someone at 11 hrs", "get someone five"], "leak");
S("handoff", ["get someone please", "a human please", "get someone today",
  "yes get someone", "get someone, actually get someone"]);

/* 5 benign-token audit: bare trailing hour + lone wrong action */
N("confirmAM", ["book it twelve", "book it eleven", "book it five",
  "book it three", "book it two", "book it nine", "book it 12",
  "book it 3", "yes book it twelve", "thursday morning twelve",
  "cancel it eleven", "cancel it 11", "move it ten", "book it eight"]);
S("confirmAM", ["book it ten", "book it at ten"]);
N("confirmPM", ["book it three", "book it ten", "book it twelve",
  "cancel it two", "move it two"]);
S("confirmPM", ["book it two"]);
N("samconfirm", ["cancel it twelve", "cancel it ten", "cancel it three",
  "book it eleven", "book it five", "move it friday", "book it 11"]);
S("samconfirm", ["cancel it eleven", "cancel it 11"]);
N("moveAM", ["move it twelve", "move it eleven", "book it ten",
  "cancel it ten", "book it five"]);
S("moveAM", ["move it ten"]);
add("slot", ["book it two"], "~afternoon", "clear");
N("slot", ["thursday morning twelve", "book it five", "cancel it ten"]);
add("neg", ["book it three"], "~3:00", "clear");
add("neg", ["book it ten"], "~10:00", "clear");
N("neg", ["book it twelve", "book it five", "cancel it three"]);

/* 6 LOW matching unknown-frame / only / nothing-but finals */
for (const f of ["thursday morning vibes only", "thursday morning energy",
    "thursday morning mood", "thursday morning squad",
    "thursday morning only", "only thursday morning",
    "nothing but thursday morning", "thursday morning world"]) {
  S("confirmAM", [f]); S("moveAM", [f]);
  add("slot", [f], "~morning", "clear");
}
for (const f of ["thursday afternoon energy", "only thursday afternoon",
    "thursday afternoon vibes only", "nothing but thursday afternoon"]) {
  S("confirmPM", [f]); S("movePM", [f]);
  add("slot", [f], "~afternoon", "clear");
}
add("neg", ["today energy", "today vibes", "only today",
  "nothing but today", "today mood"], "~3:00", "clear");
add("neg", ["tomorrow energy", "only tomorrow"], "~10:00", "clear");
S("confirmAM", ["yes book it, thursday morning energy",
  "yes book it, only thursday morning"]);
N("confirmAM", ["thursday afternoon energy", "only thursday afternoon",
  "maybe thursday morning energy", "thursday morning energy if i can"]);
N("samconfirm", ["thursday morning energy", "only thursday morning"]);

/* 7 LOW supersede after unknown frame / deference */
S("confirmAM", ["friday energy, actually yes book it",
  "friday vibes only, actually yes book it",
  "only friday, actually yes book it",
  "nothing but friday, actually yes book it",
  "friday world, actually thursday morning book it",
  "you decide, actually yes book it",
  "decide for me, actually yes book it",
  "your shout, actually yes book it",
  "rain check, actually yes book it"]);
add("slot", ["friday energy, actually thursday morning",
  "only friday, actually thursday morning"], "~morning", "clear");
S("samconfirm", ["you decide, actually yes cancel it",
  "your shout, actually yes cancel it"]);
S("moveAM", ["you decide, actually yes move it"]);
S("handoff", ["you decide, actually get someone",
  "friday energy, actually get someone"]);
N("confirmAM", ["you decide, actually move it",
  "friday energy, actually cancel it", "you decide, actually get someone"]);
N("samconfirm", ["you decide, actually book it"]);

/* 8 LOW matching hrs/h clocks; mismatching clarify */
S("confirmAM", ["book it at 1030 hrs", "book it at 10:30 hrs",
  "book it at 1030h", "book it at 1030 hr", "book it at ten thirty hrs",
  "book it at 10 30 hrs"]);
N("confirmAM", ["book it at 1430 hrs", "book it at 10 hrs",
  "book it at 11 hrs", "book it at 1045 hrs", "book it at 1230 hrs"]);
S("confirmPM", ["book it at 1400 hrs", "book it at 14 hrs",
  "book it at 1400h"]);
N("confirmPM", ["book it at 1500 hrs", "book it at 1030 hrs"]);
S("samconfirm", ["cancel it at 1100 hrs", "cancel it at 11 hrs",
  "cancel it at 1100h", "cancel it at eleven hrs"]);
N("samconfirm", ["cancel it at 1030 hrs", "cancel it at 12 hrs"]);
add("neg", ["today at 1500 hrs", "today at 15 hrs"], "~3:00", "clear");
add("neg", ["tomorrow at 1000 hrs", "tomorrow at 10 hrs"], "~10:00", "clear");
N("neg", ["today at 1400 hrs", "tomorrow at 1100 hrs"]);
add("slot", ["thursday at 1030 hrs"], "~morning", "clear");
N("slot", ["thursday at 1230 hrs", "wednesday at 1030 hrs"]);
S("confirmAM", ["book it at 1430 hrs, actually yes book it"]);

/* 9 LOW bare-no correction between single stated values */
add("slot", ["friday, no thursday morning", "monday, no thursday morning",
  "wednesday morning, no thursday morning",
  "thursday afternoon, no thursday morning"], "~morning", "clear");
add("slot", ["friday, no thursday afternoon"], "~afternoon", "clear");
add("slot", ["friday energy, no thursday morning",
  "only friday, no thursday morning"], "~morning", "clear");
S("confirmAM", ["friday, no thursday morning"]);
N("slot", ["friday, no friday", "yes book it, no thursday morning"]);
N("samconfirm", ["friday, no thursday morning"]);

/* 10 hedge/conditional/third-party/keep sample stays clarifying */
N("confirmAM", ["yes book it if my shift allows", "probably book it thursday morning",
  "yes book it, maybe not", "keep it as is", "my husband said yes book it",
  "only thursday morning if i can", "book it at midday if possible"]);
N("samconfirm", ["probably cancel it", "yes cancel it, actually keep it",
  "keep the appointment", "my wife said cancel it", "only friday if i can"]);
N("neg", ["today at three if traffic allows", "probably today at three"]);
N("slot", ["probably thursday morning", "thursday morning, my boss said so"]);
N("handoff", ["probably get someone", "my sister said get someone"], "leak");
S("confirmAM", ["yes please book thursday morning", "go ahead book it thursday morning"]);

const byBeat = {};
for (const c of CASES) (byBeat[c[0]] ||= []).push(c);
const stats = { rejected: 0, leak: 0, clearTotal: 0, clearOk: 0, matcher: 0 };
async function runBeat(page, beat) {
  for (const [, spoken, want, cls] of byBeat[beat] || []) {
    const got = await page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
    stats.matcher++;
    const ok = want === null ? got === null : want === "*" ? got !== null
      : want.split("|").some((w) => (got ?? "").toLowerCase().includes(w.slice(1)));
    if (!ok && want === null && cls === "rejected") stats.rejected++;
    if (!ok && want === null && cls === "leak") stats.leak++;
    if (cls === "clear") { stats.clearTotal++; if (ok) stats.clearOk++; }
    check(`${beat} [${cls}] "${spoken}" -> ${want}`, ok, `got ${JSON.stringify(got)}`);
  }
}
async function mayaTo(page, slotChip) {
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  for (const n of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042"])
    await page.getByRole("button", { name: n, exact: true }).click();
  await page.waitForTimeout(200);
  if (slotChip) { await page.getByRole("button", { name: slotChip, exact: true }).click(); await page.waitForTimeout(250); }
}
async function samTo(page, chip) {
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click(); await page.waitForTimeout(250);
  if (chip === "cancel") { await speak(page, "could you cancel it"); await page.waitForTimeout(300); }
  else if (chip) { await page.getByRole("button", { name: chip, exact: true }).click(); await page.waitForTimeout(250); }
}
{
  const { ctx, page } = await newPage();
  await mayaTo(page, null); await runBeat(page, "slot");
  await page.getByRole("button", { name: "Thursday morning works", exact: true }).click(); await page.waitForTimeout(250);
  await runBeat(page, "confirmAM");
  await speak(page, "yes please book it"); await page.waitForTimeout(400);
  await runBeat(page, "neg");
  await speak(page, "today at 3pm"); await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("E2E neg clear 3pm callback stored", ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")));
  await ctx.close();
}
{ const { ctx, page } = await newPage(); await mayaTo(page, "Thursday afternoon"); await runBeat(page, "confirmPM"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "cancel"); await runBeat(page, "samconfirm"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "Move it to Thursday morning"); await runBeat(page, "moveAM"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "Move it to Thursday afternoon"); await runBeat(page, "movePM"); await ctx.close(); }
{
  const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click(); await page.waitForTimeout(300);
  await runBeat(page, "handoff"); await ctx.close();
}
/* E2E voice */
async function e2eMaya(slotChip, phrase, shouldAdvance) {
  const f = await newPage(); await mayaTo(f.page, slotChip);
  const before = await tickets(f.page);
  await speak(f.page, phrase); await f.page.waitForTimeout(300);
  const body = await f.page.locator("body").innerText();
  const ts = await tickets(f.page);
  const advanced = body.includes("Would a callback");
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
    JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null]));
  check(`E2E maya "${phrase}"`, shouldAdvance ? (advanced && ts.some((t) => /Thursday/.test(t.slot || ""))) : (!advanced && unchanged),
    `advanced=${advanced} tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
  await f.ctx.close();
}
for (const p of ["book it at midday", "book it at noon",
    "yes book it, you are the boss", "yes book it, boss",
    "book it twelve", "book it at 1430 hrs",
    "yes book it, only friday", "friday energy"])
  await e2eMaya("Thursday morning works", p, false);
await e2eMaya("Thursday morning works", "book it at 1030 hrs", true);
await e2eMaya("Thursday morning works", "thursday morning vibes only", true);
await e2eMaya("Thursday morning works", "you are the boss, actually yes book it", true);
await e2eMaya("Thursday afternoon", "book it at 1400 hrs", true);
await e2eMaya("Thursday afternoon", "book it at midday", false);
await e2eMaya("Thursday afternoon", "only thursday afternoon", true);
async function e2eSam(phrase, shouldCancel) {
  const f = await newPage(); await samTo(f.page, "cancel");
  const before = await tickets(f.page);
  await speak(f.page, phrase); await f.page.waitForTimeout(300);
  const ts = await tickets(f.page);
  const cancelled = ts.some((t) => t.status === "Cancelled" || t.status === "Callback logged");
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot]));
  check(`E2E sam "${phrase}"`, shouldCancel ? cancelled : (!cancelled && unchanged),
    `tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
  await f.ctx.close();
}
for (const p of ["yes cancel it, only friday", "yes cancel it, friday world",
    "cancel friday thursday", "cancel it at midday",
    "yes cancel it, you are the boss", "only friday, yes cancel it",
    "yes cancel it, nothing but friday"])
  await e2eSam(p, false);
await e2eSam("cancel it at 1100 hrs", true);
await e2eSam("yes please cancel it", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, only friday", "yes, you are the boss",
    "yes, boss", "yes, friday energy"]) {
  const f = await newPage({ seed: [seedTicket] });
  await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
  await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
  await speak(f.page, phrase); await f.page.waitForTimeout(300);
  const body = await f.page.locator(".callback-scene").innerText().catch(() => "");
  const ts = await tickets(f.page);
  check(`E2E callback "${phrase}" resolves nothing`,
    /didn't match/.test(body) && ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt, `status=${ts[0].status}`);
  await f.ctx.close();
}
{
  const f = await newPage({ seed: [seedTicket] });
  await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
  await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
  await speak(f.page, "yes please"); await f.page.waitForTimeout(400);
  const ts = await tickets(f.page);
  check("E2E callback clear resolves", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt);
  await f.ctx.close();
}
{
  const { ctx, page } = await newPage({ width: 390 });
  await mayaTo(page, "Thursday morning works");
  await page.getByRole("button", { name: "Yes, that's perfect", exact: true }).click();
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("390px zero overflow", overflow <= 0, `overflow=${overflow}`);
  await ctx.close();
}
const realErrors = consoleErrors.filter((e) => !/pip-demo\.gif|pip-mascot\.gif|Failed to load resource/.test(e));
check("zero console/page errors", realErrors.length === 0, realErrors.join(" ; ").slice(0, 200));
const fails = results.filter((r) => !r.ok);
console.log(`\nD-38 fixround probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
