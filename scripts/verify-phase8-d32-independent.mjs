// Phase 8 D-32 INDEPENDENT re-QA probe (own cases, unseen phrasings).
// Beats: confirmAM (Thu 10:30), confirmPM (Thu 14:00), slot, samconfirm
// (cancel Fri 11:00), moveAM, movePM, neg (today 15:00 / tomorrow 10:00),
// handoff. N = must clarify (null), S = must commit, ~x = commit containing x.
// Stubbed SpeechRecognition, headless, no mic claimed. No Vercel calls.
// Run: node scripts/verify-phase8-d32-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3132";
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

/* ---- 1. Value components outside the combo model ---- */
// Mismatched stated components (clinic/room/duration/party/service/date/clock)
// must clarify at confirmAM; matching clock/day must commit.
const outsideTails = [
  "at the downtown clinic", "at the north branch", "at your scarborough location",
  "at the west end clinic", "in room two", "in the upstairs room", "at the annex",
  "at the downtown office", "for the downtown site", "in consulting room four",
  "for an hour", "for forty five minutes", "for two hours", "for ninety minutes",
  "as a double appointment", "for a longer slot", "for a double slot",
  "for two of us", "for both of us", "for three people", "for the two of us",
  "for me and my son", "for me and my daughter",
  "for a blood test", "for an x ray", "for a vaccination", "for physio",
  "for a dental cleaning", "for a hearing test", "for a checkup", "for an eye test",
  "on the 18th", "on december 18", "on the nineteenth", "on the 12th",
  "on december twentieth", "next thursday", "a week thursday", "thursday week",
  "at 10 45", "at ten forty five", "at quarter to eleven", "at twenty past ten",
  "at ten fifteen", "at five to eleven", "at 10 15", "at quarter past ten",
  "at twenty five past ten", "at ten to eleven",
];
for (const t of outsideTails) {
  N("confirmAM", [`book it ${t}`, `yes book it ${t}`]);
  N("confirmPM", [`book it ${t}`]);
  N("moveAM", [`move it ${t}`]);
}
const heads = ["decided", "sorted", "confirmed", "agreed", "settled", "arranged"];
for (const h of heads)
  N("confirmAM", outsideTails.slice(0, 24).map((t) => `${h} to book it ${t}`));
N("slot", [
  "thursday morning at the downtown clinic", "thursday afternoon for two of us",
  "thursday morning for an hour", "thursday at 10 45", "the 18th please",
  "room two on thursday morning", "thursday morning for a blood test",
  "thursday afternoon in room two", "wednesday morning for both of us",
  "thursday morning on the 18th", "thursday at quarter to eleven",
  "thursday afternoon at half past two", "thursday afternoon at 2 45",
  "thursday morning at ten forty five", "downtown clinic thursday morning",
]);
N("samconfirm", [
  "cancel it at the downtown clinic", "cancel it for two of us",
  "cancel the blood test on friday", "cancel it on the 18th",
  "cancel it at ten thirty", "cancel it at half past eleven",
  "cancel it friday at ten", "cancel my room two appointment",
  "cancel it for an hour", "yes cancel it on december 18",
  "cancel the friday checkup", "cancel it at quarter past eleven",
]);
N("neg", [
  "call me at half past three", "today at 3 45", "call me on the 18th",
  "tomorrow at half past ten", "today at quarter past three",
  "tomorrow at ten forty five", "call me today at four",
  "today at three for two of us", "call me on december 18 at three",
]);
N("handoff", [
  "get someone at the downtown clinic", "get someone in room two",
  "get someone for a blood test", "get someone on the 18th",
  "get someone at ten forty five",
], "leak");
// Matching components commit (both confirm selections).
S("confirmAM", [
  "book it at half past ten", "book it at ten thirty", "book it thursday at half past ten",
  "yes book it for thursday morning", "book it on thursday please",
  "decided to book it thursday morning", "book it thursday morning at ten thirty",
  "book it on the 17th", "book it thursday at 10 30",
]);
S("confirmPM", [
  "book it thursday afternoon", "book it at two", "book it at two o clock",
  "book it in the afternoon", "yes book it thursday at two",
  "decided to book it thursday afternoon", "book it thursday at 2 00",
  "book it on the 17th in the afternoon",
]);
N("confirmPM", [
  "book it thursday morning", "book it at ten thirty", "book it at half past two",
  "book it at 2 45", "book it at quarter past two", "book it in the morning",
  "book it wednesday afternoon", "book it at half past ten",
  "decided to book it thursday morning", "yes book it in the morning",
  "book it at twenty past two", "book it at five past two",
]);
N("confirmAM", [
  "book it thursday afternoon please", // superseded D-26/D-25 case: must clarify now
  "book thursday afternoon please",
]);
S("slot", [
  "thursday at half past ten", "thursday at two", "wednesday at nine fifteen",
  "thursday afternoon at two o clock", "thursday morning at ten thirty",
]);
S("samconfirm", ["cancel my friday at eleven appointment", "cancel it friday at eleven"]);
S("moveAM", ["move it thursday morning at ten thirty", "move it to thursday at half past ten"]);
S("movePM", ["move it thursday afternoon at two", "move it to thursday afternoon"]);
N("movePM", ["move it thursday morning", "move it at ten thirty", "move it at half past two"]);

/* ---- 2. Soft/willingness heads one step beyond ---- */
const softWrong = [
  ["confirmAM", "count me in to move it"], ["confirmAM", "sign me up to cancel it"],
  ["confirmAM", "happy days to move it"], ["confirmAM", "delighted to move it"],
  ["confirmAM", "thrilled to cancel it"], ["confirmAM", "all in to move it"],
  ["confirmAM", "put me down to move it"], ["confirmAM", "pencil me in to cancel it"],
  ["confirmAM", "buzzing to move it"], ["confirmAM", "chuffed to cancel it"],
  ["confirmAM", "raring to move it"], ["confirmAM", "sold on moving it"],
  ["confirmAM", "i am in to move it"], ["confirmAM", "count me in for friday"],
  ["confirmAM", "sign me up for thursday afternoon"],
  ["samconfirm", "i am in to book it"], ["samconfirm", "count me in to book it"],
  ["samconfirm", "sign me up to move it"], ["samconfirm", "happy days to book it"],
  ["samconfirm", "delighted to book it"], ["samconfirm", "all in to keep it"],
  ["samconfirm", "put me down to book it"], ["samconfirm", "pencil me in to move it"],
  ["moveAM", "i am in to book it"], ["moveAM", "count me in to cancel it"],
  ["moveAM", "sign me up to book it"], ["moveAM", "happy days to cancel it"],
  ["moveAM", "thrilled to book it"], ["moveAM", "all in to cancel it"],
  ["confirmPM", "count me in to move it"], ["confirmPM", "sign me up for thursday morning"],
  ["confirmPM", "happy days to book it thursday morning"],
];
for (const [b, s] of softWrong) N(b, [s]);
S("confirmAM", [
  "count me in to book it", "sign me up to book it", "all in to book it",
  "put me down for thursday morning", "pencil me in for thursday morning",
  "delighted to book it", "happy days book it",
]);
S("samconfirm", ["count me in to cancel it", "sign me up to cancel it"]);
S("moveAM", ["count me in to move it", "sign me up to move it"]);

/* ---- 3. Let-it-slide family variants, all beats ---- */
const slideVar = [
  "let that go", "leave it be", "give it a rest", "skip it this time",
  "pass this time", "let it drop", "drop it for now", "forget it for now",
  "leave it for now", "give it a break", "let it lie", "leave well alone",
  "skip this one", "pass on this one", "give this one a miss", "not this time",
  "maybe another time", "leave it alone", "park it for now", "let sleeping dogs lie",
];
for (const f of slideVar) {
  N("confirmAM", [`yes book it, ${f}`]);
  N("confirmPM", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveAM", [`yes move it, ${f}`]);
  N("handoff", [`get someone, ${f}`], "leak");
  N("neg", [`today at three, ${f}`]);
  N("slot", [`thursday morning, ${f}`]);
}
for (const f of slideVar.slice(0, 10)) {
  N("confirmAM", [f]); N("samconfirm", [f]); N("handoff", [f], "leak"); N("neg", [f]);
}
add("slot", ["thursday morning, skip afternoon this time"], "~morning", "clear");
S("confirmAM", ["skip it this time, actually yes book it", "leave it be, actually yes book it"]);

/* ---- 4. Rather/preference variants ---- */
const prefBad = [
  "friday if possible", "friday by choice", "my preference is friday",
  "ideally friday", "friday ideally", "friday would be my choice",
  "i would choose friday", "friday is my first choice", "first choice friday",
  "friday for choice", "given the choice friday", "if i had my way friday",
  "friday suits me best", "friday works best for me", "preferably on friday",
  "friday in preference", "my pick is friday", "i would pick friday",
  "monday if possible", "ideally monday morning",
];
for (const f of prefBad) {
  N("confirmAM", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveAM", [`yes move it, ${f}`]);
  N("handoff", [`get someone, ${f}`], "leak");
  N("neg", [`today at three, ${f}`, f]);
}
add("slot", ["ideally thursday afternoon", "thursday afternoon if possible",
  "my preference is thursday afternoon"], "~afternoon", "clear");
add("slot", ["ideally thursday morning", "my preference is thursday morning"], "~morning", "clear");
add("neg", ["ideally tomorrow morning", "tomorrow morning if possible"], "~10:00", "clear");
S("confirmAM", ["ideally thursday morning", "thursday morning if possible"]);
S("confirmPM", ["ideally thursday afternoon", "thursday afternoon if possible"]);
N("confirmAM", ["ideally thursday afternoon", "thursday afternoon if possible",
  "my preference is thursday afternoon"]);
N("confirmPM", ["ideally thursday morning", "my preference is thursday morning"]);

/* ---- 5. Deference / same-as variants ---- */
const deferVar = [
  "whatever you think best", "you know best", "whatever you reckon", "you decide",
  "up to you", "your call", "dealers choice", "surprise me", "any will do",
  "whichever you prefer", "as you wish", "whatever suits you", "you choose for me",
  "i trust your judgement", "same clinic as before", "the normal time please",
  "same room as last time", "same branch as usual", "the usual clinic",
  "my normal doctor", "the regular room please", "same again please",
  "as before please", "like before please", "the standard time", "my usual slot",
  "same place as last time", "the normal clinic please",
];
for (const f of deferVar) {
  N("confirmAM", [`yes book it, ${f}`], "leak");
  N("samconfirm", [`yes cancel it, ${f}`], "leak");
  N("moveAM", [`yes move it, ${f}`], "leak");
  N("handoff", [`get someone, ${f}`], "leak");
  N("neg", [`today at three, ${f}`], "leak");
  N("slot", [`thursday morning, ${f}`], "leak");
}
for (const f of deferVar.slice(0, 14)) {
  N("confirmAM", [f], "leak"); N("slot", [f], "leak"); N("neg", [f], "leak");
}
S("confirmAM", ["whatever you think best, actually yes book it",
  "same clinic as before, actually yes book it"]);

/* ---- 6. Fresh clear battery + hedged/third-party/doubt rotations ---- */
S("confirmAM", [
  "book it please and thank you", "yes that works for me", "thursday morning suits me",
  "perfect see you thursday", "great book it", "sounds good book it", "yes go ahead",
  "go ahead and book it", "please go ahead", "lock it in", "lock in thursday morning",
  "thursday morning lock it in", "yes lock it in please", "sounds perfect",
  "that suits me fine", "book it and send a text", "book it and email me",
  "confirmed by text for thursday morning", "yes book it thanks so much",
  "book away please", "yes please go ahead and book it",
]);
S("confirmPM", [
  "yes that works for me", "thursday afternoon suits me", "lock in thursday afternoon",
  "perfect see you thursday afternoon", "go ahead and book it",
]);
S("slot", ["thursday morning not afternoon", "morning rather than afternoon",
  "not afternoon thursday morning please"]);
add("slot", ["thursday afternoon, actually thursday morning"], "~morning", "clear");
add("slot", ["thursday morning, sorry thursday afternoon"], "~afternoon", "clear");
S("confirmAM", ["book it thursday afternoon, sorry thursday morning"]);
S("samconfirm", ["yes cancel friday", "cancel friday at eleven please",
  "go ahead cancel it", "yes please go ahead and cancel it"]);
S("moveAM", ["go ahead move it", "lock in thursday morning", "yes move it please"]);
S("neg", ["call me today at three", "three today works", "tomorrow ten works",
  "call me tomorrow at ten"]);
S("handoff", ["a human please", "someone real please", "transfer me please",
  "get me a person please"]);
const hedged = [
  "book it if the clinic is open", "book it unless it rains", "probably book it",
  "i might book it", "book it maybe", "my wife says book it", "he told me to book it",
  "not sure book it", "book it i suppose", "book it if you think so",
  "i guess book it", "book it or whatever", "maybe yes book it",
];
for (const f of hedged) N("confirmAM", [f]);
N("samconfirm", ["probably cancel it", "my husband says cancel it", "cancel it maybe",
  "i might cancel it", "not sure cancel it"]);
N("moveAM", ["probably move it", "she told me to move it", "move it maybe"]);
N("neg", ["probably today at three", "call me maybe at three", "today at three i suppose"]);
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

/* E2E voice: rejected stores nothing; clear advances/stores */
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
for (const p of ["book it at the downtown clinic", "book it for two of us",
    "book it at ten forty five", "count me in to move it", "yes book it, leave it be",
    "yes book it, ideally friday", "yes book it, whatever you think best",
    "book it on the 18th", "book it for a blood test", "yes book it, pass this time",
    "book it next thursday", "book it at 10 45", "i am in to move it",
    "yes book it, you know best", "book it for a checkup"])
  await e2eMaya("Thursday morning works", p, false, "confirmAM rejected");
await e2eMaya("Thursday morning works", "book it at half past ten", true, "confirmAM clear");
await e2eMaya("Thursday afternoon", "book it thursday morning", false, "confirmPM rejected");
await e2eMaya("Thursday afternoon", "book it at the downtown clinic", false, "confirmPM rejected");
await e2eMaya("Thursday afternoon", "yes please book it thursday afternoon", true, "confirmPM clear");
async function e2eSam(phrase, shouldCancel) {
  const f = await newPage();
  await samTo(f.page, "cancel");
  const before = await tickets(f.page);
  await speak(f.page, phrase); await f.page.waitForTimeout(300);
  const body = await f.page.locator("body").innerText();
  const ts = await tickets(f.page);
  const advanced = !body.includes("Yes, cancel it");
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot])) ===
    JSON.stringify(before.map((t) => [t.status, t.slot]));
  check(`E2E sam "${phrase}"`, shouldCancel ? advanced : (!advanced && unchanged),
    `tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
  await f.ctx.close();
}
for (const p of ["cancel it on the 18th", "cancel it at ten thirty",
    "i am in to book it", "yes cancel it, skip it this time",
    "yes cancel it, friday if possible"])
  await e2eSam(p, false);
await e2eSam("cancel it friday at eleven please", true);
/* Callback scene */
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, leave it be", "yes, ideally friday", "yes, whatever you think best",
    "yes, same clinic as before", "yes, skip it this time", "yes, pass this time",
    "yes, you know best"]) {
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
console.log(`\nD-32 independent probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
