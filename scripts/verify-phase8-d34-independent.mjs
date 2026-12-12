// Phase 8 D-34 independent re-QA probe (own cases, unseen phrasings).
// Headless, stubbed SpeechRecognition — no mic claimed. No Vercel calls.
// Run: node scripts/verify-phase8-d34-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3136";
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

/* 1 party variants (task list + rotations) — clarify everywhere */
const party = ["for me and the kids", "for a party of two", "plus my husband",
  "for the both of us", "for one more person", "for a party of three",
  "for the two of us", "for me plus the wife", "and bring the twins",
  "for me and my carer", "for two seats", "a double slot for us",
  "for me and my sister", "plus the baby", "for all three of us",
  "for me and one guest", "with my husband too", "for a group of us"];
for (const t of party) {
  N("confirmAM", [`book it ${t}`]); N("confirmPM", [`book it ${t}`]); N("moveAM", [`move it ${t}`]);
}
N("slot", ["thursday morning for me and the kids", "thursday afternoon for a party of two",
  "wednesday morning plus my husband", "thursday morning for the both of us"]);
N("samconfirm", ["cancel it for me and the kids", "cancel it for a party of two",
  "cancel it plus my husband", "cancel it for one more person"]);
N("neg", ["today at three for me and the kids", "tomorrow at ten for a party of two"]);
N("handoff", ["get someone for me and the kids", "get someone for a party of two",
  "get someone plus my husband"], "leak");
S("confirmAM", ["book it for me", "book it just for me", "book it for myself"]);
S("samconfirm", ["cancel it for me"]);

/* 2 offset variants — clarify */
const offsets = ["a fortnight thursday", "next month", "in the new year",
  "after christmas", "two thursdays from now", "in six weeks", "next year",
  "after the holidays", "in january", "january thursday", "the month after",
  "two months thursday", "in a couple of weeks", "after easter",
  "in the spring", "thursday next year", "a year thursday", "in a year",
  "the year after", "three months from now", "in eighteen days",
  "a fortnight from thursday", "after new year", "before christmas"];
for (const t of offsets) { N("confirmAM", [`book it ${t}`]); N("confirmPM", [`book it ${t}`]); }
N("moveAM", offsets.slice(0, 12).map((t) => `move it ${t}`));
N("movePM", offsets.slice(12, 18).map((t) => `move it ${t}`));
N("slot", ["next month thursday morning", "thursday afternoon after christmas",
  "thursday morning in the new year", "wednesday morning next month"]);
N("samconfirm", ["cancel it next month", "cancel it after christmas",
  "cancel it in the new year", "cancel it two fridays from now"]);
N("neg", ["today at three next month", "call me after christmas", "tomorrow at ten in january"]);
N("handoff", ["get someone next month", "get someone after christmas"], "leak");

/* 3 clock variants: matching commit, mismatching clarify */
S("confirmAM", ["book it at 10h30", "book it at 10.30", "book it at ten thirty am",
  "book it at half ten", "book it at 1030", "book it at ten thirty",
  "book it thursday at 10h30", "book it at 10 30 am"]);
N("confirmAM", ["book it at 2230", "book it at 10h45", "book it at half eleven",
  "book it at ten thirty pm", "book it at 1000", "book it at ten hundred",
  "book it at 0930", "book it at 11h30", "book it at twenty two thirty",
  "book it at 10.45", "book it at half nine"]);
S("confirmPM", ["book it at 14h00", "book it at 14.00", "book it at fourteen hundred",
  "book it at two o clock", "book it at 1400", "book it at two pm sharp"]);
N("confirmPM", ["book it at 10h30", "book it at 2h30", "book it at half two",
  "book it at 2230", "book it at fourteen thirty", "book it at 1430",
  "book it at two thirty pm", "book it at 0200"]);
S("samconfirm", ["cancel it at 11h00", "cancel friday at eleven hundred",
  "cancel it friday at 1100", "cancel it at eleven am"]);
N("samconfirm", ["cancel it at 10h30", "cancel it at 1130", "cancel it at half eleven",
  "cancel it at 2300", "cancel it at eleven thirty"]);
S("moveAM", ["move it at 10h30", "move it at half ten"]);
N("moveAM", ["move it at 2230", "move it at 1000"]);
S("movePM", ["move it at 14h00", "move it at fourteen hundred"]);
N("movePM", ["move it at 10h30", "move it at half two"]);
S("neg", ["today at 3pm sharp", "today at 15h00", "today at fifteen hundred",
  "tomorrow at 10h00", "tomorrow at ten hundred", "today at three sharp"]);
N("neg", ["today at 2230", "today at 10h30", "tomorrow at 1030",
  "today at half three", "tomorrow at half ten", "today at 1000"]);
add("slot", ["wednesday at 0915", "wednesday at 9h15", "wednesday at nine fifteen"], "~sooner", "clear");
add("slot", ["thursday at 10h30", "thursday at half ten"], "~morning", "clear");
add("slot", ["thursday at 14h00", "thursday at fourteen hundred"], "~afternoon", "clear");
N("slot", ["thursday at 2230", "wednesday at 1030", "thursday at 1000"]);

/* 4 willingness heads: wrong action/value clarify, bare/right commit */
for (const [b, s] of [
  ["confirmAM", "put me down to cancel it"], ["confirmAM", "add me in to move it"],
  ["confirmAM", "chalk me up to cancel it"], ["confirmAM", "ink me in for friday"],
  ["confirmAM", "pencil us in to move it"], ["confirmAM", "pop me down for friday"],
  ["confirmAM", "register me to cancel it"], ["confirmAM", "tee me up to cancel it"],
  ["confirmAM", "mark me down for friday morning"], ["confirmAM", "jot me in to move it"],
  ["confirmAM", "note me down to cancel it"], ["confirmAM", "squeeze me in to cancel it"],
  ["confirmPM", "put me down to cancel it"], ["confirmPM", "add me in to move it"],
  ["confirmPM", "write me in for friday"], ["confirmPM", "mark me down for thursday morning"],
  ["samconfirm", "write me in for friday"], ["samconfirm", "slot me in to book it"],
  ["samconfirm", "put me down to book it"], ["samconfirm", "add me in to move it"],
  ["samconfirm", "chalk me up to book it"], ["samconfirm", "squeeze me in to book it"],
  ["moveAM", "slot me in to book it"], ["moveAM", "put me down to cancel it"],
  ["moveAM", "add me in to book it"], ["moveAM", "write me in for friday"],
  ["movePM", "slot me in to cancel it"], ["movePM", "put me down to book it"],
  ["movePM", "ink me in for thursday morning"],
]) N(b, [s]);
S("confirmAM", ["put me down", "add me in", "write me in for thursday morning",
  "slot me in to book it", "put me down to book it"]);
S("confirmPM", ["write me in for thursday afternoon", "slot me in"]);
S("samconfirm", ["put me down to cancel it", "write me in", "add me in to cancel it"]);
S("moveAM", ["slot me in to move it", "put me down to move it", "add me in"]);
S("movePM", ["write me in for thursday afternoon", "slot me in to move it"]);

/* 5 preference/duration finals */
const prefBad = ["friday morning noon and night", "friday every time",
  "friday through and through", "friday morning through and through",
  "friday forever", "friday any day", "friday day in day out",
  "my money is on friday", "friday gets my backing",
  "my heart is set on friday", "friday is the one", "friday wins",
  "friday for the win", "friday one hundred percent", "monday every time",
  "monday through and through", "my money is on monday"];
for (const f of prefBad) {
  N("confirmAM", [`yes book it, ${f}`]);
  N("confirmPM", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveAM", [`yes move it, ${f}`]);
  N("neg", [`today at three, ${f}`]);
  N("slot", [`thursday morning, ${f}`]);
  N("handoff", [`get someone, ${f}`], "leak");
}
S("confirmAM", ["thursday all day", "thursday morning all day",
  "thursday morning every time", "thursday morning through and through",
  "my money is on thursday morning", "thursday morning wins"]);
S("confirmPM", ["thursday afternoon every time", "thursday afternoon all day",
  "thursday afternoon through and through"]);
add("slot", ["thursday afternoon every time", "thursday afternoon through and through"], "~afternoon", "clear");
add("neg", ["tomorrow morning every time"], "~10:00", "clear");

/* 6 deference / withdrawal variants at all beats */
const defer = ["however you want it", "your call entirely", "however you like it",
  "whatever you want", "your decision entirely", "over to you entirely",
  "however you see fit", "do as you think best", "as you wish",
  "whatever you think best", "in your hands entirely", "your shout entirely"];
for (const f of defer) {
  N("confirmAM", [`yes book it, ${f}`, f], "leak");
  N("confirmPM", [`yes book it, ${f}`], "leak");
  N("samconfirm", [`yes cancel it, ${f}`], "leak");
  N("moveAM", [`yes move it, ${f}`], "leak");
  N("neg", [`today at three, ${f}`], "leak");
  N("slot", [`thursday morning, ${f}`], "leak");
  N("handoff", [`get someone, ${f}`], "leak");
}
const withdraw = ["bow out this time", "count me out this round", "i bow out",
  "count us out", "sit this round out", "pass this round",
  "skip me this time", "leave me out this time", "not for me this time",
  "bow out this round", "count me out entirely"];
for (const f of withdraw) {
  N("confirmAM", [`yes book it, ${f}`, f]);
  N("confirmPM", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveAM", [`yes move it, ${f}`]);
  N("neg", [`today at three, ${f}`]);
  N("slot", [`thursday morning, ${f}`]);
  N("handoff", [`get someone, ${f}`], "leak");
}
S("confirmAM", ["bow out this time, actually yes book it",
  "however you want it, actually yes book it",
  "count me out this round, actually yes book it",
  "your call entirely, actually yes book it thursday morning"]);
N("confirmAM", ["bow out this time, actually cancel it",
  "however you want it, actually move it"]);
N("samconfirm", ["bow out this time, actually book it"]);

/* 7 fresh clear battery + hedges + outside-combo neighbours */
S("confirmAM", ["yes book it thursday december seventeenth at 1030",
  "book it december 17 at ten thirty", "book thursday morning, sorry friday, thursday morning",
  "friday, no thursday morning book it", "book it at 1030 thursday please",
  "yes please, thursday morning at half ten", "book it, see you thursday at 1030"]);
S("confirmPM", ["book it december seventeenth at 1400", "book it thursday at fourteen hundred please"]);
S("samconfirm", ["cancel friday december eleventh at 1100", "cancel it at eleven hundred friday",
  "yes cancel it, actually yes cancel it"]);
S("moveAM", ["move it december seventeenth at 1030", "move it friday, sorry thursday morning"]);
add("slot", ["not wednesday, thursday afternoon", "thursday afternoon, not morning"], "~afternoon", "clear");
add("neg", ["not today, tomorrow at ten", "tomorrow at 1000 please"], "~10:00", "clear");
S("handoff", ["a human please", "put me through to someone", "real person please"]);
for (const f of ["book it if the car starts", "my husband reckons book it",
  "book it probably", "book it unless work calls", "maybe book it thursday morning"])
  N("confirmAM", [f]);
N("samconfirm", ["cancel it if the car starts", "probably cancel it"]);
N("handoff", ["probably a human", "a human maybe"], "leak");
/* outside-combo neighbours: clinician / place / duration */
for (const t of ["with doctor patel", "at the north clinic", "for an hour",
  "as a double appointment", "with the nurse instead", "at the other branch"])
  { N("confirmAM", [`book it ${t}`]); }
N("moveAM", ["move it with doctor patel", "move it to the north clinic"]);
N("samconfirm", ["cancel it with doctor patel"]);
N("handoff", ["get someone with doctor patel"], "leak");
N("confirmAM", ["book it at 22:30", "book it at half one", "book it at half three",
  "book it at half twelve"]);
N("neg", ["today at three, over to you then"], "leak");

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
  await speak(page, "today at three please"); await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("E2E neg clear callback stored", ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")));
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
for (const p of ["book it for me and the kids", "book it for a party of two",
    "book it plus my husband", "book it next month", "book it after christmas",
    "book it in the new year", "book it at 2230", "book it at half eleven",
    "book it at 1000", "put me down to cancel it",
    "yes book it, friday every time", "yes book it, however you want it",
    "yes book it, bow out this time", "book it a fortnight thursday",
    "book it two thursdays from now"])
  await e2eMaya("Thursday morning works", p, false);
await e2eMaya("Thursday morning works", "book it at half ten", true);
await e2eMaya("Thursday morning works", "book it december seventeenth", true);
await e2eMaya("Thursday afternoon", "book it at half two", false);
await e2eMaya("Thursday afternoon", "book it at 1400", true);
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
for (const p of ["write me in for friday", "cancel it next month",
    "yes cancel it, friday through and through", "yes cancel it, your call entirely",
    "cancel it for a party of two", "cancel it at half eleven"])
  await e2eSam(p, false);
await e2eSam("cancel friday at 1100", true);
await e2eSam("yes please cancel it", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, however you want it", "yes, your call entirely",
    "yes, bow out this time", "yes, count me out this round",
    "yes, friday every time"]) {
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
console.log(`\nD-34 independent probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
