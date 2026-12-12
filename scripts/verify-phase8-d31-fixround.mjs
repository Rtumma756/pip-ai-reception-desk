// Phase 8 D-31 fix-round builder probe: affirming-tail exemption
// is value-aware (other/another + noun, non-offered day, next
// month/week, yesterday, until <day>, without/not/never +
// gerund/infinitive void it, however phrased); soft affirmation
// heads (all set / ready / pleased / sure / certain / set /
// good / signed up / wrapped up / sealed / slotted in / inked
// in / in the diary, evaluation adjectives and idiom heads)
// take the same tail guard, bare soft affirmations still
// commit; dead-to-me / dead-duck / let-it-go / passed-me-by
// moved-on finals clarify at every beat, distinct alternative
// still resolves; instead-value, deference, same-as and
// third-party-pass finals clarify, marker + clear final
// supersedes; benign place/channel/value complements commit
// (confirmed at reception, booked in for Thursday, sorted with
// the clinic, agreed over the phone). Every D-31 example from
// independent D-30 re-QA at confirm/cancel/move + rotated
// beats, every head x smuggled-modifier tails, several hundred
// fresh unseen phrasings, E2E (Maya D-31 confirm stores
// nothing; Sam decided-without-cancelling cancels nothing;
// callback same-as/deference resolves nothing; clear speech
// completes), 390px, zero console errors. D-30..D-25 probes
// run separately. Headless, stubbed SpeechRecognition — no
// mic, real audio never claimed. External images route-aborted.
// No Vercel calls (upload 429).
// Run: node scripts/verify-phase8-d31-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3131";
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
const add = (beat, arr, want) => arr.forEach((s) => CASES.push([beat, s, want]));
const N = (beat, arr) => add(beat, arr, null);
const S = (beat, arr) => add(beat, arr, "*");

/* A: every participle head x smuggled-modifier affirming tails.
   QA D-31 verbatim first, then fresh unseen modifiers. */
const heads = ["decided", "sorted", "confirmed", "agreed", "handled", "settled", "planned", "arranged", "booked", "scheduled", "resolved", "finalised"];
const smuggleBook = [
  "to book it on monday", "booking the other slot", "without booking it", "to book it yesterday",
  "to keep it until friday", "booking it for next month", "to keep the other appointment",
  "to book it next week", "booking it for the other clinic", "booking it at another branch",
  "to reserve it for someone else", "confirming it for friday", "to book a different slot",
  "keeping it for my sister", "to book it in my husbands name", "not to book it", "never to book it",
  // fresh
  "to book it on saturday", "booking another appointment", "to keep it till monday",
  "without confirming it", "not booking it", "never booking it", "to book it tonight",
  "booking it for the evening", "to reserve a different appointment", "to book it at eleven",
  "booking it somewhere else", "to book it later", "keeping the other slot", "to confirm it for tuesday",
  "to book it next year", "booking it in two weeks", "to book the new slot", "booking it down the road",
  "to keep it until monday", "without reserving it", "to book it at the hospital", "booking it in a hurry",
];
const smuggleCancel = [
  "without cancelling it", "to scrap it next month", "cancelling the other appointment",
  "to cancel it next week", "not to cancel it", "never to cancel it", "cancelling it maybe",
  "my sister will cancel it", "to cancel it pending approval",
  // fresh
  "to cancel it on monday", "cancelling another appointment", "without scrapping it",
  "to cancel it yesterday", "scrapping it next year", "to cancel it later",
  "cancelling it for someone else", "to bin the other booking", "not cancelling it",
  "to cancel it in a month", "cancelling it at another clinic", "to drop it until friday",
];
const smuggleMove = [
  "to move it to the other clinic", "to move it next month", "to shift it to monday",
  "to move the other appointment", "without moving it", "not to move it", "moving it to another branch",
  "to move it pending approval",
  // fresh
  "to move it to tuesday", "moving another appointment", "without shifting it",
  "to move it yesterday", "shifting it next year", "to move it later", "moving it somewhere else",
  "to reschedule it for saturday", "not moving it", "to move it in two weeks",
  "moving it to a different clinic", "to shift it until monday",
];
for (const h of heads) {
  N("confirm", smuggleBook.map((t) => `${h} ${t}`));
  N("samconfirm", smuggleCancel.map((t) => `${h} ${t}`));
  N("moveconfirm", smuggleMove.map((t) => `${h} ${t}`));
  // wrong-action affirming tails with smuggled modifiers, rotated
  N("confirm", [`${h} to cancel it on monday`, `${h} moving it next month`, `${h} without moving it`]);
  N("samconfirm", [`${h} to book it on monday`, `${h} keeping it until friday`, `${h} without booking it`]);
  N("moveconfirm", [`${h} to book it next month`, `${h} cancelling the other appointment`, `${h} without cancelling it`]);
}
/* bare action-verb smuggle, no head */
N("confirm", ["book it on monday", "book the other slot", "book it next month", "book it yesterday",
  "keep it until friday", "reserve another slot", "book it at another clinic", "confirm it for saturday"]);
N("samconfirm", ["cancel the other appointment", "scrap it next month", "cancel it on monday", "cancel it later"]);
N("moveconfirm", ["move it to the other clinic", "move it next month", "shift it to monday", "move the other appointment"]);

/* B: soft affirmation heads x wrong-action / different-value tails */
const softHeads = ["all set", "ready", "willing", "prepared", "keen", "glad", "pleased", "content", "happy",
  "fine", "okay", "perfect", "great", "sure", "certain", "set", "good", "signed up", "signed off",
  "wrapped up", "sealed", "closed", "logged", "recorded", "filed", "processed", "dealt with", "seen to",
  "pencilled in", "slotted in", "inked in", "in the diary", "put in the diary",
  // fresh heads one step beyond the QA list
  "delighted", "thrilled", "eager", "satisfied", "comfortable", "chuffed", "cool", "lovely", "brilliant",
  "amazing", "alright", "count me in", "sign me up", "lock it in", "done deal", "green light",
  "thumbs up", "put me down", "book me in"];
for (const h of softHeads) {
  N("confirm", [`${h} to move it`, `${h} to cancel it`, `${h} for friday`, `${h} with my sister`, `${h} at another clinic`, `${h} on monday`, `${h} next month`]);
  N("samconfirm", [`${h} to book it`, `${h} to keep it`, `${h} for monday`]);
  N("moveconfirm", [`${h} to book it`, `${h} to cancel it`, `${h} for monday`]);
}
N("confirm", ["yes book it, signed up for friday", "yes book it, all set to cancel it", "yes book it, ready to move it"]);

/* C: moved-on idioms, QA + fresh, every beat */
const movedOn = [
  "thursday is dead to me", "that slot is dead to me", "that appointment is a dead duck",
  "i have let that one go", "that slot has passed me by", "i have moved past it",
  "i have put it behind me", "i have closed that chapter", "that slot is a non-starter",
  "it is water under the bridge", "that one is ancient history", "i have written that one off",
  "thursday is off my radar", "let it go completely", "that ship has well and truly sailed",
  "thursday has come and gone", "done with thursday entirely", "i have drawn a line under it",
  // fresh
  "thursday is dead to us", "that is a dead dodo", "let this one go", "i let it go",
  "it has passed us by", "drawn a line under that", "that slot is dead to us",
  "we have let that one go", "thursday has passed me by", "that appointment is dead to me",
];
for (const f of movedOn) {
  N("confirm", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveconfirm", [`yes move it, ${f}`]);
  N("handoff", [`get someone, ${f}`]);
  N("neg", [`today at three, ${f}`]);
}
add("slot", ["thursday morning, afternoon is dead to me"], "~morning");
add("slot", ["thursday afternoon, morning is dead to me"], "~afternoon");
add("slot", ["thursday morning, let afternoon go"], "~morning");
N("slot", ["thursday morning, i have moved past it"]);

/* D: instead-value / deference / same-as / third-party pass */
N("confirm", ["yes book it, thursday afternoon instead", "yes book it, friday instead please",
  "agreed, wednesday instead", "yes book it, monday instead", "book it, saturday instead please"]);
N("moveconfirm", ["yes move it, friday instead", "yes move it, thursday afternoon instead please",
  "yes move it, monday instead"]);
N("neg", ["today at three, tomorrow instead", "agreed, four instead", "yes, tomorrow instead please"]);
add("slot", ["thursday afternoon instead", "not thursday morning, thursday afternoon instead"], "~afternoon");
add("neg", ["no, tomorrow morning instead", "tomorrow morning instead"], "~tomorrow");
const deference = ["up to you", "your choice", "dealers choice", "surprise me", "you pick", "pick for me",
  "whatever you think best", "i will leave it to you", "leave it with you", "your decision",
  "any of them is fine", "either one suits me", "i dont mind which", "no preference at all",
  "whatever is easiest for you", "whichever you prefer", "you choose for me", "i trust your judgement",
  // fresh
  "you decide for me", "any of those is fine", "either is fine", "both are fine", "no preference",
  "whatever you prefer", "choose for me please"];
for (const f of deference) {
  N("confirm", [`yes book it, ${f}`]);
  N("neg", [`agreed, ${f}`]);
  N("handoff", [`get someone, ${f}`]);
  N("slot", [`thursday morning, ${f}`]);
}
N("handoff", ["get someone, no preference at all"]);
const sameAs = ["same person as last time", "same as usual", "whoever i had before", "the usual arrangement",
  "same doctor as before", "like last time please", "as before please", "the normal slot",
  "my regular time", "same setup as last visit",
  // fresh
  "same dentist as before", "like last visit please", "as usual please", "same one as last time"];
for (const f of sameAs) {
  N("handoff", [`get someone, ${f}`]);
  N("neg", [`today at three, ${f}`]);
  N("confirm", [`yes book it, ${f}`]);
}
const thirdParty = ["my sister can have it", "give it to my sister", "let my husband take it",
  "pass it to the next person", "someone else can use it", "offer it to whoever is waiting",
  "my neighbour needs it more", "hand my slot to someone else", "let another patient have my place",
  "give my place away",
  // fresh
  "pass it to another patient", "give my slot away", "let someone else take it"];
for (const f of thirdParty) {
  N("confirm", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("neg", [`today at three, ${f}`]);
}

/* E: benign-complement + bare soft + clear speech (expect commit) */
let clearTotal = 0, clearOk = 0;
const benignBefore = CASES.length;
S("confirm", [
  "confirmed at reception", "booked in for thursday", "sorted with the clinic", "agreed over the phone",
  "confirmed by text", "booked through the clinic", "sorted at the front desk", "agreed with reception",
  "confirmed in the diary", "booked in my diary", "settled with the clinic", "handled at reception",
  "planned for thursday morning", "arranged with the clinic", "scheduled for thursday",
  "reserved for thursday morning", "confirmed for thursday morning", "agreed for thursday",
  "sorted for thursday", "booked for thursday morning", "decided on thursday", "settled on thursday morning",
  "confirmed with the clinic", "agreed at reception", "booked in for thursday morning",
  "confirmed over the phone", "sorted over the phone", "handled over the phone",
  "confirmed with reception", "booked with the clinic", "agreed with the clinic",
  "decided to book it at reception", "confirmed booking it over the phone", "sorted booking it with the clinic",
  // fresh benign complements
  "planned with the clinic", "arranged at reception", "scheduled with the clinic", "reserved at reception",
  "confirmed by email", "agreed by text", "booked over the phone", "sorted by email",
  "decided to book it with the clinic", "confirmed booking it at reception", "handled with the clinic",
  "settled at reception", "planned for thursday", "scheduled for thursday morning",
  "all set for thursday", "ready for thursday morning", "happy with thursday", "sure for thursday",
  "signed up for thursday", "in the diary for thursday", "good for thursday", "pleased with thursday",
  "count me in for thursday", "sign me up for thursday", "lock it in for thursday",
]);
S("samconfirm", ["decided to cancel it over the phone", "sorted cancelling it with the clinic",
  "confirmed cancelling it at reception", "ready to cancel it", "glad to cancel it", "pleased to cancel it",
  "happy to cancel it", "all set to cancel it", "certain to cancel it", "decided to cancel it with the clinic"]);
S("moveconfirm", ["decided to move it over the phone", "sorted moving it with the clinic",
  "ready to move it", "glad to move it", "pleased to move it", "all set to move it",
  "decided to move it to thursday morning", "confirmed moving it at reception"]);
S("confirm", ["all set", "sure", "sealed", "wrapped up", "signed up", "slotted in", "inked in",
  "in the diary", "ready", "set", "certain", "good to go", "ready to go", "happy to book it",
  "pleased to book it", "glad to book it", "ready to book it", "thursday morning is perfect",
  "yes please book it", "book it please", "that works for me", "i will be there thursday",
  "please go ahead and book it", "yes thursday morning suits me", "decided to book it",
  "decided to book it for thursday", "sorted after booking it", "handled by booking it"]);
S("slot", ["thursday morning please", "morning please", "the morning one", "thursday afternoon please", "afternoon please"]);
S("samconfirm", ["yes please cancel it", "cancel it please", "go ahead and cancel it", "all set", "decided to cancel it"]);
S("moveconfirm", ["yes please move it", "move it please", "go ahead and move it", "all set", "decided to move it"]);
S("neg", ["today at three please", "three oclock works", "yes call me at three"]);
S("handoff", ["get someone please", "a person please", "connect me please"]);
const benignCount = CASES.length - benignBefore;

/* F: marker + clear final supersedes every D-31 class */
S("confirm", ["sorted with my sister, actually yes book it", "decided to move it, actually book it please",
  "thursday is dead to me, actually yes book it", "up to you, actually yes book it",
  "your choice, actually yes book it", "same as usual, actually yes book it",
  "decided to book it on monday, actually yes book it", "all set to move it, actually yes book it",
  "yes book it, friday instead, actually yes book it"]);
add("slot", ["thursday morning, actually thursday afternoon"], "~afternoon");
add("samconfirm", ["decided to book it, actually cancel it"], "~cancel");
add("moveconfirm", ["decided to cancel it, actually move it"], "~move");

const byBeat = {};
for (const c of CASES) (byBeat[c[0]] ||= []).push(c);
async function runBeat(page, beat) {
  for (const [, spoken, want] of byBeat[beat] || []) {
    const got = await page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
    const ok = want === null ? got === null
      : want === "*" ? got !== null
      : (got ?? "").toLowerCase().includes(want.slice(1));
    if (want === "*") { clearTotal++; if (ok) clearOk++; }
    check(`${beat} "${spoken}" -> ${want}`, ok, `got ${JSON.stringify(got)}`);
  }
}

/* Maya: slot -> confirm -> neg, plus E2E voice at confirm */
{
  const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  for (const n of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042"])
    await page.getByRole("button", { name: n, exact: true }).click();
  await page.waitForTimeout(200);
  await runBeat(page, "slot");
  await page.getByRole("button", { name: "Thursday morning works", exact: true }).click(); await page.waitForTimeout(250);
  await runBeat(page, "confirm");
  for (const phrase of ["decided to book it on monday", "decided booking the other slot",
      "decided without booking it", "decided to book it yesterday", "all set to move it",
      "yes book it, friday instead please", "yes book it, thursday is dead to me"]) {
    const f = await newPage();
    await f.page.getByRole("button", { name: "Answer the call" }).click(); await f.page.waitForTimeout(250);
    for (const n of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042", "Thursday morning works"])
      await f.page.getByRole("button", { name: n, exact: true }).click();
    await f.page.waitForTimeout(250);
    const before = await tickets(f.page);
    await speak(f.page, phrase); await f.page.waitForTimeout(300);
    const body = await f.page.locator("body").innerText(); const ts = await tickets(f.page);
    const stayed = body.includes("Yes, that's perfect") && !body.includes("Would a callback") &&
      JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
      JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null]));
    check(`E2E maya confirm "${phrase}" stores/advances nothing`, stayed,
      `tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
    await f.ctx.close();
  }
  await speak(page, "yes please book it"); await page.waitForTimeout(400);
  let body = await page.locator("body").innerText(); let ts = await tickets(page);
  check("E2E maya clear advances+stores", body.includes("Would a callback") && ts.some((t) => /Thursday/.test(t.slot || "")));
  await runBeat(page, "neg");
  await speak(page, "today at three please"); await page.waitForTimeout(400);
  ts = await tickets(page);
  check("E2E neg clear callback stored", ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")));
  await ctx.close();
}
/* Sam cancel-confirm + E2E */
{
  const { ctx, page } = await newPage();
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click(); await page.waitForTimeout(250);
  await speak(page, "could you cancel it"); await page.waitForTimeout(300);
  await runBeat(page, "samconfirm");
  for (const phrase of ["decided without cancelling it", "decided to scrap it next month",
      "decided cancelling the other appointment", "ready to book it", "yes cancel it, i have let that one go"]) {
    const f = await newPage();
    await f.page.locator(".scenario-card").nth(2).click();
    await f.page.getByRole("button", { name: "Answer the call" }).click(); await f.page.waitForTimeout(250);
    await f.page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
    await f.page.getByRole("button", { name: "Sam Rivera", exact: true }).click(); await f.page.waitForTimeout(250);
    await speak(f.page, "could you cancel it"); await f.page.waitForTimeout(300);
    const before = await tickets(f.page);
    await speak(f.page, phrase); await f.page.waitForTimeout(300);
    const body = await f.page.locator("body").innerText(); const ts = await tickets(f.page);
    const stayed = body.includes("Yes, cancel it") && ts.every((t) => t.status !== "Cancelled") &&
      JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot]));
    check(`E2E sam cancel-confirm "${phrase}" cancels nothing`, stayed,
      `tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
    await f.ctx.close();
  }
  await speak(page, "yes please cancel it"); await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("E2E sam clear cancels", ts.some((t) => t.status === "Cancelled" || /Cancelled/.test(t.slot || "")));
  await ctx.close();
}
/* Move-confirm + handoff */
{
  const { ctx, page } = await newPage();
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.getByRole("button", { name: "Move it to Thursday morning", exact: true }).click(); await page.waitForTimeout(250);
  await runBeat(page, "moveconfirm");
  await ctx.close();
}
{
  const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click(); await page.waitForTimeout(300);
  await runBeat(page, "handoff");
  await ctx.close();
}
/* Callback scene seeded */
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
{
  for (const phrase of ["yes, same person as last time", "yes, your choice", "yes, thursday is dead to me",
      "yes, decided without booking it", "yes, up to you"]) {
    const f = await newPage({ seed: [seedTicket] });
    await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
    await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
    await speak(f.page, phrase); await f.page.waitForTimeout(300);
    const body = await f.page.locator(".callback-scene").innerText().catch(() => "");
    const ts = await tickets(f.page);
    const stayed = /didn't match/.test(body) && ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt;
    check(`E2E callback "${phrase}" resolves nothing`, stayed, `status=${ts[0].status}`);
    await f.ctx.close();
  }
  const f = await newPage({ seed: [seedTicket] });
  await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
  await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
  await speak(f.page, "count me in"); await f.page.waitForTimeout(400);
  const ts = await tickets(f.page);
  check("E2E callback clear resolves", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt);
  await f.ctx.close();
}
/* 390px */
{
  const { ctx, page } = await newPage({ width: 390 });
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  for (const n of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042", "Thursday morning works", "Yes, that's perfect"])
    await page.getByRole("button", { name: n, exact: true }).click();
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("390px zero overflow", overflow <= 0, `overflow=${overflow}`);
  await ctx.close();
}
const realErrors = consoleErrors.filter((e) => !/pip-demo\.gif|pip-mascot\.gif|Failed to load resource/.test(e));
check("zero console/page errors", realErrors.length === 0, realErrors.join(" ; ").slice(0, 200));

const fails = results.filter((r) => !r.ok);
console.log(`\nD-31 probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher cases=${CASES.length} (benign/clear block=${benignCount}), clear rate ${clearOk}/${clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
