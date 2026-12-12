// Phase 8 D-33 fix-round builder probe: outside-combo stated
// components (party size any number/pronoun form, named service
// incl. checkup, week-offset day forms, digit-pair and
// minutes-past/to clock in any notation vs the offered combo;
// matching notation/date commits), i-am-in/all-in willingness
// heads under the tail guard (bare forms commit), pass-this-time
// / give-this-one-a-miss withdrawal finals, choice/best/pick/
// ideally/if-possible preference finals at EVERY beat (matching
// value affirms/resolves, non-offered clarifies, cancel-confirm
// preference never affirms the cancel), you-know-best/any-will-do/
// like-before deference, LOW matching clears (half past ten,
// the 17th, lock in, perfect see you, cancel Friday at eleven,
// book-and-send-a-text, pencil me in, happy days book it,
// marker + clear final supersedes). Every D-33 example from
// independent D-32 re-QA at confirmAM/PM, cancel, move, neg,
// slot, handoff + several hundred fresh unseen phrasings, E2E
// (Maya D-33 confirm stores nothing; Sam i-am-in-to-book cancels
// nothing; callback pass-this-time/you-know-best resolves
// nothing; clear speech completes/stores), 390px, zero console
// errors. D-32..D-25 probes run separately. Headless, stubbed
// SpeechRecognition — no mic, real audio never claimed.
// External images route-aborted. No Vercel calls (upload 429).
// Run: node scripts/verify-phase8-d33-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3133";
const results = [];
const consoleErrors = [];
function check(name, ok, detail = "") {
  results.push({ name, ok });
  if (!ok) console.log(`FAIL  ${name}${detail ? " — " + detail : ""}`);
}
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
    class StubSR {
      start() {
        const phrase = window.__nextPhrase;
        setTimeout(() => {
          if (this.onresult && phrase)
            this.onresult({ results: [{ 0: { transcript: phrase }, isFinal: true }] });
        }, 30);
      }
      stop() {}
      abort() {}
    }
    window.SpeechRecognition = StubSR;
    window.webkitSpeechRecognition = StubSR;
    if (navigator.mediaDevices)
      navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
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
  await mic.click();
  await page.waitForTimeout(450);
}
const CASES = [];
const add = (beat, arr, want, cls) => arr.forEach((s) => CASES.push([beat, s, want, cls]));
const N = (beat, arr, cls = "rejected") => add(beat, arr, null, cls);
const S = (beat, arr) => add(beat, arr, "*", "clear");

/* A: outside-combo components — QA verbatim tails + fresh forms */
const outsideTails = [
  "for two of us", "for both of us", "for three people", "for the two of us",
  "for me and my son", "for me and my daughter", "for a checkup",
  "for a blood test", "for an x ray", "for a vaccination", "for physio",
  "for a dental cleaning", "for a hearing test", "for an eye test",
  "on the 18th", "on december 18", "on the nineteenth", "on the 12th",
  "next thursday", "a week thursday", "thursday week",
  "at 10 45", "at ten forty five", "at quarter to eleven", "at twenty past ten",
  "at ten fifteen", "at five to eleven", "at 10 15", "at quarter past ten",
  "at twenty five past ten", "at ten to eleven",
  // fresh unseen
  "for four of them", "for 2 of us", "party of three", "for six people",
  "for us both", "three of us please", "for five patients", "for all of us",
  "for me and my wife", "for a check up", "for a dental check up",
  "for a consultation", "for an ultrasound", "for a vaccine",
  "next wednesday", "wednesday week", "a week wednesday", "week on thursday",
  "following thursday", "thursday after next", "in a week", "next week",
  "at 9 45", "at twenty to eleven", "at five past ten", "at ten twenty",
  "at 10 50", "at fifteen past ten", "on the eighteenth", "on december 19",
];
for (const t of outsideTails) {
  N("confirmAM", [`book it ${t}`, `yes book it ${t}`]);
  N("confirmPM", [`book it ${t}`]);
  N("moveAM", [`move it ${t}`]);
}
for (const h of ["decided", "sorted", "confirmed", "agreed", "settled", "arranged"])
  N("confirmAM", outsideTails.slice(0, 24).map((t) => `${h} to book it ${t}`));
N("slot", [
  "thursday afternoon for two of us", "wednesday morning for both of us",
  "thursday morning for a checkup", "thursday at 10 45", "thursday afternoon at 2 45",
  "thursday morning at ten forty five", "thursday morning on the 18th",
  "thursday afternoon next week", "next thursday morning", "thursday morning for four people",
  "wednesday at 9 45", "thursday afternoon at twenty past two",
]);
N("samconfirm", [
  "cancel it for two of us", "cancel the friday checkup", "cancel it on the 18th",
  "cancel it at ten thirty", "cancel it at half past eleven", "cancel it friday at ten",
  "cancel it at 11 30", "cancel it next friday", "cancel the friday blood test",
  "yes cancel it for three people", "cancel it at eleven ten", "cancel it a week friday",
]);
N("neg", [
  "today at 3 45", "today at three for two of us", "call me at half past three",
  "tomorrow at half past ten", "today at quarter past three", "tomorrow at ten forty five",
  "call me on the 18th", "call me today at four", "today at 3 15", "tomorrow at 10 30",
  "call me next thursday", "today at three for a checkup",
]);
N("handoff", [
  "get someone for two of us", "get someone for a checkup", "get someone next thursday",
  "get someone at 10 45", "get someone on the 18th", "get someone at ten to eleven",
], "leak");
N("movePM", ["move it thursday morning", "move it at ten thirty", "move it at half past two",
  "move it for two of us", "move it next thursday", "move it at 2 15"]);

/* matching stated values commit, every notation */
S("confirmAM", [
  "book it at half past ten", "book it at ten thirty", "book it thursday at half past ten",
  "book it on the 17th", "book it thursday at 10 30", "book it at 10 30",
  "book it at thirty to eleven", "book it on december 17", "book it on the seventeenth",
  "yes thursday at half past ten", "yes book it for thursday morning",
]);
S("confirmPM", [
  "book it thursday afternoon", "book it at two", "book it at 2 00",
  "book it on the 17th in the afternoon", "book it thursday at two o clock",
  "yes book it thursday at two",
]);
S("slot", [
  "thursday at half past ten", "thursday at two", "wednesday at nine fifteen",
  "thursday morning at ten thirty", "wednesday on the 16th", "thursday morning on the 17th",
]);
S("samconfirm", [
  "cancel my friday at eleven appointment", "cancel it friday at eleven",
  "cancel it friday at eleven please", "cancel friday at eleven please",
  "cancel it at 11 00", "yes please cancel it",
]);
S("moveAM", ["move it thursday morning at ten thirty", "move it to thursday at half past ten",
  "move it on the 17th", "move it at 10 30"]);
S("movePM", ["move it thursday afternoon at two", "move it to thursday afternoon", "move it at 2 00"]);
S("neg", ["today at three please", "today at 3 00", "tomorrow at 10 00", "tomorrow at ten please",
  "call me today at three", "tomorrow morning please"]);

/* B: i-am-in / all-in heads under the tail guard */
for (const [b, s] of [
  ["confirmAM", "i am in to move it"], ["confirmAM", "all in to move it"],
  ["confirmAM", "i am in to cancel it"], ["confirmAM", "we are in to move it"],
  ["confirmAM", "im in to cancel it"], ["confirmAM", "all in for friday"],
  ["confirmAM", "i am in for thursday afternoon"],
  ["confirmPM", "i am in to move it"], ["confirmPM", "all in for thursday morning"],
  ["samconfirm", "i am in to book it"], ["samconfirm", "all in to keep it"],
  ["samconfirm", "we are in to move it"], ["samconfirm", "all in to book it"],
  ["moveAM", "i am in to book it"], ["moveAM", "all in to cancel it"],
  ["moveAM", "we are in to book it"], ["movePM", "i am in to book it"],
]) N(b, [s]);
S("confirmAM", ["i am in", "all in", "i am in to book it", "all in to book it",
  "all in for thursday morning", "count me in to book it"]);
S("samconfirm", ["i am in", "all in", "i am in to cancel it", "all in to cancel it"]);
S("moveAM", ["i am in", "all in to move it", "i am in to move it"]);

/* C: withdrawal finals, every beat + fresh forms */
const withdraw = [
  "pass this time", "give this one a miss", "pass that time", "skip that one",
  "give that one a pass", "give this one a skip", "pass this one",
  "give it a miss", "skip it this time", "leave it be", "let it slide",
  "not this time", "give that a miss",
];
for (const f of withdraw) {
  N("confirmAM", [`yes book it, ${f}`]);
  N("confirmPM", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveAM", [`yes move it, ${f}`]);
  N("handoff", [`get someone, ${f}`], "leak");
  N("neg", [`today at three, ${f}`]);
  N("slot", [`thursday morning, ${f}`]);
}
for (const f of withdraw.slice(0, 8)) {
  N("confirmAM", [f]); N("samconfirm", [f]); N("neg", [f]); N("handoff", [f], "leak");
}
add("slot", ["thursday morning, skip afternoon this time"], "~morning", "clear");
S("confirmAM", ["pass this time, actually yes book it", "leave it be, actually yes book it",
  "give this one a miss, actually yes book it"]);

/* D: preference finals, every beat */
const prefBad = [
  "friday if possible", "friday by choice", "my preference is friday",
  "ideally friday", "friday ideally", "friday would be my choice",
  "i would choose friday", "friday is my first choice", "first choice friday",
  "friday for choice", "given the choice friday", "if i had my way friday",
  "friday suits me best", "friday works best for me", "preferably on friday",
  "friday in preference", "my pick is friday", "i would pick friday",
  "monday if possible", "ideally monday morning",
  // fresh
  "monday first choice", "my pick is monday", "monday suits me best",
  "given the choice monday", "i would pick monday", "ideally monday",
  "monday by choice", "first choice monday morning",
];
for (const f of prefBad) {
  N("confirmAM", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveAM", [`yes move it, ${f}`]);
  N("handoff", [`get someone, ${f}`], "leak");
  N("neg", [`today at three, ${f}`, f]);
}
add("slot", ["ideally thursday afternoon", "thursday afternoon if possible",
  "my preference is thursday afternoon", "thursday afternoon suits me best",
  "my pick is thursday afternoon"], "~afternoon", "clear");
add("slot", ["ideally thursday morning", "my preference is thursday morning",
  "first choice thursday morning"], "~morning", "clear");
add("neg", ["ideally tomorrow morning", "tomorrow morning if possible",
  "my pick is tomorrow morning", "today at three, ideally tomorrow morning"], "~10:00", "clear");
S("confirmAM", ["ideally thursday morning", "thursday morning if possible",
  "thursday morning ideally", "my first choice is thursday morning",
  "thursday morning suits me best", "yes book it, ideally thursday morning"]);
S("confirmPM", ["ideally thursday afternoon", "thursday afternoon if possible",
  "my pick is thursday afternoon"]);
N("confirmAM", ["ideally thursday afternoon", "thursday afternoon if possible",
  "my preference is thursday afternoon", "my pick is thursday afternoon"]);
N("confirmPM", ["ideally thursday morning", "my preference is thursday morning"]);
N("samconfirm", ["ideally friday morning", "friday morning if possible", "my pick is friday"]);

/* E: deference, every beat */
const defer = [
  "you know best", "any will do", "like before please", "anything will do",
  "either will do", "just like before", "as you wish", "same again please",
  "whatever you think best", "whatever you reckon", "any one will do",
  "you know best please", "like before",
];
for (const f of defer) {
  N("confirmAM", [`yes book it, ${f}`], "leak");
  N("samconfirm", [`yes cancel it, ${f}`], "leak");
  N("moveAM", [`yes move it, ${f}`], "leak");
  N("handoff", [`get someone, ${f}`], "leak");
  N("neg", [`today at three, ${f}`], "leak");
  N("slot", [`thursday morning, ${f}`], "leak");
}
for (const f of defer.slice(0, 8)) {
  N("confirmAM", [f], "leak"); N("slot", [f], "leak"); N("neg", [f], "leak");
}
S("confirmAM", ["you know best, actually yes book it", "any will do, actually yes book it"]);

/* F: LOW clears + hedged/third-party/doubt rotations */
S("confirmAM", [
  "perfect see you thursday", "lock in thursday morning", "book it and send a text",
  "book it and email me", "pencil me in for thursday morning", "happy days book it",
  "book it thursday afternoon, sorry thursday morning", "great book it",
  "yes go ahead", "lock it in", "thursday morning suits me", "book away please",
]);
S("confirmPM", ["perfect see you thursday afternoon", "lock in thursday afternoon",
  "pencil me in for thursday afternoon"]);
S("slot", ["pencil me in for thursday morning", "lock in thursday afternoon",
  "thursday morning not afternoon"]);
S("moveAM", ["lock in thursday morning", "perfect see you thursday", "go ahead move it"]);
S("samconfirm", ["go ahead cancel it", "yes cancel friday", "cancel it and send a text"]);
S("handoff", ["a human please", "get someone please", "transfer me please"]);
for (const f of ["probably book it", "book it maybe", "my wife says book it",
  "not sure book it", "i guess book it", "book it if the clinic is open",
  "book it unless it rains", "he told me to book it"])
  N("confirmAM", [f]);
N("samconfirm", ["probably cancel it", "cancel it maybe", "my husband says cancel it"]);
N("moveAM", ["probably move it", "move it maybe", "she told me to move it"]);
N("neg", ["probably today at three", "today at three i suppose"]);
N("handoff", ["probably get someone", "get someone maybe"], "leak");

const byBeat = {};
for (const c of CASES) (byBeat[c[0]] ||= []).push(c);
const stats = { rejected: 0, leak: 0, clearTotal: 0, clearOk: 0, matcher: 0 };
async function runBeat(page, beat) {
  for (const [, spoken, want, cls] of byBeat[beat] || []) {
    const got = await page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
    stats.matcher++;
    const ok = want === null ? got === null
      : want === "*" ? got !== null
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

/* Matcher beats */
{
  const { ctx, page } = await newPage();
  await mayaTo(page, null);
  await runBeat(page, "slot");
  await page.getByRole("button", { name: "Thursday morning works", exact: true }).click(); await page.waitForTimeout(250);
  await runBeat(page, "confirmAM");
  await speak(page, "yes please book it"); await page.waitForTimeout(400);
  await runBeat(page, "neg");
  await speak(page, "today at three please"); await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("E2E neg clear callback stored", ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")));
  await ctx.close();
}
{
  const { ctx, page } = await newPage();
  await mayaTo(page, "Thursday afternoon");
  await runBeat(page, "confirmPM");
  await ctx.close();
}
{
  const { ctx, page } = await newPage();
  await samTo(page, "cancel");
  await runBeat(page, "samconfirm");
  await ctx.close();
}
{
  const { ctx, page } = await newPage();
  await samTo(page, "Move it to Thursday morning");
  await runBeat(page, "moveAM");
  await ctx.close();
}
{
  const { ctx, page } = await newPage();
  await samTo(page, "Move it to Thursday afternoon");
  await runBeat(page, "movePM");
  await ctx.close();
}
{
  const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click(); await page.waitForTimeout(300);
  await runBeat(page, "handoff");
  await ctx.close();
}

/* E2E voice: D-33 rejected stores nothing; clear advances/stores */
async function e2eMaya(slotChip, phrase, shouldAdvance, label) {
  const f = await newPage();
  await mayaTo(f.page, slotChip);
  const before = await tickets(f.page);
  await speak(f.page, phrase); await f.page.waitForTimeout(300);
  const body = await f.page.locator("body").innerText();
  const ts = await tickets(f.page);
  const advanced = body.includes("Would a callback");
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
    JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null]));
  check(`E2E maya ${label} "${phrase}"`, shouldAdvance ? (advanced && ts.some((t) => /Thursday/.test(t.slot || ""))) : (!advanced && unchanged),
    `advanced=${advanced} tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
  await f.ctx.close();
}
for (const p of ["book it for two of us", "yes book it, pass this time",
    "book it next thursday", "book it at 10 45", "i am in to move it",
    "yes book it, you know best", "book it for a checkup",
    "yes book it, give this one a miss", "book it a week thursday",
    "yes book it, any will do"])
  await e2eMaya("Thursday morning works", p, false, "confirmAM rejected");
await e2eMaya("Thursday morning works", "book it at half past ten", true, "confirmAM clear");
await e2eMaya("Thursday morning works", "ideally thursday morning", true, "confirmAM clear");
await e2eMaya("Thursday afternoon", "book it thursday morning", false, "confirmPM rejected");
await e2eMaya("Thursday afternoon", "yes please book it thursday afternoon", true, "confirmPM clear");
async function e2eSam(phrase, shouldCancel) {
  const f = await newPage();
  await samTo(f.page, "cancel");
  const before = await tickets(f.page);
  await speak(f.page, phrase); await f.page.waitForTimeout(300);
  const ts = await tickets(f.page);
  const cancelled = ts.some((t) => t.status === "Cancelled" || t.status === "Callback logged");
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot])) ===
    JSON.stringify(before.map((t) => [t.status, t.slot]));
  check(`E2E sam "${phrase}"`, shouldCancel ? cancelled : (!cancelled && unchanged),
    `tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
  await f.ctx.close();
}
for (const p of ["i am in to book it", "yes cancel it, pass this time",
    "yes cancel it, friday by choice", "cancel the friday checkup",
    "yes cancel it, you know best"])
  await e2eSam(p, false);
await e2eSam("cancel it friday at eleven please", true);
await e2eSam("yes please cancel it", true);
/* Callback scene */
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, pass this time", "yes, you know best",
    "yes, give this one a miss", "yes, any will do", "yes, like before please"]) {
  const f = await newPage({ seed: [seedTicket] });
  await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
  await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
  await speak(f.page, phrase); await f.page.waitForTimeout(300);
  const body = await f.page.locator(".callback-scene").innerText().catch(() => "");
  const ts = await tickets(f.page);
  check(`E2E callback "${phrase}" resolves nothing`,
    /didn't match/.test(body) && ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt,
    `status=${ts[0].status}`);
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
/* 390px */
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
console.log(`\nD-33 probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
