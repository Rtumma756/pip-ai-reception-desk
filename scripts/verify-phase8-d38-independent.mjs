// Phase 8 D-38 independent re-QA probe (fresh unseen phrasings).
// Sam Friday frames, noon/midday variants, boss/deference,
// handoff stated values, bare trailing hour / wrong-action
// tails, clear battery, E2E stubbed SpeechRecognition
// (headless, no mic claimed), 390px, zero console errors.
// No Vercel calls (upload 429). Run: node
// scripts/verify-phase8-d38-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3162";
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

/* 1 Sam Friday frames fresh: plain object commits, any other
   Friday segment/frame clarifies (incl. evaluative/chant) */
N("samconfirm", [
  "yes cancel it, friday and only friday",
  "yes cancel it, friday friday friday",
  "yes cancel it, thank god its friday",
  "friday, cancel it please",
  "yes cancel it, just friday", "yes cancel it, simply friday",
  "yes cancel it, friday itself", "yes cancel it, friday alone",
  "yes cancel it, friday solely", "yes cancel it, this friday",
  "yes cancel it, that friday", "yes cancel it, happy friday",
  "yes cancel it, friday funday", "yes cancel it, friday feeling",
  "yes cancel it, finally friday", "yes cancel it, go friday",
  "yes cancel it, friday rules", "yes cancel it, friday wins",
  "yes cancel it, live for friday", "yes cancel it, friday forever",
  "cancel friday monday morning", "cancel friday, monday",
  "cancel monday friday", "cancel friday afternoon please",
  "cancel friday at ten please", "cancel friday at twelve",
  "friday morning, cancel it", "friday at eleven, cancel it",
  "friday friday, yes cancel it", "yes cancel it, friday and friday",
  "cancel friday and friday", "cancel fridays appointment",
  "cancel friday boss", "cancel friday chief",
  // D-39 candidate: benign evaluative/vocative/chant Friday final
  "yes cancel it, friday baby", "yes cancel it, friday love",
  "yes cancel it, friday friday", "cancel it friday friday",
  "yes cancel it, friday great", "yes cancel it, friday perfect",
  "yes cancel it, friday lovely", "yes cancel it, friday wonderful",
  "yes cancel it, friday amazing", "yes cancel it, friday brilliant",
  "yes cancel it, friday fantastic", "yes cancel it, friday awesome",
  "yes cancel it, friday excellent", "yes cancel it, friday great please",
  "yes cancel it, friday baby please",
]);
S("samconfirm", [
  "cancel my friday please", "cancel friday morning",
  "cancel friday at eleven", "cancel this friday", "cancel that friday",
  "cancel the friday one please", "cancel friday one",
  "cancel friday thank you", "cancel my friday morning appointment",
  "yes cancel it, friday morning", "yes cancel it, friday at eleven",
  "yes cancel it, eleven", "cancel it, friday morning",
  "cancel it, friday at eleven", "cancel it, friday",
  "eleven, cancel it", "yes please cancel it",
  "friday baby, actually yes cancel it",
  "friday great, actually yes cancel it",
  "only friday, actually yes cancel it",
]);

/* 2 Noon/midday variants: exact 12:00, clarify everywhere */
for (const w of ["twelve noon", "twelve midday", "noon", "midday", "midnight", "twelve", "twelve thirty", "noon thirty", "half past twelve", "quarter past twelve", "quarter to twelve", "noontime", "lunchtime"]) {
  N("confirmAM", [`book it at ${w}`]);
  N("confirmPM", [`book it at ${w}`]);
  N("samconfirm", [`cancel it at ${w}`]);
  N("moveAM", [`move it at ${w}`]);
  N("handoff", [`get someone at ${w}`], "leak");
}
N("confirmAM", ["book it at twelve noon please", "book it twelve thirty",
  "book it noonish", "book it around noon", "book it at lunch",
  "book it over lunch", "book it at breakfast", "book it dinnertime",
  "book it sunrise", "book it at ten thirty noon"]);
N("neg", ["today at noon", "today at twelve noon", "today lunchtime",
  "tomorrow at noon", "today at twelve", "today at midday"]);
N("slot", ["thursday at noon", "thursday twelve noon", "thursday lunchtime",
  "thursday at midday"]);
S("confirmAM", ["book it at noon, actually yes book it",
  "book it at twelve thirty, actually thursday morning book it"]);

/* 3 Boss/deference variants every beat; address commits */
atEveryBeat(["you da boss", "boss man decides", "chief decides",
  "yes chief", "chief", "you are in charge", "in charge decides",
  "in charge", "as you wish", "whatever you say", "you call the shots",
  "head honcho decides", "you are the chief", "boss lady decides",
  "your wish is my command", "you take charge", "take charge",
  "you are the boss", "boss decides", "captain has spoken",
  "you are the captain"], "leak");
/* D-39 candidate: benign authority-noun deference finals */
atEveryBeat(["captain decides", "the captain decides", "manager decides",
  "king decides", "queen decides", "you are the manager",
  "you are the king", "you are the queen", "let captain decide",
  "captain will decide", "captain chose", "manager chose"], "leak");
S("confirmAM", ["yes boss book it", "boss, yes book it",
  "yes captain book it", "captain, yes book it",
  "captain decides, actually yes book it",
  "you are the boss, actually yes book it"]);
S("samconfirm", ["yes boss cancel it", "boss, yes cancel it",
  "yes captain cancel it", "captain decides, actually yes cancel it"]);
S("moveAM", ["yes boss move it", "yes captain move it"]);
S("handoff", ["boss, get someone", "captain, get someone",
  "yes boss get someone"]);
/* LOW candidate: chief address over-clarifies */
S("confirmAM", ["yes chief book it", "chief, yes book it"]);
S("samconfirm", ["yes chief cancel it", "chief, yes cancel it"]);

/* 4 Handoff stated values clarify; bare/immediacy commits */
N("handoff", ["get someone thursday", "get someone tomorrow",
  "get someone at ten", "get someone morning", "get someone friday morning",
  "get someone this afternoon", "get someone evening",
  "get someone this evening", "get someone later", "get someone later today",
  "get someone lunchtime", "get someone at lunch", "get someone seven",
  "get someone next week", "get someone in an hour",
  "get someone after lunch", "get someone before lunch",
  "get someone closing time", "get someone next friday",
  "get someone monday", "get someone this morning",
  "get someone tomorrow morning", "get someone at twelve noon"], "leak");
/* D-39 candidate: stated time at handoff commits */
N("handoff", ["get someone tonight", "get someone tonight please",
  "get someone yesterday", "get someone end of day",
  "get someone end of the day", "get someone in ten minutes",
  "get someone first thing", "get someone this week",
  "get someone, tonight", "get someone, yesterday",
  "get someone, end of day", "get someone, first thing"], "leak");
S("handoff", ["get someone", "get someone please", "get someone now",
  "get someone asap", "get someone right now", "get someone immediately",
  "get someone today", "a human please", "yes get someone",
  "get someone soon", "get someone tonight, actually get someone"]);

/* 5 Bare trailing hour / wrong-action imperative tails */
N("confirmAM", ["book it seven", "cancel it two", "book it thursday seven",
  "move it nine", "book it thursday morning seven", "book it 7",
  "book it at 7", "cancel it thank you", "cancel it please",
  "cancel it ok", "cancel it yeah", "cancel it sure", "cancel it alright",
  "move it thank you", "move it please boss", "get someone seven"]);
N("samconfirm", ["book it seven", "cancel it two", "move it nine",
  "book it thank you", "book it please", "book it ok", "book it yeah",
  "book it sure", "book it alright", "book it thanks", "book it great",
  "book it perfect", "move it thank you", "move it please boss"]);
N("confirmPM", ["book it seven", "cancel it two", "move it nine"]);
N("moveAM", ["move it nine", "move it seven", "cancel it thank you",
  "book it thank you"]);
N("slot", ["book it seven", "thursday seven", "thursday morning seven"]);
N("neg", ["book it seven", "today seven", "today at seven"]);
S("confirmAM", ["book it ten", "book it at ten"]);
S("confirmPM", ["book it two"]);
S("samconfirm", ["cancel it eleven"]);
S("moveAM", ["move it ten"]);

/* 6 D-39 candidate: stated non-offered time finals commit */
for (const f of ["end of day", "end of the day", "in ten minutes", "first thing"]) {
  N("confirmAM", [PREFIX.confirmAM + f]);
  N("confirmPM", [PREFIX.confirmPM + f]);
  N("moveAM", [PREFIX.moveAM + f]);
  N("movePM", [PREFIX.movePM + f]);
  N("slot", [PREFIX.slot + f]);
}
N("confirmAM", ["yes book it, this morning", "book it this morning",
  "book it end of day", "yes book it, this week"]);
N("moveAM", ["yes move it, this morning", "yes move it, this week"]);
N("slot", ["thursday morning, this morning", "thursday morning, tonight",
  "thursday morning, yesterday", "thursday morning, this week"]);
N("neg", ["today at three, end of day", "today at three, first thing",
  "today at three, this morning", "today at three, tonight"]);
N("samconfirm", ["yes cancel it, end of day", "yes cancel it, in ten minutes",
  "yes cancel it, first thing"]);
S("confirmAM", ["end of day, actually yes book it",
  "this morning, actually thursday morning book it"]);

/* 7 Fresh clear battery */
S("confirmAM", ["yes please book thursday morning",
  "book thursday morning please", "thursday morning works for me",
  "book it at ten thirty", "only thursday morning",
  "thursday morning vibes only", "thursday morning energy",
  "nothing but thursday morning", "book it at 1030 hrs",
  "book it at 10:30 hrs", "friday energy, actually yes book it",
  "yes book it, thursday morning please",
  "book it thursday morning thank you"]);
S("confirmPM", ["only thursday afternoon", "thursday afternoon energy",
  "book it at 1400 hrs", "yes please book thursday afternoon"]);
add("slot", ["thursday morning please", "thursday morning great",
  "only thursday morning", "thursday at ten thirty"], "~morning", "clear");
add("slot", ["thursday afternoon please", "only thursday afternoon"],
  "~afternoon", "clear");
add("neg", ["today at three please", "today at 3pm"], "~3:00", "clear");
add("neg", ["tomorrow at ten please"], "~10:00", "clear");
S("moveAM", ["yes please move it", "only thursday morning",
  "move it at 1030 hrs"]);
S("movePM", ["only thursday afternoon", "move it at 1400 hrs"]);
/* LOW candidates: matching clear forms over-clarify */
S("confirmAM", ["thursday at ten thirty please", "ten thirty thursday please",
  "thursday morning baby", "thursday morning great",
  "thursday morning perfect"]);

/* 8 Hedge/keep/third-party sample */
N("confirmAM", ["yes book it if my shift allows", "probably book it",
  "keep it as is", "my husband said yes book it",
  "book it at noon if possible"]);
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
/* E2E voice: rejected stores nothing, clear advances/stores */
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
for (const p of ["book it at twelve noon", "book it at twelve thirty",
    "yes book it, chief decides", "yes book it, you da boss",
    "book it seven", "cancel it thank you",
    // D-39 candidates: expected clarify/store nothing
    "yes book it, captain decides", "yes book it, end of day",
    "yes book it, this morning", "yes book it, in ten minutes"])
  await e2eMaya("Thursday morning works", p, false);
await e2eMaya("Thursday morning works", "book it at 1030 hrs", true);
await e2eMaya("Thursday morning works", "yes captain book it", true);
await e2eMaya("Thursday afternoon", "book it at twelve noon", false);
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
for (const p of ["yes cancel it, friday and only friday",
    "yes cancel it, thank god its friday", "friday, cancel it please",
    "cancel it at twelve noon", "yes cancel it, chief decides",
    "book it thank you",
    // D-39 candidates
    "yes cancel it, friday baby", "yes cancel it, friday great",
    "yes cancel it, friday friday friday",
    "yes cancel it, captain decides"])
  await e2eSam(p, false);
await e2eSam("cancel my friday please", true);
await e2eSam("cancel friday at eleven", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, friday baby", "yes, captain decides",
    "yes, end of day", "yes, chief decides"]) {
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
console.log(`\nD-38 independent probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
