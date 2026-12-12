// Phase 8 D-34 fix-round builder probe: party plus-forms /
// pronoun+number, offsets beyond one week (any N weeks/months,
// the-<day/week>-after, next/last month), run-together HHMM and
// hundred-form exact clocks (matching commits, mismatching
// clarifies, meridiem part), count/sign/lock/book/pencil/slot/
// write/add/put + me/us willingness heads under the tail guard,
// all-day / all-<value> / heart / vote / hands-down / leaning
// preference finals value-aware at every beat, as-you-see-fit /
// think-best / in-your-hands deference, sit-out withdrawal
// finals, month+word-ordinal date canonicalisation, marker +
// clear-final supersede (wrong-action final clarifies). Every
// D-34 example from independent D-33 re-QA at confirmAM/PM,
// cancel, move, neg, slot, handoff + several hundred fresh
// unseen phrasings, E2E (Maya D-34 confirm stores nothing; Sam
// lock-me-in-to-book / friday-all-day cancels nothing; callback
// as-you-see-fit resolves nothing; clear speech completes/
// stores), 390px, zero console errors. D-33..D-25 probes run
// separately. Headless, stubbed SpeechRecognition — no mic,
// real audio never claimed. External images route-aborted.
// No Vercel calls (upload 429).
// Run: node scripts/verify-phase8-d34-fixround.mjs [baseUrl]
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

/* 1 party plus-forms / pronoun+number (QA + fresh) */
const party = ["for me plus one", "for me plus two", "for us three",
  "for me plus three", "for me plus four", "for me plus 2", "plus one",
  "plus two guests", "for us four", "for us five", "us three", "we two",
  "we three", "we four", "them two", "them three", "you three",
  "for three", "for four", "three people", "four guests", "two adults",
  "an extra guest", "an extra person", "one more person", "extra seat",
  "additional guest", "bringing a friend", "bringing someone",
  "me and one other", "for me and one more", "myself plus one",
  "for the family", "for a couple"];
for (const t of party) {
  N("confirmAM", [`book it ${t}`]); N("moveAM", [`move it ${t}`]);
}
for (const t of party.slice(0, 16)) N("confirmPM", [`book it ${t}`]);
N("slot", ["thursday afternoon for me plus one", "thursday morning for us three",
  "wednesday morning plus one", "thursday morning for three", "thursday afternoon we three"]);
N("samconfirm", ["cancel it for me plus one", "cancel it for us three",
  "cancel it plus two", "cancel it for three"]);
N("neg", ["today at three for me plus one", "tomorrow at ten for us three",
  "today at three plus one"]);
N("handoff", ["get someone for me plus one", "get someone for us three",
  "get someone plus one"], "leak");
S("confirmAM", ["book it for me", "book it just me", "book it for myself",
  "yes book it for me please", "thursday morning for me please"]);
S("slot", ["thursday morning for me", "thursday afternoon for me please"]);

/* 2 offsets beyond one week (QA + fresh) */
const offsets = ["the thursday after", "in two weeks", "two weeks thursday",
  "the week after", "thursday in two weeks", "in three weeks",
  "a month thursday", "in four weeks", "in five weeks", "in six weeks",
  "in 10 weeks", "in two months", "in three months", "in a month",
  "in a year", "four weeks thursday", "three weeks friday",
  "two months thursday", "the friday after", "the monday after",
  "the month after", "week after next", "thursday after next",
  "thursday in three weeks", "next month thursday", "next year",
  "last thursday", "last week", "last month", "january thursday",
  "february", "in 14 days", "in seven days", "two fridays from now",
  "three thursdays from now", "a fortnight", "in a fortnight",
  "a couple of weeks", "in a few weeks", "two weeks time",
  "the day after tomorrow", "after two weeks", "new year"];
for (const t of offsets) {
  N("confirmAM", [`book it ${t}`]); N("confirmPM", [`book it ${t}`]);
}
for (const t of offsets.slice(0, 20)) N("moveAM", [`move it ${t}`]);
N("slot", ["next month thursday morning", "thursday afternoon the week after",
  "thursday morning in two weeks", "wednesday morning next month",
  "thursday afternoon in three weeks"]);
N("samconfirm", ["cancel it in two weeks", "cancel it next month",
  "cancel it the week after", "cancel it in a month"]);
N("neg", ["today at three in two weeks", "call me in two weeks",
  "tomorrow at ten next month", "today at three the week after"]);
N("handoff", ["get someone in two weeks", "get someone next month"], "leak");
S("confirmAM", ["book it thursday morning", "yes book it thursday",
  "book it this thursday morning"]);

/* 3 HHMM / hundred-form exact clocks (QA + fresh) */
const badAM = ["at 1045", "at 1040", "at 1015", "at 1100", "at 0915",
  "at 1230", "at 1345", "at 1400", "at 1000", "at ten hundred",
  "at eleven hundred", "at 1099", "at 2560", "at 1030 pm", "at 915",
  "at fourteen hundred", "at fifteen hundred", "at thirteen thirty"];
for (const t of badAM) { N("confirmAM", [`book it ${t}`]); N("moveAM", [`move it ${t}`]); }
N("confirmPM", ["book it at 1030", "book it at 1430", "book it at 1500",
  "book it at 915", "book it at fourteen thirty", "book it at fifteen hundred",
  "book it at 1400 am", "book it at two am", "book it at 1330"]);
N("samconfirm", ["cancel it at 1030", "cancel it at 1130", "cancel it at 1000",
  "cancel it at ten hundred", "cancel it at 1100 pm", "cancel friday at 1030"]);
N("neg", ["today at 1530", "today at 15:30", "tomorrow at 1030",
  "today at 1000", "tomorrow at 1500", "today at fifteen thirty",
  "tomorrow at eleven hundred"]);
N("slot", ["thursday at 1045", "wednesday at 1030", "thursday at 1230", "1045"]);
N("handoff", ["get someone at 1045"], "leak");
S("confirmAM", ["book it at 1030", "book it thursday 1030", "book it at 10:30"]);
S("confirmPM", ["book it at 1400", "book it at fourteen hundred",
  "book it at 2pm", "book it thursday at 1400", "book it at fourteen hundred hours"]);
S("moveAM", ["move it at 1030"]); S("movePM", ["move it at 1400", "move it at fourteen hundred"]);
S("samconfirm", ["cancel it at 1100", "cancel it friday at 1100",
  "cancel it at eleven hundred", "cancel friday at 11am"]);
S("neg", ["today at 1500", "today at fifteen hundred", "tomorrow at 1000",
  "tomorrow at ten hundred", "today at 3pm", "today at 15"]);
add("slot", ["thursday at 1030"], "~morning", "clear");
add("slot", ["thursday at 1400"], "~afternoon", "clear");
add("slot", ["thursday at fourteen hundred"], "~afternoon", "clear");
/* wednesday 0915 picks the wed-am chip, labelled "I need
   something sooner" — there is no Wednesday-labelled chip */
add("slot", ["wednesday at 0915"], "~sooner", "clear");
add("slot", ["wednesday at nine fifteen"], "~sooner", "clear");

/* 4 willingness heads (QA + fresh verb/pronoun rotations) */
for (const [b, s] of [
  ["confirmAM", "count us in to move it"], ["confirmAM", "lock me in to cancel it"],
  ["confirmAM", "sign us up to cancel it"], ["confirmAM", "put us down to move it"],
  ["confirmAM", "book us in to cancel it"], ["confirmAM", "pencil us in to move it"],
  ["confirmAM", "slot me in to cancel it"], ["confirmAM", "write us in to move it"],
  ["confirmAM", "add me in to cancel it"], ["confirmAM", "count me in for friday"],
  ["confirmAM", "lock me in for thursday afternoon"], ["confirmAM", "sign us up for friday"],
  ["confirmAM", "count us in for friday morning"], ["confirmAM", "lock us in for monday"],
  ["confirmPM", "count us in to move it"], ["confirmPM", "lock me in for thursday morning"],
  ["confirmPM", "sign us up to cancel it"], ["confirmPM", "book me in to move it"],
  ["samconfirm", "lock me in to book it"], ["samconfirm", "count us in to move it"],
  ["samconfirm", "sign us up to book it"], ["samconfirm", "lock me in for friday"],
  ["samconfirm", "count us in for friday"], ["samconfirm", "book us in to keep it"],
  ["samconfirm", "pencil me in to move it"], ["samconfirm", "put us down to book it"],
  ["moveAM", "lock me in to book it"], ["moveAM", "count us in to cancel it"],
  ["moveAM", "sign us up to book it"], ["moveAM", "lock us in for friday"],
  ["movePM", "count us in to book it"], ["movePM", "sign us up to cancel it"],
  ["movePM", "lock me in for thursday morning"],
]) N(b, [s]);
S("confirmAM", ["count us in", "lock me in", "sign us up", "book us in",
  "count us in to book it", "lock me in for thursday morning",
  "sign us up for thursday morning", "put us down for thursday morning"]);
S("confirmPM", ["count us in", "lock me in for thursday afternoon",
  "count us in to book it", "sign us up for thursday afternoon"]);
S("samconfirm", ["count us in", "lock me in", "count us in to cancel it",
  "lock me in to cancel it", "sign us up to cancel it"]);
S("moveAM", ["count us in", "count us in to move it", "lock me in to move it",
  "lock us in for thursday morning"]);
S("movePM", ["count us in", "lock me in for thursday afternoon",
  "count us in to move it"]);
S("neg", ["count us in for today at three", "lock me in for today at three"]);
S("handoff", ["count us in", "count me in to get someone"]);

/* 5 preference finals: all-day / heart / vote / hands-down */
const prefBad = ["friday all day", "monday all day", "tuesday all day",
  "all friday", "friday all the way", "my heart says friday",
  "my heart says monday", "friday gets my vote", "monday gets my vote",
  "my vote is friday", "friday hands down", "leaning friday",
  "i lean toward friday", "friday is my leaning", "friday every time",
  "friday if i had my way"];
for (const f of prefBad) {
  N("confirmAM", [`yes book it, ${f}`]);
  N("confirmPM", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveAM", [`yes move it, ${f}`]);
  N("neg", [`today at three, ${f}`]);
  N("slot", [`thursday morning, ${f}`]);
  N("handoff", [`get someone, ${f}`], "leak");
}
N("neg", ["friday all day", "my heart says friday"]);
N("samconfirm", ["friday all day", "all friday"]);
S("confirmAM", ["my heart says thursday morning", "thursday morning gets my vote",
  "thursday morning hands down", "thursday morning all day",
  "all thursday morning", "leaning thursday morning",
  "yes book it, my heart says thursday morning"]);
S("confirmPM", ["my heart says thursday afternoon",
  "thursday afternoon gets my vote", "thursday afternoon hands down",
  "thursday afternoon all day"]);
S("moveAM", ["my heart says thursday morning", "thursday morning all day"]);
add("slot", ["my heart says thursday afternoon"], "~afternoon", "clear");
add("slot", ["thursday afternoon all day"], "~afternoon", "clear");
add("slot", ["all thursday afternoon"], "~afternoon", "clear");
add("neg", ["my heart says tomorrow morning"], "~10:00", "clear");
add("neg", ["tomorrow morning all day"], "~10:00", "clear");

/* 6 deference as-you-see-fit family + withdrawal finals */
const defer = ["as you see fit", "as you think best", "however you see fit",
  "do what you think best", "as you wish", "in your hands", "your hands",
  "whatever you think best", "you think best"];
for (const f of defer) {
  N("confirmAM", [`yes book it, ${f}`, f], "leak");
  N("confirmPM", [`yes book it, ${f}`], "leak");
  N("samconfirm", [`yes cancel it, ${f}`], "leak");
  N("moveAM", [`yes move it, ${f}`], "leak");
  N("neg", [`today at three, ${f}`], "leak");
  N("slot", [`thursday morning, ${f}`], "leak");
  N("handoff", [`get someone, ${f}`], "leak");
}
const withdraw = ["sit this one out", "sit it out", "bow out this time",
  "count us out", "skip this round", "pass on this one", "miss this round",
  "leave this one", "give it a bye", "take a rain check"];
for (const f of withdraw) {
  N("confirmAM", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveAM", [`yes move it, ${f}`]);
  N("neg", [`today at three, ${f}`]);
  N("slot", [`thursday morning, ${f}`]);
  N("handoff", [`get someone, ${f}`], "leak");
}
S("confirmAM", ["sit this one out, actually yes book it",
  "in your hands, actually yes book it",
  "as you see fit, actually yes book it",
  "skip this round, actually yes book it",
  "friday all day, actually yes book it",
  "book it for me plus one, actually yes book it",
  "book it in two weeks, actually yes book it"]);
N("confirmAM", ["in your hands, actually cancel it",
  "sit this one out, actually move it", "as you see fit, actually cancel it"]);
N("samconfirm", ["sit this one out, actually book it",
  "in your hands, actually book it"]);
S("samconfirm", ["sit this one out, actually yes cancel it",
  "as you see fit, actually yes cancel it"]);

/* 7 month + word-ordinal dates (QA + fresh) */
S("confirmAM", ["book it december seventeenth",
  "book it on thursday december seventeenth", "book it dec 17",
  "book it on the 17th of december", "book it dec seventeenth",
  "book it december 17 2026", "book it the seventeenth of december"]);
S("confirmPM", ["book it december seventeenth afternoon",
  "book it thursday december seventeenth afternoon"]);
S("moveAM", ["move it december seventeenth"]);
S("samconfirm", ["cancel it december eleventh",
  "cancel my friday december eleventh appointment",
  "cancel it on friday the eleventh", "cancel it dec 11"]);
S("slot", ["wednesday december sixteenth", "thursday december seventeenth morning"]);
add("slot", ["thursday december seventeenth afternoon"], "~afternoon", "clear");
N("confirmAM", ["book it december eighteenth", "book it december twentieth",
  "book it dec 18", "book it january seventeenth",
  "book it wednesday december seventeenth", "book it thursday december eleventh",
  "book it december twenty first"]);
N("confirmPM", ["book it december eighteenth afternoon"]);
N("samconfirm", ["cancel it december seventeenth", "cancel it december eighteenth"]);
N("neg", ["call me december seventeenth", "today at three december eighteenth"]);
N("slot", ["wednesday december seventeenth", "thursday december sixteenth morning"]);

/* 8 fresh clear battery + hedged rotations */
S("confirmAM", ["yes book it please and thank you", "book it thursday morning please",
  "go on then book it", "yes thursday morning book it"]);
S("samconfirm", ["yes please cancel it", "cancel it friday please"]);
S("moveAM", ["yes move it thursday morning please"]);
add("slot", ["not thursday morning, thursday afternoon"], "~afternoon", "clear");
add("neg", ["not today, tomorrow morning"], "~10:00", "clear");
S("handoff", ["a person please", "put me through to a person"]);
for (const f of ["book it unless my shift changes", "probably thursday morning book it",
  "book it fingers crossed"])
  N("confirmAM", [f]);
N("handoff", ["probably a person"], "leak");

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
for (const p of ["book it for me plus one", "book it for us three",
    "book it the thursday after", "book it in two weeks",
    "book it at 1045", "count us in to move it",
    "yes book it, friday all day", "yes book it, as you see fit",
    "book it december eighteenth", "yes book it, my heart says friday",
    "yes book it, sit this one out"])
  await e2eMaya("Thursday morning works", p, false);
await e2eMaya("Thursday morning works", "book it december seventeenth", true);
await e2eMaya("Thursday morning works", "book it at 1030", true);
await e2eMaya("Thursday morning works", "my heart says thursday morning", true);
await e2eMaya("Thursday afternoon", "book it at 1030", false);
await e2eMaya("Thursday afternoon", "book it at 1400", true);
await e2eMaya("Thursday afternoon", "book it at fourteen hundred", true);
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
for (const p of ["lock me in to book it", "count us in to move it",
    "yes cancel it, friday all day", "cancel it at 1030",
    "yes cancel it, as you see fit", "cancel it for me plus one",
    "cancel it in two weeks"])
  await e2eSam(p, false);
await e2eSam("cancel it friday at 1100", true);
await e2eSam("lock me in to cancel it", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, as you see fit", "yes, sit this one out",
    "yes, in your hands", "yes, friday all day"]) {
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
console.log(`\nD-34 fixround probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
