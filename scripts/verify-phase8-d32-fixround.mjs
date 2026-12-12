// Phase 8 D-32 fix-round builder probe: full-value comparison
// (day + part-of-day + clock time + named person + relative
// direction must fit an offered combo; same-day-different-time
// affirming tails, bare imperatives, soft heads and booked-for
// forms clarify), willingness soft heads (down/game/up for/in
// for/on board/open) under the same tail guard, let-it-slide/
// pass withdrawal family, rather/preferably/preference finals
// (distinct chip resolves, non-offered clarifies, final segment
// wins), deference + same-as/usual/regular with any noun, bare
// soft + benign place/channel complements commit. Every D-32
// example from independent D-31 re-QA at confirm/cancel/move +
// rotated beats, several hundred fresh unseen phrasings, E2E
// (Maya D-32 confirm stores nothing; Sam cancel-after-Friday
// cancels nothing; callback let-it-slide/friday-rather resolves
// nothing; clear speech completes), 390px, zero console errors.
// D-31..D-25 probes run separately. Headless, stubbed
// SpeechRecognition — no mic, real audio never claimed.
// External images route-aborted. No Vercel calls (upload 429).
// Run: node scripts/verify-phase8-d32-fixround.mjs [baseUrl]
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
/* A: same-day-different-time / different-value affirming tails.
   QA D-32 verbatim first, then fresh unseen components. */
const heads = ["decided", "sorted", "confirmed", "agreed", "settled", "arranged", "handled", "planned", "booked", "scheduled", "resolved", "finalised"];
const mismatchBook = [
  "to book it thursday afternoon", "booking it thursday afternoon", "to book it in the afternoon",
  "to book it at two thirty", "to book it with doctor lee", "booking it for the evening",
  "to book it thursday evening", "to book it at eleven", "booking it at three", "to book it at half past two",
  "to book it with doctor patel", "booking it with nurse smith", "to book it after thursday",
  "to book it before thursday", "booking it earlier", "to book it later in the day",
  // fresh
  "to book it at quarter past two", "booking it at two", "to book it wednesday afternoon",
  "to book it with dentist brown", "booking it in the evening", "to book it at four thirty",
  "to reserve it thursday afternoon", "confirming it for the afternoon", "to keep it thursday afternoon",
  "booking it after lunch", "to book it before lunch", "booking it at twelve thirty",
];
for (const h of heads) {
  N("confirm", mismatchBook.map((t) => `${h} ${t}`));
  N("moveconfirm", mismatchBook.map((t) => t.replace("book", "move").replace("booking", "moving").replace("reserve", "move").replace("confirming", "moving").replace("keep", "move")).map((t) => `${h} ${t}`));
}
N("confirm", ["book it thursday afternoon", "yes book it thursday afternoon", "book it in the afternoon",
  "book it at two thirty", "book it with doctor lee", "eager to book it thursday afternoon",
  "good with thursday afternoon", "booked for thursday afternoon", "confirmed thursday afternoon by phone",
  "book it at two", "book it wednesday afternoon", "book it in the evening", "reserve it for the afternoon",
  "book it with nurse jones", "book it after friday", "yes book it at three thirty"]);
N("slot", ["thursday morning with doctor lee", "thursday afternoon with doctor patel",
  "thursday morning at two thirty", "thursday afternoon at ten thirty", "wednesday afternoon",
  "thursday evening", "thursday morning in the afternoon", "morning with doctor smith",
  "thursday morning at eleven", "wednesday at two"]);
N("samconfirm", ["decided cancelling it on friday afternoon", "sorted cancelling it on friday afternoon",
  "confirmed cancelling it on friday afternoon", "agreed cancelling it on friday afternoon",
  "settled cancelling it on friday afternoon", "arranged cancelling it on friday afternoon",
  "cancel it after friday", "yes cancel it after friday", "cancel it friday afternoon",
  "cancel it at two thirty", "cancel it in the afternoon", "decided to cancel it thursday afternoon",
  "cancel it before friday", "cancel it with doctor lee", "decided cancelling it at three"]);
N("moveconfirm", ["decided to move it thursday afternoon", "sorted to move it thursday afternoon",
  "confirmed to move it thursday afternoon", "agreed to move it thursday afternoon",
  "settled to move it thursday afternoon", "move it thursday afternoon", "move it earlier",
  "yes move it earlier", "decided pushing it back", "sorted pushing it back", "confirmed pushing it back",
  "agreed pushing it back", "settled pushing it back", "fine to move it thursday afternoon",
  "move it later", "bring it forward", "pull it forward", "push it back", "move it back",
  "move it at two thirty", "move it with doctor lee", "move it after thursday", "shift it earlier",
  "decided pulling it forward", "move it in the afternoon"]);
N("handoff", ["get someone thursday afternoon", "get someone at two thirty", "yes get someone tomorrow",
  "get someone with doctor lee"]);
N("neg", ["today at four", "today in the morning", "tomorrow at three", "yes today at ten",
  "today at three with doctor lee", "tomorrow afternoon please"]);

/* B: soft willingness heads under the same tail guard */
const softHeads = ["down", "game", "up for", "in for", "on board", "keen", "eager", "willing", "open", "ready", "happy", "fine", "cool", "good"];
for (const h of softHeads) {
  N("confirm", [`${h} to move it`, `${h} to cancel it`, `${h} with thursday afternoon`, `${h} for friday`]);
  N("samconfirm", [`${h} to book it`, `${h} to keep it`, `${h} to move it`]);
  N("moveconfirm", [`${h} to book it`, `${h} to cancel it`, `${h} with thursday afternoon`]);
}
N("confirm", ["down to move it", "game to move it", "on board to move it", "up for moving it"]);
N("samconfirm", ["down to book it", "game to book it", "in for booking it"]);

/* C: let-it-slide / pass withdrawal family, every beat */
const slide = ["let it slide", "let that slide", "let this pass", "let it pass", "let it ride",
  "give it a miss", "give that a pass", "pass on it", "pass on that", "let things slide",
  "leave it slide", "let it rest", "i will let it slide", "just let it go"];
for (const f of slide) {
  N("confirm", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveconfirm", [`yes move it, ${f}`]);
  N("handoff", [`get someone, ${f}`]);
  N("neg", [`today at three, ${f}`]);
  N("slot", [`thursday morning, ${f}`]);
}
add("slot", ["thursday morning, let afternoon slide", "thursday afternoon, let morning slide"], "*");

/* D: rather / preferably / preference finals */
const ratherBad = ["friday rather", "rather friday please", "friday for preference",
  "friday rather than thursday", "monday rather", "preferably friday", "friday preferably",
  "my preference is friday", "i prefer friday", "preference for monday", "rather monday morning",
  "saturday for preference", "preferably saturday morning"];
for (const f of ratherBad) {
  N("neg", [`today at three, ${f}`, f]);
  N("moveconfirm", [`yes move it, ${f}`]);
  N("confirm", [`yes book it, ${f}`]);
  N("handoff", [`get someone, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
}
N("confirm", ["yes book it, actually friday rather", "yes book it, actually rather friday"]);
add("slot", ["preferably thursday afternoon", "thursday afternoon rather", "rather thursday afternoon",
  "thursday afternoon for preference", "i prefer thursday afternoon"], "~afternoon");
add("neg", ["tomorrow rather", "preferably tomorrow morning", "tomorrow morning rather",
  "rather tomorrow morning", "tomorrow at ten instead", "tomorrow morning instead"], "~10:00");
add("neg", ["today rather", "preferably today at three"], "~3:00");

/* E: deference + same-as/usual/regular, any noun, every beat */
const deference = ["any time you like", "pick whichever", "any of those works for you",
  "any day you want", "choose whichever", "pick any time", "whichever works", "whatever works for you",
  "any slot is fine", "any of them works", "your pick", "either way is fine", "i am easy",
  "not fussed", "no strong preference", "any time works for me", "select whichever you like"];
for (const f of deference) {
  N("confirm", [`yes book it, ${f}`]);
  N("neg", [`today at three, ${f}`, f]);
  N("handoff", [`get someone, ${f}`, f]);
  N("slot", [`thursday morning, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveconfirm", [`yes move it, ${f}`]);
}
const sameAs = ["same time as last week", "same as my last appointment", "usual one please",
  "my regular doctor please", "the usual doctor please", "same nurse as before",
  "same as the last visit", "like my last appointment", "the regular slot please",
  "my usual time please", "our normal arrangement", "the standard one", "regular dentist please",
  "same day as last month", "like the last time please"];
for (const f of sameAs) {
  N("confirm", [`yes book it, ${f}`, f]);
  N("neg", [`today at three, ${f}`]);
  N("handoff", [`get someone, ${f}`, f]);
  N("slot", [`thursday morning, ${f}`]);
}

/* F: clear speech, benign complements, bare/soft clear */
let clearTotal = 0, clearOk = 0;
const benignBefore = CASES.length;
S("confirm", ["yes please book it", "book it please", "book it thursday morning", "book it at ten thirty",
  "decided to book it", "decided to book it for thursday", "booked for thursday morning",
  "confirmed for thursday morning", "planned for thursday morning", "confirmed at reception",
  "sorted with the clinic", "agreed over the phone", "confirmed by email for thursday",
  "sorted with reception for thursday", "agreed with the clinic for thursday morning",
  "confirmed online", "sorted booking it online", "confirmed by email", "booked over the phone",
  "keen", "eager", "i am down", "down for thursday", "game for thursday", "on board",
  "on board with thursday", "up for thursday", "down to book it", "game to book it",
  "keen to book it", "eager to book it", "good with thursday morning", "fine with thursday",
  "all set", "sure", "ready", "happy to book it", "thursday morning is perfect",
  "confirmed thursday morning by phone", "decided to book it at reception"]);
S("slot", ["thursday morning please", "thursday afternoon please", "morning please", "afternoon please",
  "cool with thursday morning", "down for thursday morning", "game for thursday afternoon",
  "earlier if you have it", "thursday afternoon at two", "thursday morning at ten thirty"]);
S("samconfirm", ["yes please cancel it", "cancel it please", "decided to cancel it",
  "cancel my friday appointment", "ready to cancel it", "down to cancel it", "game to cancel it",
  "sorted cancelling it online", "confirmed cancelling it at reception"]);
S("moveconfirm", ["yes please move it", "move it please", "decided to move it",
  "decided to move it to thursday morning", "move it to thursday morning", "down to move it please",
  "ready to move it", "sorted moving it online"]);
S("neg", ["today at three please", "three oclock works", "yes call me at three",
  "tomorrow at ten please", "tomorrow morning please"]);
S("handoff", ["get someone please", "a person please", "connect me please"]);
const benignCount = CASES.length - benignBefore;

/* G: marker + clear final supersedes every D-32 class */
S("confirm", ["let it slide, actually yes book it", "friday rather, actually yes book it",
  "any time you like, actually yes book it", "usual one please, actually yes book it",
  "book it for my wife, actually yes book it", "keep it for now, actually yes book it",
  "down to move it, actually yes book it", "book it thursday afternoon, actually yes book it"]);
add("samconfirm", ["keep it for now, actually cancel it", "let it slide, actually cancel it"], "~cancel");
add("moveconfirm", ["let it slide, actually move it"], "~move");
add("slot", ["thursday morning, actually thursday afternoon"], "~afternoon");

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
  for (const phrase of ["book it thursday afternoon", "decided to book it thursday afternoon",
      "book it at two thirty", "book it with doctor lee", "down to move it",
      "yes book it, let it slide", "yes book it, actually friday rather",
      "yes book it, any time you like"]) {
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
  for (const phrase of ["cancel it after friday", "decided cancelling it on friday afternoon",
      "down to book it", "yes cancel it, let it slide", "yes cancel it, friday rather"]) {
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
  for (const phrase of ["yes, let it slide", "yes, friday rather", "yes, any time you like",
      "yes, usual one please", "yes, pick whichever"]) {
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
  await speak(f.page, "yes please"); await f.page.waitForTimeout(400);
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
console.log(`\nD-32 probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher cases=${CASES.length} (benign/clear block=${benignCount}), clear rate ${clearOk}/${clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
