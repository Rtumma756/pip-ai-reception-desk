// Phase 8 D-36 fix-round builder probe: preference-final beat
// symmetry (is-my-day / has-my-vote / takes-it / carries-the-day /
// vote-goes-to / every-single-time value-aware at EVERY beat),
// exact-hour part-of-day clocks (ten in the morning != Thu 10:30,
// eleven in the morning / two in the afternoon commit) +
// approximator finals (ten thirty something), back-to-you /
// your-move / do-as-you-please deference family at every beat +
// wrong-action supersede, LOW matching preference frames /
// word-clock sharp / minutes-past / digit-hundred / correction
// finals. Every D-36 example from independent D-35 re-QA at
// confirmAM/PM, cancel, move, neg, slot, handoff + several
// hundred fresh unseen, E2E voice (stubbed SpeechRecognition,
// headless, no mic), 390px, zero console errors. No Vercel
// calls (upload 429). Run: node
// scripts/verify-phase8-d36-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3156";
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

/* 1 preference finals value-aware at EVERY beat (QA + audit) */
atEveryBeat([
  "friday is my day", "friday has my vote", "monday is my day",
  "monday has my vote", "tuesday is my day", "saturday has my vote",
  "friday takes it", "monday takes it", "friday carries the day",
  "friday takes the day", "my vote goes to friday",
  "my vote goes to monday", "vote goes to friday",
  "friday every single time", "monday every single time",
  "friday all day every day", "friday through thick and thin",
  "friday for life", "friday is the winner", "monday is the winner",
  "my heart is set on friday", "heart set on friday",
  "friday is my pick", "friday is my choice", "friday is my favourite",
  "friday morning noon and night", "friday morning is my day",
  "friday morning has my vote", "friday morning takes it",
  "my vote goes to friday morning", "friday morning every single time",
  "friday morning carries the day",
]);
/* residual position + supersede semantics */
for (const f of ["friday is my day", "friday has my vote", "my vote goes to friday",
    "friday takes it", "friday every single time"]) {
  N("confirmAM", [`${f}, yes book it`]);
  S("confirmAM", [`${f}, actually yes book it`]);
  N("confirmAM", [`${f}, actually move it`, `${f}, actually cancel it`]);
  N("samconfirm", [`${f}, yes cancel it`, `${f}, actually book it`]);
  S("samconfirm", [`${f}, actually yes cancel it`]);
  N("handoff", [`${f}, get someone`], "leak");
}
/* matching preference frames affirm / resolve (LOW clear) */
for (const f of ["thursday morning is my day", "thursday morning has my vote",
    "thursday morning takes it", "thursday morning carries the day",
    "my vote goes to thursday morning", "thursday morning every single time",
    "thursday morning all day every day", "thursday morning for life",
    "thursday morning is the winner", "my heart is set on thursday morning"]) {
  S("confirmAM", [f]); S("moveAM", [f]);
  add("slot", [f], "~morning", "clear");
}
for (const f of ["thursday afternoon is my day", "thursday afternoon has my vote",
    "thursday afternoon takes it", "thursday afternoon carries the day",
    "my vote goes to thursday afternoon", "thursday afternoon every single time"]) {
  S("confirmPM", [f]); S("movePM", [f]);
  add("slot", [f], "~afternoon", "clear");
}
add("neg", ["today is my day", "today takes it", "my vote goes to today",
  "today every single time", "today has my vote", "today carries the day"], "~3:00", "clear");
add("neg", ["tomorrow takes it", "my vote goes to tomorrow",
  "tomorrow is my day", "tomorrow has my vote"], "~10:00", "clear");
N("samconfirm", ["friday is my day", "friday has my vote", "friday takes it",
  "my vote goes to friday"]);
N("confirmAM", ["maybe friday is my day", "probably thursday morning is my day",
  "thursday morning is my day probably"]);

/* 2 exact-hour part-of-day clock + approximators */
N("confirmAM", ["book it at ten in the morning", "book it at nine in the morning",
  "book it at eleven in the morning", "book it at twelve in the morning",
  "book it at two in the afternoon", "book it at ten in the evening",
  "book it at 10 in the morning", "book it thursday at ten in the morning",
  "book it at ten o clock in the morning", "move it at ten in the morning"]);
S("confirmAM", ["book it at ten thirty in the morning",
  "book it at half ten in the morning", "book it at ten thirty"]);
N("moveAM", ["move it at ten in the morning", "move it at nine in the morning",
  "move it at eleven in the morning"]);
S("confirmPM", ["book it at two in the afternoon", "book it at 2 in the afternoon",
  "book it at two o clock in the afternoon"]);
N("confirmPM", ["book it at one in the afternoon", "book it at three in the afternoon",
  "book it at twelve in the afternoon", "book it at two in the morning",
  "book it at two thirty in the afternoon"]);
N("movePM", ["move it at one in the afternoon", "move it at three in the afternoon"]);
S("movePM", ["move it at two in the afternoon"]);
S("samconfirm", ["cancel it at eleven in the morning",
  "cancel it at eleven o clock in the morning"]);
N("samconfirm", ["cancel it at ten in the morning", "cancel it at twelve in the morning",
  "cancel it at eleven in the evening", "cancel it at eleven in the afternoon"]);
add("neg", ["today at three in the afternoon"], "~3:00", "clear");
add("neg", ["tomorrow at ten in the morning"], "~10:00", "clear");
N("neg", ["today at four in the afternoon", "tomorrow at eleven in the morning",
  "today at three in the morning", "today at ten in the morning",
  "tomorrow at nine in the morning"]);
N("slot", ["thursday at ten in the morning", "thursday at eleven in the morning",
  "wednesday at nine in the morning", "thursday at half past two"]);
add("slot", ["thursday at ten thirty in the morning"], "~morning", "clear");
add("slot", ["thursday at two in the afternoon"], "~afternoon", "clear");
add("slot", ["wednesday at nine fifteen in the morning"], "~sooner", "clear");
N("handoff", ["get someone at ten in the morning"], "leak");
for (const a of ["something", "or something", "ish", "or so", "give or take",
    "more or less", "approx", "approximately", "or thereabouts"]) {
  N("confirmAM", [`book it at ten thirty ${a}`]);
}
N("confirmAM", ["book it at ten something", "book it at half ten something",
  "book it at 1030 something", "book it thursday morning something",
  "around ten thirty book it", "roughly ten thirty book it"]);
N("confirmPM", ["book it at two something", "book it at two in the afternoon something"]);
N("moveAM", ["move it at ten thirty something"]);
N("samconfirm", ["cancel it at eleven something", "cancel it at eleven in the morning something"]);
N("neg", ["today at three something", "tomorrow at ten something"]);
N("slot", ["thursday morning something", "thursday at ten thirty something"]);
N("handoff", ["get someone, ten thirty something"], "leak");
S("confirmAM", ["book it at ten thirty something, actually yes book it"]);

/* 3 deference family at every beat + wrong-action supersede */
atEveryBeat([
  "back to you", "your move", "do as you please",
  "back to you entirely", "your move entirely", "do as you please entirely",
  "back to you then", "your move then", "do as you please then",
  "back to you now", "do as you please completely", "your turn",
  "as you please", "do as you wish", "the floor is yours",
  "floor is yours", "ball is in your court", "after you",
  "lead the way", "your lead",
], "leak");
for (const f of ["back to you", "your move", "do as you please", "floor is yours"]) {
  S("confirmAM", [`${f}, actually yes book it`]);
  N("confirmAM", [`${f}, actually move it`, `${f}, actually cancel it`]);
  S("samconfirm", [`${f}, actually yes cancel it`]);
  N("samconfirm", [`${f}, actually book it`, `${f}, actually move it`]);
  S("moveAM", [`${f}, actually yes move it`]);
  N("moveAM", [`${f}, actually book it`, `${f}, actually cancel it`]);
  S("confirmPM", [`${f}, actually yes book it`]);
  N("neg", [`${f}, actually cancel it`]);
  N("slot", [`${f}, actually cancel it`]);
  S("handoff", [`${f}, actually get someone`]);
  N("handoff", [`${f}, actually book it`], "leak");
}
/* supersede audit: other guards + wrong-action final */
N("confirmAM", ["friday through and through, actually move it",
  "book it at 2230, actually move it", "book it at half eleven, actually cancel it",
  "over to you, actually move it", "book it for two, actually move it",
  "next week, actually cancel it", "book it at ten in the morning, actually move it"]);
N("samconfirm", ["over to you, actually book it",
  "cancel it at 2300, actually book it"]);
S("confirmAM", ["over to you, actually yes book it",
  "book it at 2230, actually yes book it"]);
N("confirmAM", ["move it", "cancel it", "actually move it"]);
N("samconfirm", ["book it", "move it"]);
N("moveAM", ["book it", "cancel it"]);
N("neg", ["cancel it", "move it"]);
N("slot", ["cancel it", "move it"]);
N("handoff", ["book it", "cancel it"], "leak");

/* 4 LOW clears: sharp word-clock, minutes-past, digit-hundred,
   correction finals */
S("confirmAM", ["book it at ten thirty sharp", "book it at ten thirty on the dot",
  "book it at thirty minutes past ten", "book it at 10 hundred thirty"]);
N("confirmAM", ["book it at fifteen minutes to eleven",
  "book it at thirty minutes past eleven", "book it at 22 hundred",
  "book it at fourteen hundred sharp"]);
S("moveAM", ["move it at ten thirty sharp", "move it at ten thirty on the dot"]);
add("slot", ["thursday at ten thirty sharp"], "~morning", "clear");
S("confirmPM", ["book it at fourteen hundred sharp", "book it at 14 hundred",
  "book it at two sharp"]);
add("neg", ["today at 15 hundred"], "~3:00", "clear");
S("samconfirm", ["cancel it at 11 hundred"]);
N("samconfirm", ["cancel it at 23 hundred"]);
S("confirmAM", ["book it at 2230, sorry 1030",
  "friday takes it, actually thursday morning book it",
  "not friday, not monday, thursday morning book it",
  "book it at twenty to eleven, sorry half ten"]);
S("confirmPM", ["book it at half two, sorry two pm",
  "book it at 0200, sorry 1400"]);
S("samconfirm", ["cancel it at 2300, sorry eleven am"]);
S("confirmAM", ["yes book it please and thank you", "go on then book it"]);
S("samconfirm", ["yes please cancel it"]);
S("handoff", ["a person please", "put me through to a person"]);
N("confirmAM", ["book it unless my shift changes",
  "probably thursday morning book it"]);
const byBeat = {};
for (const c of CASES) (byBeat[c[0]] ||= []).push(c);
const stats = { rejected: 0, leak: 0, clearTotal: 0, clearOk: 0, matcher: 0 };
async function runBeat(page, beat) {
  for (const [, spoken, want, cls] of byBeat[beat] || []) {
    const got = await page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
    stats.matcher++;
    const ok = want === null ? got === null : want === "*" ? got !== null
      : (got ?? "").toLowerCase().includes(want.slice(1));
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
  await speak(page, "today at 1500"); await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("E2E neg clear 1500 callback stored", ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")));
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
for (const p of ["yes book it, back to you", "yes book it, your move",
    "yes book it, do as you please", "book it at ten in the morning",
    "book it at ten thirty something", "yes book it, friday is my day",
    "yes book it, friday has my vote", "do as you please, actually move it",
    "yes book it, my vote goes to friday"])
  await e2eMaya("Thursday morning works", p, false);
await e2eMaya("Thursday morning works", "book it at ten thirty sharp", true);
await e2eMaya("Thursday morning works", "back to you, actually yes book it", true);
await e2eMaya("Thursday morning works", "thursday morning takes it", true);
await e2eMaya("Thursday afternoon", "book it at two in the afternoon", true);
await e2eMaya("Thursday afternoon", "book it at one in the afternoon", false);
await e2eMaya("Thursday afternoon", "yes book it, your move entirely", false);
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
for (const p of ["yes cancel it, friday is my day", "yes cancel it, friday has my vote",
    "yes cancel it, back to you", "yes cancel it, your move",
    "yes cancel it, do as you please", "back to you, actually book it",
    "cancel it at eleven something"])
  await e2eSam(p, false);
await e2eSam("cancel it at eleven in the morning", true);
await e2eSam("yes please cancel it", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, back to you", "yes, your move",
    "yes, do as you please", "yes, friday is my day"]) {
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
console.log(`\nD-36 fixround probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
