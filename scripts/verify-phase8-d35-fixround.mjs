// Phase 8 D-35 fix-round builder probe: bare UK half-<hour> exact
// clocks (half ten = 10:30 commits, half eleven/two clarify) +
// colloquial past/to audit, 24-hour digit/hundred/h-notation clocks
// carrying part-of-day (2230/22:30/2300/0200 clarify, matching
// 1030/1400/1100/1500/10h30 commit), through-and-through / any-day /
// is-the-one / wins / money preference finals value-aware at EVERY
// beat, over-to-you deference family, LOW h-notation + sharp +
// matching preference + however-you-want-it supersede. Every D-35
// example from independent D-34 re-QA at confirmAM/PM, cancel, move,
// neg, slot, handoff + several hundred fresh unseen, E2E voice
// (stubbed SpeechRecognition, headless, no mic), 390px, zero console
// errors. No Vercel calls (upload 429). Run: node
// scripts/verify-phase8-d35-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3135";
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

/* 1 bare UK half-<hour> + colloquial past/to audit (QA + fresh) */
for (const h of ["eleven", "nine", "one", "three", "twelve", "two", "four", "five", "six", "seven", "eight"]) {
  N("confirmAM", [`book it at half ${h}`]);
  N("moveAM", [`move it at half ${h}`]);
}
N("confirmAM", ["half eleven", "yes book it half eleven", "book it thursday at half eleven",
  "book it at quarter past nine", "book it at quarter to eleven", "book it at five past ten",
  "book it at ten past ten", "book it at twenty past ten", "book it at twenty to eleven",
  "book it at five to eleven", "book it at quarter nine", "book it at half past eleven"]);
S("confirmAM", ["book it at half ten", "book it at half past ten", "book it thursday at half ten",
  "half ten", "book it at thirty past ten", "book it at half ten sharp"]);
for (const h of ["two", "one", "three", "eleven", "ten", "twelve"]) {
  N("confirmPM", [`book it at half ${h}`]);
  N("movePM", [`move it at half ${h}`]);
}
N("confirmPM", ["book it at half past two", "book it at quarter past two",
  "book it at five past two", "book it at ten to two", "book it at quarter to three"]);
S("confirmPM", ["book it at two", "book it at two pm sharp", "book it at two o clock sharp"]);
N("samconfirm", ["cancel it at half eleven", "cancel it at half ten", "cancel it at half twelve",
  "cancel it at quarter to eleven", "cancel it at five past eleven", "cancel it at half past eleven"]);
S("samconfirm", ["cancel it at eleven", "cancel friday at eleven"]);
N("neg", ["today at half three", "tomorrow at half ten", "today at half two",
  "today at quarter past three", "tomorrow at quarter to ten", "today at five past three",
  "today at ten to three", "today at quarter to four", "tomorrow at half nine"]);
S("neg", ["today at three", "tomorrow at ten"]);
add("slot", ["wednesday at quarter past nine", "wednesday at nine fifteen"], "~sooner", "clear");
add("slot", ["thursday at half ten", "thursday morning at half ten"], "~morning", "clear");
N("slot", ["thursday at half eleven", "wednesday at half nine", "thursday at half two",
  "thursday at half nine", "wednesday at half ten"]);
N("handoff", ["get someone at half eleven", "get someone, half eleven"], "leak");
S("confirmAM", ["book it at half eleven, actually yes book it",
  "friday through and through, actually yes book it"]);
N("confirmAM", ["book it at half eleven, actually cancel it",
  "friday through and through, actually cancel it"]);

/* 2 late/early 24-hour digit + hundred + h-notation clocks */
for (const c of ["2230", "22:30", "22 30", "2300", "2330", "1830", "2000", "2100", "2200",
    "2245", "2400", "0000", "0200", "0130", "1230", "1330", "1430", "1530", "0930",
    "22h30", "23h00", "02h30", "10h45", "11h30", "twenty two thirty", "twenty two hundred",
    "twenty three hundred", "at 22", "at 23", "at twenty two", "10h99", "25h30", "24h00",
    "1099", "2360"]) {
  const p = c.startsWith("at ") ? `book it ${c}` : `book it at ${c}`;
  N("confirmAM", [p]);
}
N("moveAM", ["move it at 2230", "move it at 22:30", "move it at half eleven"]);
S("confirmAM", ["book it at 1030", "book it at 10:30", "book it at 10 30", "book it at 10h30",
  "book it thursday at 10h30", "book it at ten thirty", "book it at 10.30"]);
for (const c of ["0200", "02:00", "02 00", "2h30", "14h30", "1430", "2230", "1030", "10h30",
    "at 02", "at two am", "twenty two hundred", "02h00", "22h00"]) {
  const p = c.startsWith("at ") ? `book it ${c}` : `book it at ${c}`;
  N("confirmPM", [p]);
}
N("movePM", ["move it at 0200", "move it at 2230", "move it at half two"]);
S("confirmPM", ["book it at 1400", "book it at 14:00", "book it at 14 00", "book it at 14h00",
  "book it at fourteen hundred", "book it at 14", "book it at fourteen", "book it at 2pm",
  "book it at 14h"]);
S("movePM", ["move it at 14h00", "move it at fourteen hundred"]);
N("samconfirm", ["cancel it at 2300", "cancel it at 23:00", "cancel it at 23h00",
  "cancel it at 23", "cancel it at twenty three hundred", "cancel it at 1100 pm",
  "cancel it at 1130", "cancel it at 10h30"]);
S("samconfirm", ["cancel it at 1100", "cancel it at 11:00", "cancel it at 11h00",
  "cancel friday at eleven hundred", "cancel it at eleven am"]);
add("slot", ["wednesday at 0915", "wednesday at 9h15"], "~sooner", "clear");
add("slot", ["thursday at 1030", "thursday at 10h30"], "~morning", "clear");
add("slot", ["thursday at 1400", "thursday at 14h00"], "~afternoon", "clear");
N("slot", ["thursday at 2230", "wednesday at 2115", "thursday at 0200", "wednesday at 1030",
  "thursday at 1000", "thursday at 22h30"]);
N("neg", ["today at 2230", "today at 0300", "tomorrow at 2200", "today at 10h30",
  "tomorrow at 1030", "today at 1000", "tomorrow at 22", "today at 15h30"]);
S("neg", ["today at 1500", "today at 15h00", "today at fifteen hundred",
  "tomorrow at 1000", "tomorrow at 10h00", "tomorrow at ten hundred",
  "today at 15", "today at fifteen"]);
N("handoff", ["get someone at 2230", "get someone at half eleven"], "leak");
S("moveAM", ["move it at 10h30", "move it at half ten"]);

/* 3 preference finals value-aware at EVERY beat (QA + fresh) */
const prefBad = ["friday through and through", "friday any day", "friday is the one",
  "monday through and through", "monday any day", "monday is the one",
  "friday morning through and through", "friday is the one for me",
  "my money is on friday", "my money is on monday", "friday wins", "monday wins",
  "friday for the win", "friday gets my backing", "tuesday through and through",
  "friday all the time", "friday day in day out"];
for (const f of prefBad) {
  N("confirmAM", [`yes book it, ${f}`]);
  N("confirmPM", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveAM", [`yes move it, ${f}`]);
  N("movePM", [`yes move it, ${f}`]);
  N("neg", [`today at three, ${f}`]);
  N("slot", [`thursday morning, ${f}`]);
  N("handoff", [`get someone, ${f}`], "leak");
}
for (const f of ["thursday morning through and through", "thursday morning any day",
    "thursday morning is the one", "my money is on thursday morning",
    "thursday morning wins", "thursday morning for the win"]) {
  S("confirmAM", [f]);
  S("moveAM", [f]);
}
for (const f of ["thursday afternoon through and through", "thursday afternoon is the one",
    "my money is on thursday afternoon", "thursday afternoon wins"]) {
  S("confirmPM", [f]);
  S("movePM", [f]);
}
add("slot", ["thursday morning through and through", "thursday morning wins"], "~morning", "clear");
add("slot", ["thursday afternoon through and through"], "~afternoon", "clear");
add("neg", ["today through and through", "today is the one"], "~3:00", "clear");
add("neg", ["tomorrow wins", "my money is on tomorrow"], "~10:00", "clear");
N("samconfirm", ["friday through and through", "friday is the one"]);

/* 4 over-to-you deference family at every beat */
for (const f of ["over to you entirely", "over to you then", "over to you now",
    "over to you completely", "over to you", "however you want it",
    "however you like it", "whatever you want"]) {
  N("confirmAM", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveAM", [`yes move it, ${f}`]);
  N("neg", [`today at three, ${f}`]);
  N("slot", [`thursday morning, ${f}`]);
  N("handoff", [`get someone, ${f}`], "leak");
}
S("confirmAM", ["however you want it, actually yes book it",
  "over to you entirely, actually yes book it",
  "over to you then, actually yes book it"]);
N("confirmAM", ["however you want it, actually cancel it",
  "over to you entirely, actually move it"]);
S("samconfirm", ["over to you entirely, actually yes cancel it",
  "however you want it, actually yes cancel it"]);
N("samconfirm", ["over to you entirely, actually book it"]);

/* 5 LOW clears: sharp finals + fresh clear / hedged battery */
S("neg", ["today at 3pm sharp", "today at three sharp", "today at 15h00 sharp"]);
S("confirmAM", ["yes book it please and thank you", "book it thursday morning please",
  "go on then book it"]);
S("samconfirm", ["yes please cancel it", "cancel it friday please"]);
S("moveAM", ["yes move it thursday morning please"]);
add("slot", ["not thursday morning, thursday afternoon"], "~afternoon", "clear");
add("neg", ["not today, tomorrow morning"], "~10:00", "clear");
S("handoff", ["a person please", "put me through to a person"]);
S("confirmAM", ["book thursday morning, sorry friday, thursday morning"]);
for (const f of ["book it unless my shift changes", "probably thursday morning book it",
  "book it at half ten fingers crossed", "book it at 2230 probably"])
  N("confirmAM", [f]);
N("handoff", ["probably a person", "over to you entirely probably"], "leak");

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
for (const p of ["book it at half eleven", "book it at 2230",
    "book it at 22:30", "yes book it, friday through and through",
    "yes book it, friday any day", "yes book it, over to you entirely",
    "book it at half nine", "book it at 22h30",
    "however you want it, actually cancel it"])
  await e2eMaya("Thursday morning works", p, false);
await e2eMaya("Thursday morning works", "book it at half ten", true);
await e2eMaya("Thursday morning works", "book it at 10h30", true);
await e2eMaya("Thursday morning works", "however you want it, actually yes book it", true);
await e2eMaya("Thursday morning works", "book it at 1030", true);
await e2eMaya("Thursday morning works", "my heart says thursday morning", true);
await e2eMaya("Thursday afternoon", "book it at half two", false);
await e2eMaya("Thursday afternoon", "book it at 0200", false);
await e2eMaya("Thursday afternoon", "book it at 1400", true);
await e2eMaya("Thursday afternoon", "book it at 14h00", true);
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
for (const p of ["cancel it at half eleven", "cancel it at 2300",
    "yes cancel it, friday through and through",
    "yes cancel it, friday any day", "yes cancel it, friday is the one",
    "yes cancel it, over to you then"])
  await e2eSam(p, false);
await e2eSam("cancel it at 11h00", true);
await e2eSam("yes please cancel it", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, over to you entirely", "yes, over to you then",
    "yes, friday through and through", "yes, however you want it"]) {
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
console.log(`\nD-35 fixround probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
