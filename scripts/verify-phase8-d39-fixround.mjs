// Phase 8 D-39 fix-round probe: Sam evaluative/chant Friday,
// stated relative-time finals, authority-noun deference,
// handoff stated-time leak, LOW widening; every D-39 QA
// example at confirmAM/PM, cancel, move, neg, slot, handoff
// plus fresh unseen rotations; E2E stubbed
// SpeechRecognition (headless, no mic claimed), 390px, zero
// console errors. No Vercel calls (upload 429).
// Run: node scripts/verify-phase8-d39-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3163";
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
const atEveryBeat = (finals, cls = "rejected", skip = []) => {
  for (const f of finals) for (const b of BEATS)
    if (!skip.includes(b)) N(b, [PREFIX[b] + f], b === "handoff" ? "leak" : cls);
};

/* 1 Sam evaluative/vocative Friday: preference frame, never
   the plain cancel object; matching Thursday evaluative
   affirms/resolves at every other beat (value-aware). */
const EVAL = ["baby", "love", "great", "perfect", "lovely",
  "wonderful", "amazing", "brilliant", "fantastic", "awesome",
  "excellent", "darling", "honey", "sweetie", "dear",
  "gorgeous", "beautiful", "superb", "splendid", "terrific",
  "fabulous", "marvellous", "delightful", "pleasant",
  "cracking", "ace", "magic", "grand", "sweet", "neat",
  "ideal", "cool", "stellar", "outstanding", "incredible",
  "phenomenal", "dreamy", "good", "nice"];
for (const e of EVAL) {
  N("samconfirm", [`yes cancel it, friday ${e}`]);
  S("confirmAM", [`thursday morning ${e}`]);
}
for (const e of ["baby", "great", "perfect", "love", "darling", "stellar"]) {
  N("samconfirm", [`cancel it friday ${e}`, `friday ${e}, yes cancel it`,
    `yes cancel it, friday is ${e}`, `yes cancel it, friday ${e} please`,
    `cancel friday ${e}`]);
  N("confirmAM", [`yes book it, friday ${e}`, `friday ${e}`]);
  N("confirmPM", [`yes book it, thursday morning ${e}`]);
  N("movePM", [`yes move it, thursday morning ${e}`]);
  N("handoff", [`get someone, friday ${e}`, `get someone friday ${e}`], "leak");
  S("confirmAM", [`yes book it, thursday morning ${e}`,
    `thursday morning ${e} please`]);
  S("confirmPM", [`thursday afternoon ${e}`]);
  S("moveAM", [`thursday morning ${e}`]);
  S("slot", [`thursday morning ${e}`]);
  S("neg", [`today ${e}`]);
}
N("samconfirm", ["yes cancel it, friday great baby",
  "yes cancel it, friday baby great", "yes cancel it, friday so great",
  "yes cancel it, friday really perfect", "yes cancel it, friday love you",
  "yes cancel it, this friday", "yes cancel it, that friday",
  "friday is great, yes cancel it", "great friday, yes cancel it"]);
S("samconfirm", ["cancel my friday please", "cancel friday morning",
  "cancel friday at eleven", "cancel this friday", "cancel that friday",
  "cancel the friday one please", "cancel friday one",
  "cancel friday thank you", "cancel my friday morning appointment",
  "cancel friday december eleventh", "cancel it on friday the eleventh",
  "yes cancel it, friday morning", "yes cancel it, friday at eleven",
  "cancel it, friday", "friday baby, actually yes cancel it",
  "friday great, actually yes cancel it",
  "friday darling, actually yes cancel it"]);

/* 2 Repeated-day chant: preference frame, value-aware. */
N("samconfirm", ["yes cancel it, friday friday",
  "yes cancel it, friday friday friday", "cancel it friday friday",
  "friday friday, yes cancel it", "cancel friday friday friday",
  "yes cancel it, morning morning"]);
for (const b of ["confirmAM", "confirmPM", "moveAM", "movePM", "slot"])
  N(b, [PREFIX[b] + "friday friday", PREFIX[b] + "monday monday"]);
N("handoff", ["get someone friday friday", "get someone, monday monday"], "leak");
N("neg", ["today at three, friday friday"]);
N("confirmAM", ["thursday thursday"]);
S("confirmAM", ["thursday morning thursday morning",
  "yes book it, thursday thursday", "friday friday, actually yes book it"]);
S("slot", ["thursday morning thursday morning", "morning morning",
  "not thursday morning, thursday afternoon instead"]);
N("neg", ["today today"]);
S("samconfirm", ["friday friday, actually yes cancel it"]);

/* 3 Stated relative-time finals: value components at every
   beat; matching part/week may affirm, non-offered clarifies. */
atEveryBeat(["this morning", "this evening", "tonight",
  "yesterday", "yesterday morning", "end of day",
  "end of the day", "close of business", "close of day",
  "first thing", "in ten minutes", "in five minutes",
  "in thirty minutes", "in an hour", "in two hours",
  "within ten minutes", "ten minutes from now", "this weekend",
  "weekend", "tomorrow evening"]);
atEveryBeat(["this afternoon"], "rejected", ["neg"]);
atEveryBeat(["this week"], "rejected", ["neg", "samconfirm"]);
atEveryBeat(["early morning", "late morning", "mid morning"],
  "rejected", ["slot"]);
atEveryBeat(["late afternoon", "early afternoon"], "rejected", ["slot"]);
N("confirmAM", ["book it this morning", "book it end of day",
  "book it first thing", "book it in ten minutes", "book it tonight",
  "book it yesterday", "book it this week", "book it this afternoon"]);
N("slot", ["thursday morning, this morning", "thursday morning, tonight",
  "thursday morning, yesterday", "thursday morning, this week",
  "thursday afternoon, this afternoon", "thursday morning first thing",
  "first thing thursday morning"]);
N("neg", ["today at three, end of day", "today at three, first thing",
  "today at three, tonight", "today at three, this morning",
  "today at three, in ten minutes", "today at three, yesterday"]);
S("neg", ["today at three, this afternoon", "today at three, this week",
  "today at three please"]);
S("samconfirm", ["yes cancel it, this week"]);
S("confirmAM", ["end of day, actually yes book it",
  "this morning, actually thursday morning book it",
  "tonight, actually yes book it", "first thing, actually yes book it",
  "in ten minutes, actually yes book it",
  "not tonight, thursday morning book it",
  "not this morning, thursday morning book it"]);
S("slot", ["early morning", "late afternoon"]);

/* 4 Authority-noun deference family at every beat; address
   inside clear speech commits; marker final supersedes. */
const AUTH = ["boss", "chief", "captain", "manager", "king",
  "queen", "leader", "director", "supervisor", "governor",
  "president", "principal", "commander", "general", "colonel",
  "sergeant", "officer", "master", "lord", "lady", "dealer",
  "judge"];
for (const a of AUTH) atEveryBeat([`${a} decides`], "leak");
for (const a of ["captain", "manager", "king", "queen", "chief",
    "leader", "director", "governor"]) {
  atEveryBeat([`the ${a} decides`, `${a} chose`, `${a} will decide`,
    `let ${a} decide`, `let the ${a} decide`, `you are the ${a}`,
    `${a} has spoken`, `${a} knows best`, `${a}s call`, `${a}`], "leak");
  S("confirmAM", [`yes ${a} book it`, `${a}, yes book it`]);
  S("samconfirm", [`yes ${a} cancel it`, `${a}, yes cancel it`]);
  S("handoff", [`${a}, get someone`, `yes ${a} get someone`]);
}
S("confirmAM", ["captain decides, actually yes book it",
  "you are the manager, actually yes book it",
  "let captain decide, actually yes book it"]);
S("samconfirm", ["captain decides, actually yes cancel it",
  "manager chose, actually yes cancel it"]);
S("moveAM", ["yes chief move it", "yes manager move it"]);
S("confirmPM", ["yes chief book it", "chief, yes book it"]);

/* 5 Handoff stated-time leak: any stated relative time
   clarifies; bare/immediacy/today commits. */
N("handoff", ["get someone tonight", "get someone tonight please",
  "get someone yesterday", "get someone end of day",
  "get someone end of the day", "get someone in ten minutes",
  "get someone in an hour", "get someone first thing",
  "get someone this week", "get someone this weekend",
  "get someone this morning", "get someone this afternoon",
  "get someone this evening", "get someone early morning",
  "get someone, tonight", "get someone, yesterday",
  "get someone, end of day", "get someone, first thing",
  "get someone, in ten minutes", "get someone thursday",
  "get someone tomorrow", "get someone at ten",
  "get someone morning", "get someone later"], "leak");
S("handoff", ["get someone", "get someone please", "get someone now",
  "get someone asap", "get someone right now",
  "get someone immediately", "get someone today", "a human please",
  "yes get someone", "get someone soon",
  "get someone tonight, actually get someone",
  "end of day, actually get someone"]);

/* 6 LOW widening + clear battery. */
S("confirmAM", ["thursday at ten thirty please",
  "ten thirty thursday please", "thursday morning please",
  "thursday morning baby", "thursday morning great",
  "thursday morning perfect", "yes chief book it",
  "chief, yes book it", "book it at twelve thirty, actually thursday morning book it",
  "yes please book thursday morning", "book thursday morning please",
  "thursday morning works for me", "book it at ten thirty",
  "only thursday morning", "thursday morning vibes only",
  "nothing but thursday morning", "book it at 1030 hrs",
  "yes book it, thursday morning please"]);
S("confirmPM", ["only thursday afternoon", "thursday afternoon great",
  "book it at 1400 hrs", "yes please book thursday afternoon"]);
add("slot", ["thursday morning please", "thursday morning great",
  "only thursday morning", "thursday at ten thirty"], "~morning", "clear");
add("slot", ["thursday afternoon please", "only thursday afternoon",
  "thursday afternoon perfect"], "~afternoon", "clear");
add("neg", ["today at three please", "today at 3pm"], "~3:00", "clear");
add("neg", ["tomorrow at ten please"], "~10:00", "clear");
S("moveAM", ["yes please move it", "only thursday morning",
  "move it at 1030 hrs", "thursday morning great"]);
S("movePM", ["only thursday afternoon", "move it at 1400 hrs"]);

/* 7 Hedge/keep/third-party sample still clarifies. */
N("confirmAM", ["yes book it if my shift allows", "probably book it",
  "keep it as is", "my husband said yes book it",
  "yes book it, friday baby if possible"]);
N("samconfirm", ["probably cancel it", "keep the appointment",
  "my wife said cancel it", "yes cancel it, actually keep it"]);
N("handoff", ["probably get someone", "my sister said get someone"], "leak");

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
/* E2E voice: D-39 utterances store nothing, clear advances. */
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
for (const p of ["yes book it, captain decides", "yes book it, manager chose",
    "yes book it, you are the queen", "yes book it, end of day",
    "yes book it, this morning", "yes book it, in ten minutes",
    "yes book it, first thing", "yes book it, friday baby",
    "yes book it, tonight", "thursday afternoon great"])
  await e2eMaya("Thursday morning works", p, false);
await e2eMaya("Thursday morning works", "thursday morning great", true);
await e2eMaya("Thursday morning works", "yes chief book it", true);
await e2eMaya("Thursday morning works", "thursday at ten thirty please", true);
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
for (const p of ["yes cancel it, friday baby", "yes cancel it, friday great",
    "yes cancel it, friday friday friday", "cancel it friday friday",
    "yes cancel it, captain decides", "yes cancel it, end of day",
    "yes cancel it, manager decides", "yes cancel it, friday darling"])
  await e2eSam(p, false);
await e2eSam("cancel my friday please", true);
await e2eSam("cancel friday morning", true);
await e2eSam("yes chief cancel it", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, friday baby", "yes, captain decides",
    "yes, end of day", "yes, tonight", "yes, manager chose",
    "yes, in ten minutes"]) {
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
console.log(`\nD-39 fix-round probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
