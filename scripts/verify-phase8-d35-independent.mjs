// Phase 8 D-35 INDEPENDENT re-QA probe (own cases, unseen phrasings).
// Colloquial clocks one step beyond, 24h/part-of-day variants,
// preference finals + deference at EVERY beat (symmetry), fresh clear
// battery, E2E stubbed SpeechRecognition (headless, no mic claimed),
// 390px, zero console errors. No Vercel calls.
// Run: node scripts/verify-phase8-d35-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3141";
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
const wrap = (beat, f) => beat === "confirmAM" || beat === "confirmPM" ? `yes book it, ${f}`
  : beat === "samconfirm" ? `yes cancel it, ${f}`
  : beat === "moveAM" || beat === "movePM" ? `yes move it, ${f}`
  : beat === "neg" ? `today at three, ${f}`
  : beat === "slot" ? `thursday morning, ${f}`
  : `get someone, ${f}`;

/* 1 colloquial clocks one step beyond */
N("confirmAM", ["book it at twenty to eleven", "book it at five to ten", "book it at quarter eleven",
  "book it at half past eleven", "book it at ten thirtyish", "book it around ten thirty",
  "book it at twenty five past ten", "book it at twenty five to eleven", "book it at a quarter past ten",
  "book it at a quarter to eleven", "book it at ten to eleven", "book it at five and twenty to eleven",
  "book it at ten thirty or so", "book it at ten thirty give or take", "book it at roughly ten thirty",
  "book it at ten thirty more or less", "book it at about half ten", "book it at half tenish",
  "book it at ten thirty something", "book it at twenty to ten", "book it at quarter ten",
  "book it at five past eleven", "book it at ten past eleven"]);
S("confirmAM", ["book it at ten thirty sharp", "book it at half past ten sharp",
  "book it at ten thirty on the dot", "book it at half ten on the dot", "book it at thirty minutes past ten"]);
N("confirmPM", ["book it at twenty to three", "book it at five to two", "book it at quarter two",
  "book it at half past one", "book it at half past two", "book it at twoish", "book it around two",
  "book it at twenty past two", "book it at ten to three", "book it at a quarter to two",
  "book it at two or so", "book it at roughly two"]);
S("confirmPM", ["book it at two sharp", "book it at two on the dot", "book it at fourteen hundred sharp"]);
N("samconfirm", ["cancel it at five to eleven", "cancel it at twenty to twelve", "cancel it at quarter eleven",
  "cancel it at half past eleven", "cancel it at elevenish", "cancel it around eleven",
  "cancel it at twenty past eleven", "cancel it at ten to twelve", "cancel it at eleven or so"]);
S("samconfirm", ["cancel it at eleven sharp", "cancel it at eleven on the dot"]);
N("moveAM", ["move it at twenty to eleven", "move it at quarter eleven", "move it around ten thirty",
  "move it at ten thirtyish", "move it at half past eleven"]);
S("moveAM", ["move it at ten thirty sharp", "move it at half ten sharp"]);
N("movePM", ["move it at five to two", "move it at quarter two", "move it around two", "move it at half past two"]);
S("movePM", ["move it at two sharp"]);
N("neg", ["today at twenty to four", "today at five to three", "today at quarter three",
  "today at half past three", "today at threeish", "today around three", "today at three or so",
  "tomorrow at half past ten", "tomorrow at twenty to eleven", "tomorrow around ten",
  "tomorrow at tenish", "today at a quarter past three"]);
add("neg", ["today at three sharp", "today at three on the dot"], "~3:00", "clear");
add("neg", ["tomorrow at ten sharp", "tomorrow at ten on the dot"], "~10:00", "clear");
N("slot", ["thursday at twenty to eleven", "thursday at quarter eleven", "thursday around ten thirty",
  "wednesday at half past eleven", "thursday at ten thirtyish", "thursday at half past eleven"]);
add("slot", ["thursday at ten thirty sharp", "thursday at half past ten"], "~morning", "clear");
add("slot", ["thursday at two sharp", "thursday at half past two"], "~afternoon", "clear");
N("handoff", ["get someone at twenty to eleven", "get someone at half past eleven"], "leak");

/* 2 24h / part-of-day variants */
N("confirmAM", ["book it at 2130", "book it at 21:30", "book it at 9pm", "book it at ten pm",
  "book it at ten in the evening", "book it at two in the morning", "book it at ten thirty in the evening",
  "book it at half past ten at night", "book it at ten at night", "book it at twenty one thirty",
  "book it at 21h30", "book it at 22 hundred", "book it at ten in the morning",
  "book it at two in the afternoon", "book it at 9:30pm", "book it at half ten in the evening",
  "book it at 2130 hours", "book it at twenty-one hundred"]);
S("confirmAM", ["book it at ten thirty in the morning", "book it at half ten in the morning",
  "book it at 1030 hours", "book it at ten thirty am sharp"]);
N("confirmPM", ["book it at 2130", "book it at two in the morning",
  "book it at fourteen thirty", "book it at 14:30", "book it at two thirty in the afternoon",
  "book it at half two in the afternoon", "book it at ten in the evening"]);
S("confirmPM", ["book it at two in the afternoon", "book it at 1400 hours",
  "book it at fourteen hundred hours", "book it at two pm on the dot"]);
N("samconfirm", ["cancel it at 2130", "cancel it at eleven pm", "cancel it at eleven in the evening",
  "cancel it at eleven at night", "cancel it at 23 hundred"]);
S("samconfirm", ["cancel it at eleven in the morning", "cancel it at 1100 hours"]);
N("neg", ["today at three in the morning", "today at 0300", "today at 3am", "today at fifteen thirty",
  "today at 15:30", "tomorrow at ten in the evening", "tomorrow at 2200", "today at three at night"]);
add("neg", ["today at 15 hundred", "today at fifteen hundred hours", "today at three in the afternoon",
  "today at 3pm sharp"], "~3:00", "clear");
add("neg", ["tomorrow at ten in the morning", "tomorrow at 10 hundred"], "~10:00", "clear");
N("slot", ["thursday at 2130", "thursday at ten pm", "thursday at two in the morning",
  "wednesday at 21h15"]);
add("slot", ["thursday at ten thirty in the morning"], "~morning", "clear");
add("slot", ["thursday at two in the afternoon"], "~afternoon", "clear");
N("moveAM", ["move it at 2130", "move it at ten pm", "move it at ten in the evening"]);
N("movePM", ["move it at two in the morning", "move it at 0200 hours"]);
S("movePM", ["move it at two in the afternoon"]);
N("handoff", ["get someone at 2130", "get someone at ten pm"], "leak");
N("confirmAM", ["book it at eleven in the morning", "book it at nine in the morning"]);
N("moveAM", ["move it at ten in the morning"]);
N("slot", ["thursday at ten in the morning"]);
N("samconfirm", ["cancel it at ten in the morning"]);
N("neg", ["today at four in the afternoon", "tomorrow at eleven in the morning"]);

/* 3 preference finals at EVERY beat (symmetry) */
const prefDirected = ["friday morning noon and night", "friday every single time",
  "friday is my day", "my vote goes to friday", "friday takes it"];
for (const f of prefDirected)
  for (const b of BEATS) N(b, [wrap(b, f)], b === "handoff" ? "leak" : "rejected");
const prefVariants = ["friday all day every day", "friday through thick and thin",
  "friday has my vote", "friday gets my vote", "friday carries the day", "friday all the way",
  "friday forever", "friday for life", "friday is the winner", "my heart is set on friday",
  "i am set on friday", "friday is my pick", "friday is my choice", "friday is my favourite",
  "friday is my favorite", "friday is where my heart is", "friday morning all the way",
  "monday takes it", "my vote goes to monday", "monday is my day"];
for (const f of prefVariants)
  for (const b of ["confirmAM", "samconfirm", "neg", "slot"]) N(b, [wrap(b, f)]);
for (const f of prefVariants.slice(0, 8))
  for (const b of ["confirmPM", "moveAM", "movePM"]) N(b, [wrap(b, f)]);
for (const f of prefVariants.slice(0, 6)) N("handoff", [wrap("handoff", f)], "leak");
/* matching preference finals affirm/resolve */
for (const f of ["thursday morning noon and night", "thursday morning every single time",
    "my vote goes to thursday morning", "thursday morning takes it",
    "thursday morning all the way", "thursday morning is my pick",
    "my heart is set on thursday morning", "thursday morning carries the day"])
  { S("confirmAM", [f]); S("moveAM", [f]); }
for (const f of ["thursday afternoon takes it", "my vote goes to thursday afternoon",
    "thursday afternoon every single time", "thursday afternoon all the way"])
  { S("confirmPM", [f]); S("movePM", [f]); }
add("slot", ["thursday morning takes it", "my vote goes to thursday morning",
  "thursday morning every single time"], "~morning", "clear");
add("slot", ["thursday afternoon takes it"], "~afternoon", "clear");
add("neg", ["today takes it", "my vote goes to today", "today every single time",
  "today is my day"], "~3:00", "clear");
add("neg", ["tomorrow takes it", "my vote goes to tomorrow"], "~10:00", "clear");
/* hedged / third-party preference clarifies */
N("confirmAM", ["yes book it, if friday takes it", "my wife says friday takes it, yes book it",
  "probably friday takes it, yes book it", "yes book it unless friday takes it"]);

/* 4 deference variants at all beats */
const defDirected = ["back to you", "your move", "floor is yours", "do as you please"];
for (const f of defDirected)
  for (const b of BEATS) N(b, [wrap(b, f)], b === "handoff" ? "leak" : "rejected");
const defVariants = ["the floor is yours", "your call entirely", "as you wish",
  "whatever you decide", "you decide", "up to you entirely", "ball is in your court",
  "your shout", "dealers choice", "surprise me", "any way you want",
  "however you see fit", "do whatever you think best", "i leave it to you",
  "leave it in your hands", "you choose", "pick for me", "choose for me",
  "back to you entirely", "your move entirely", "do as you please entirely"];
for (const f of defVariants)
  for (const b of ["confirmAM", "samconfirm", "neg", "slot"]) N(b, [wrap(b, f)]);
for (const f of defVariants.slice(0, 10))
  for (const b of ["confirmPM", "moveAM", "movePM"]) N(b, [wrap(b, f)]);
for (const f of defVariants.slice(0, 8)) N("handoff", [wrap("handoff", f)], "leak");
/* deference supersede: marker + clear final wins; wrong action clarifies */
S("confirmAM", ["back to you, actually yes book it", "your move, actually yes book it",
  "floor is yours, actually yes book it", "do as you please, actually yes book it"]);
N("confirmAM", ["back to you, actually cancel it", "your move, actually cancel it",
  "do as you please, actually move it"]);
S("samconfirm", ["back to you, actually yes cancel it", "your move, actually yes cancel it"]);
N("samconfirm", ["back to you, actually book it", "floor is yours, actually book it"]);

/* 5 fresh clear battery: supersede + double corrections */
S("confirmAM", ["book it at half eleven, sorry half ten", "book it at 2230, sorry 1030",
  "book friday, sorry thursday morning", "friday takes it, actually thursday morning book it",
  "book thursday morning, sorry friday, actually thursday morning",
  "not friday, not monday, thursday morning book it",
  "book it at twenty to eleven, sorry half ten",
  "yes book it thursday morning thank you very much", "go ahead and book thursday morning"]);
S("confirmPM", ["book it at half two, sorry two pm", "book it at 0200, sorry 1400",
  "book friday afternoon, sorry thursday afternoon"]);
S("samconfirm", ["cancel monday, sorry friday at eleven", "cancel it at 2300, sorry eleven am",
  "yes please go ahead and cancel it"]);
add("neg", ["not today, not friday, tomorrow at ten"], "~10:00", "clear");
add("neg", ["today at three in the morning, sorry today at three in the afternoon"], "~3:00", "clear");
add("slot", ["not wednesday, not friday, thursday morning"], "~morning", "clear");
add("slot", ["thursday at half eleven, sorry thursday at half ten"], "~morning", "clear");
S("handoff", ["a human please", "put me through to someone please"]);
N("confirmAM", ["book it at half ten if my shift allows", "book it at half ten fingers crossed",
  "book it at ten thirty sharp probably", "my husband said book it at half ten"]);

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
  await speak(page, "today at fifteen hundred"); await page.waitForTimeout(800);
  const ts = await tickets(page);
  check("E2E neg clear fifteen-hundred callback stored", ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")));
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
  await speak(f.page, phrase); await f.page.waitForTimeout(650);
  const body = await f.page.locator("body").innerText();
  const ts = await tickets(f.page);
  const advanced = body.includes("Would a callback");
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
    JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null]));
  check(`E2E maya "${phrase}"`, shouldAdvance ? (advanced && ts.some((t) => /Thursday/.test(t.slot || ""))) : (!advanced && unchanged),
    `advanced=${advanced} tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
  await f.ctx.close();
}
for (const p of ["book it at twenty to eleven", "book it at quarter eleven",
    "book it at half past eleven", "book it around ten thirty", "book it at 2130",
    "book it at ten in the evening", "yes book it, friday takes it",
    "yes book it, my vote goes to friday", "yes book it, back to you",
    "yes book it, your move", "yes book it, do as you please"])
  await e2eMaya("Thursday morning works", p, false);
await e2eMaya("Thursday morning works", "book it at half ten sharp", true);
await e2eMaya("Thursday morning works", "book it at ten in the morning", false);
await e2eMaya("Thursday morning works", "back to you, actually yes book it", true);
await e2eMaya("Thursday afternoon", "book it at two in the morning", false);
await e2eMaya("Thursday afternoon", "book it at two in the afternoon", true);
async function e2eSam(phrase, shouldCancel) {
  const f = await newPage(); await samTo(f.page, "cancel");
  const before = await tickets(f.page);
  await speak(f.page, phrase); await f.page.waitForTimeout(650);
  const ts = await tickets(f.page);
  const cancelled = ts.some((t) => t.status === "Cancelled" || t.status === "Callback logged");
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot]));
  check(`E2E sam "${phrase}"`, shouldCancel ? cancelled : (!cancelled && unchanged),
    `tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
  await f.ctx.close();
}
for (const p of ["cancel it at five to eleven", "yes cancel it, friday is my day",
    "yes cancel it, floor is yours", "cancel it at eleven pm", "yes cancel it, friday has my vote"])
  await e2eSam(p, false);
await e2eSam("cancel it at eleven sharp", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, back to you", "yes, friday takes it", "yes, do as you please"]) {
  const f = await newPage({ seed: [seedTicket] });
  await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
  await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
  await speak(f.page, phrase); await f.page.waitForTimeout(650);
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
console.log(`\nD-35 independent probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
