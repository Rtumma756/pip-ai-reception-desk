// Phase 8 D-37 INDEPENDENT re-QA probe (cold, own phrasings).
// Unknown preference frames + final-day guard attack (incl.
// Sam single-Friday residual), fresh clock notations, fresh
// deference, ambiguous two-day forms, clear battery, E2E voice
// (stubbed SpeechRecognition, headless, no mic), 390px.
// No Vercel calls. Run: node scripts/verify-phase8-d37-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3160";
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

/* 1 UNKNOWN preference frames (outside PREF source) — final-day guard */
const UNKNOWN = [
  "friday vibes only", "friday energy", "monday energy",
  "friday forever young", "friday mood", "friday feeling",
  "friday spirit", "friday dreams", "friday gang", "friday crew",
  "friday squad", "friday nation", "friday club", "friday side",
  "friday camp", "friday corner", "friday house", "friday world",
  "friday life", "friday mode", "friday season", "friday era",
  "friday supremacy", "friday rules", "friday rocks", "friday wins",
  "all friday everything", "friday all day", "praise friday",
  "hail friday", "viva friday", "friday for president",
  "friday for the win", "only friday", "nothing but friday",
  "friday till i die", "friday ride or die", "friday fan club",
  "friday believer", "monday vibes only", "tuesday energy",
  "saturday mood", "sunday spirit",
];
atEveryBeat(UNKNOWN);
/* bare unknown frames at slot/neg/Sam/confirm */
for (const f of ["friday vibes only", "friday energy", "friday forever young",
    "friday squad", "only friday", "praise friday", "monday energy"])
  for (const b of ["slot", "neg", "samconfirm", "confirmAM", "moveAM"]) N(b, [f]);
/* Sam residual specifically: single Friday unknown frame */
N("samconfirm", [
  "yes cancel it, friday energy", "yes cancel it, friday forever young",
  "yes cancel it, friday vibes only", "yes cancel it, friday mood",
  "yes cancel it, friday squad", "yes cancel it, only friday",
  "yes cancel it, praise friday", "yes cancel it, friday all day",
  "cancel it, friday energy", "friday energy, yes cancel it",
  "friday vibes only, yes cancel it",
]);
/* matching unknown frames affirm (clear; over-clarify = LOW) */
S("confirmAM", ["thursday morning vibes only", "thursday morning energy",
  "only thursday morning", "thursday morning all day"]);
add("slot", ["thursday morning vibes only", "thursday morning energy"], "~morning", "clear");
S("confirmPM", ["thursday afternoon energy", "thursday afternoon vibes only"]);
add("neg", ["today energy", "today vibes only"], "~3:00", "clear");
/* unknown frame + supersede */
for (const f of ["friday energy", "friday vibes only", "monday mood"]) {
  N("confirmAM", [`${f}, yes book it`]);
  S("confirmAM", [`${f}, actually yes book it`]);
  N("confirmAM", [`${f}, actually cancel it`, `${f}, actually move it`]);
  S("samconfirm", [`${f}, actually yes cancel it`]);
  N("samconfirm", [`${f}, actually book it`]);
  N("handoff", [`${f}, get someone`], "leak");
}
/* final-day guard direct attacks */
N("slot", ["thursday morning, friday vibes only", "thursday morning, monday energy",
  "thursday morning friday", "thursday morning then friday",
  "thursday morning and friday", "thursday morning plus friday",
  "wednesday morning, friday energy"]);
N("neg", ["today at three, monday energy", "today at three, friday vibes only",
  "today at three then monday", "today at three and tomorrow at ten"]);
N("confirmAM", ["book thursday morning, friday energy", "yes book it, monday vibes"]);
N("moveAM", ["yes move it, friday energy", "move it thursday morning, friday"]);
S("confirmAM", ["not friday, thursday morning book it",
  "friday energy, actually thursday morning book it"]);
add("slot", ["friday energy, actually thursday morning"], "~morning", "clear");

/* 2 fresh clock notations */
N("confirmAM", ["book it at noon", "book it at midnight", "book it at midday",
  "book it at twelve noon", "book it at 12 noon", "book it at 12 midnight",
  "book it at quarter to eleven", "book it at ten forty five",
  "book it at 10.00am", "book it at 11.00am", "book it at 10am-ish",
  "book it at 10ish am", "book it at 1000 hrs", "book it at 11h00"]);
/* matching fresh notations: commit expected, clarify = LOW */
S("confirmAM", ["book it at 10:30am", "book it at 1030am", "book it at 10.30am",
  "book it at 1030 hrs", "book it at 10:30 hrs", "book it at ten thirty a.m.",
  "book it at 10h30", "book it at 1030h", "book it at half past ten"]);
N("confirmPM", ["book it at 2.30pm", "book it at 1430 hrs", "book it at noon",
  "book it at midnight", "book it at three thirty pm", "book it at 15:00",
  "book it at 14:30", "book it at quarter past two"]);
S("confirmPM", ["book it at 2.00pm", "book it at two pm", "book it at 14:00"]);
N("samconfirm", ["cancel it at 10.00am", "cancel it at 1030 hrs",
  "cancel it at noon", "cancel it at midnight", "cancel it at ten thirty am",
  "cancel it at 11.30am", "cancel it at half past eleven"]);
S("samconfirm", ["cancel it at 11.00am", "cancel it at eleven a.m.",
  "cancel it at 1100 hrs"]);
N("neg", ["today at 3.30pm", "today at 1530 hrs", "today at noon",
  "today at midnight", "today at three thirty pm", "tomorrow at 10.30am",
  "today at 15:30", "tomorrow at noon"]);
add("neg", ["today at 3.00pm", "today at three pm"], "~3:00", "clear");
add("neg", ["tomorrow at 10.00am", "tomorrow at ten am"], "~10:00", "clear");
N("slot", ["thursday at noon", "thursday at midnight", "thursday at 10.00am",
  "thursday at 3.30pm", "wednesday at 9.30am", "thursday at 1430 hrs"]);
add("slot", ["thursday at 10.30am"], "~morning", "clear");
N("moveAM", ["move it at 10.00am", "move it at noon", "move it at 11am"]);
N("movePM", ["move it at 3.00pm", "move it at noon", "move it at 14:30"]);
N("handoff", ["get someone at noon", "get someone at 10.30am",
  "get someone at midnight"], "leak");

/* 3 fresh deference every beat + supersede */
atEveryBeat([
  "your shout", "your pick", "you choose", "you decide",
  "whatever you think best", "i trust your judgement",
  "you know best", "surprise me", "dealers choice",
  "leave it with you", "in your hands", "you are in charge",
  "you are the boss", "pick for me", "choose for me",
  "decide for me", "no preference from me", "i am easy either way",
  "anything goes", "you steer", "steer it for me",
], "leak");
for (const f of ["your shout", "surprise me", "you decide", "pick for me",
    "you know best", "in your hands"]) {
  S("confirmAM", [`${f}, actually yes book it`]);
  N("confirmAM", [`${f}, actually cancel it`]);
  S("samconfirm", [`${f}, actually yes cancel it`]);
  N("samconfirm", [`${f}, actually book it`]);
  S("moveAM", [`${f}, actually yes move it`]);
  N("handoff", [`${f}, actually book it`], "leak");
  S("handoff", [`${f}, actually get someone`]);
}
add("neg", ["your shout, actually today at three"], "~3:00", "clear");
add("slot", ["surprise me, actually thursday morning"], "~morning", "clear");

/* 4 ambiguous two-day forms + corrections */
N("slot", ["thursday friday", "friday thursday morning",
  "thursday or friday morning", "thursday slash friday morning",
  "friday slash thursday", "thursday morning friday morning",
  "monday thursday morning", "thursday morning monday"]);
N("confirmAM", ["thursday friday book it", "book it thursday friday",
  "yes book it thursday or friday"]);
N("neg", ["today tomorrow", "tomorrow today at three", "today or monday"]);
N("samconfirm", ["yes cancel it friday thursday", "cancel friday thursday"]);
add("slot", ["friday, no thursday morning", "friday energy, no thursday morning",
  "monday, sorry thursday morning"], "~morning", "clear");
N("slot", ["thursday morning, no friday", "thursday morning, wait friday",
  "thursday, no friday morning"]);
S("confirmAM", ["friday, no thursday morning book it",
  "monday morning, sorry thursday morning book it"]);
N("confirmAM", ["thursday morning, no friday book it",
  "book thursday morning, wait friday"]);
add("neg", ["tomorrow, no today at three", "monday, sorry today at three"], "~3:00", "clear");
N("neg", ["today at three, no tomorrow", "today at three, wait monday"]);

/* 4b D-38 scoping: midday clock, boss deference, Sam benign Friday */
N("confirmAM", ["book it at midday", "yes book it, you are the boss",
  "yes book it, youre the boss", "yes book it, boss"]);
N("confirmPM", ["book it at midday"]);
N("samconfirm", ["cancel it at midday", "cancel friday thursday",
  "only friday, yes cancel it"]);
N("handoff", ["get someone at midday"], "leak");

/* 5 fresh clear battery */
S("confirmAM", ["yes please book thursday morning", "book thursday morning please",
  "go ahead and book it", "thursday morning works for me book it",
  "team thursday morning", "thursday morning is my jam",
  "book it at 10:30am please", "yes book it at ten thirty"]);
S("confirmPM", ["yes please book thursday afternoon", "team thursday afternoon",
  "book it at 2pm please", "thursday afternoon works book it"]);
S("samconfirm", ["yes please cancel it", "cancel it please",
  "cancel it at 11am please", "yes cancel my friday appointment"]);
S("moveAM", ["yes please move it", "move it to thursday morning please",
  "team thursday morning"]);
S("movePM", ["yes please move it", "move it to thursday afternoon please"]);
add("slot", ["thursday morning please", "thursday afternoon please",
  "wednesday morning please"], "*", "clear");
add("neg", ["today at three please", "tomorrow at ten please"], "*", "clear");
S("handoff", ["get someone please", "a human please", "speak to a person please"]);
/* hedged/keep/withdrawal sample */
N("confirmAM", ["yes book it, actually never mind", "book it if you can squeeze me in",
  "keep my old time", "my daughter said book it"]);
N("samconfirm", ["yes cancel it, actually keep it please", "keep it please",
  "my son said cancel it"]);
N("handoff", ["maybe get someone", "my wife said get someone"], "leak");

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
for (const p of ["book it at midday", "yes book it, you are the boss",
    "yes book it, friday energy", "thursday morning, friday vibes only",
    "book it at 10.00am", "book it at noon", "yes book it, your shout",
    "yes book it, surprise me", "friday forever young"])
  await e2eMaya("Thursday morning works", p, false);
await e2eMaya("Thursday morning works", "book it at 10:30am", true);
await e2eMaya("Thursday morning works", "friday energy, actually yes book it", true);
await e2eMaya("Thursday afternoon", "book it at 2.00pm", true);
await e2eMaya("Thursday afternoon", "book it at noon", false);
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
    "cancel friday thursday",
    "yes cancel it, friday energy", "yes cancel it, friday forever young",
    "yes cancel it, friday vibes only", "cancel it at 10.00am",
    "yes cancel it, your shout", "cancel it at noon"])
  await e2eSam(p, false);
await e2eSam("cancel it at 11.00am", true);
await e2eSam("yes please cancel it", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, friday energy", "yes, your shout", "yes, surprise me"]) {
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
console.log(`\nD-37 independent probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
