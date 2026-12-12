// Builder probe for the default-clarify fix round 2
// (independent verification Dec 12, 2026 NO-SHIP: 82 hunt
// wrong commits + clear 591/794). Scoped to the two defect
// kinds only: (1) rejection/conflict finals clarify at
// every beat + stated exact clock must match; (2) clear
// frames commit (soft/evaluative head + please <action>
// it, i can do/make <matching value>, alright/all right,
// bare matching clock, suits/fine-by-me, slot sooner/
// first/later/prefer, handoff person requests). Widened
// frames must still clarify with a mismatched value or a
// rejecting tail. E2E stubbed SpeechRecognition, 390px.
// Run: node scripts/verify-phase8-default-clarify-fixround2.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3172";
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
const seenCase = new Set();
const add = (beat, arr, want, cls) => arr.forEach((s) => { const k = beat + "|" + s + "|" + cls; if (!seenCase.has(k)) { seenCase.add(k); CASES.push([beat, s, want, cls]); } });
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

/* ===== (1) WRONG COMMITS -> clarify, by class ===== */
atEveryBeat(["pass", "i will pass", "thanks but no", "thanks but no thanks",
  "without me", "miss it", "that will be the day", "diary is full",
  "diary full", "fully booked", "booked up", "working then", "away then",
  "absent", "mark me absent", "impossible", "call me back about it",
  "no thanks", "no thank you", "calendar is full", "schedule full",
  "booked solid", "give it a miss", "pass on this one", "ring me back about it"]);
for (const b of ["confirmAM", "confirmPM", "samconfirm", "moveAM", "movePM", "handoff"]) {
  N(b, ["yes, pass", "yes, thanks but no", "yes, without me", "yes, miss it",
    "yes, that will be the day", "yes, diary is full", "yes, fully booked",
    "yes, booked up", "yes, working then", "yes, away then", "yes, absent",
    "yes, impossible", "yes but no", "yeah, that will be the day",
    "yes, no thanks", "yes, no thank you"]);
}
N("confirmAM", ["book it, pass", "book it, i will pass", "book it without me",
  "book it, thanks but no thanks", "book thursday at ten",
  "book thursday at eleven", "thursday at ten please",
  "see you thursday at ten", "i can do thursday at ten",
  "book thursday at two", "ten oclock please"]);
N("confirmPM", ["book thursday at three", "book thursday at ten thirty",
  "thursday at two thirty please", "see you thursday at three"]);
N("samconfirm", ["cancel it, pass", "cancel it without me",
  "cancel thursday at ten thirty", "remove my thursday appointment please",
  "i cannot make thursday, cancel it"]);
N("handoff", ["get someone, pass", "get someone without me",
  "get someone, no thanks", "get someone, call me back about it"], "leak");
N("neg", ["call me back about it", "today at four, call me back about it",
  "today at ten please"]);
N("slot", ["thursday morning, pass", "thursday at ten please",
  "i prefer the morning, pass"]);

/* widened frames must not weaken guards: mismatched value
   or rejecting tail still clarifies */
N("confirmAM", ["sure, please book it, pass", "perfect please book it, without me",
  "i can do thursday afternoon", "i can make friday morning",
  "alright, pass", "ten thirty please, diary is full",
  "i would like thursday afternoon please", "that suits me, no thanks",
  "sure, please cancel it", "okay, please move it",
  "i can do thursday morning if traffic allows",
  "alright, that will be the day", "see you friday morning",
  "make it friday morning", "not thursday, thursday morning",
  "can i have friday morning please", "go with thursday afternoon please"]);
N("confirmPM", ["i can do thursday morning", "sure, please book it, impossible",
  "two please, pass", "i would like thursday morning please",
  "see you thursday morning", "alright, without me"]);
N("samconfirm", ["sure, please cancel it, pass", "alright, no thanks",
  "remove my friday appointment please, pass",
  "i cannot make friday, cancel it, without me",
  "sure, please book it", "okay, go ahead and book it"]);
N("moveAM", ["sure, please move it, pass", "i can do thursday afternoon, move it",
  "alright, diary is full", "sure, please book it"]);
N("slot", ["as soon as possible please, pass", "first one please, without me",
  "i prefer the morning, no thanks", "the later one please, impossible",
  "i can do friday morning", "not the morning, the morning please"]);
N("handoff", ["a real person please, pass", "operator please, no thanks",
  "i want to speak to someone, without me",
  "please get someone on the line, that will be the day",
  "alright please, impossible"], "leak");

/* ===== (2) CLEAR WIDENING -> commit, by frame class ===== */
const HEADS = ["sure", "okay", "ok", "alright", "all right", "sounds good",
  "perfect", "great", "lovely", "fine", "good", "wonderful", "excellent",
  "brilliant", "fantastic", "definitely", "certainly", "absolutely",
  "of course", "awesome", "superb"];
for (const h of HEADS) {
  S("confirmAM", [`${h}, please book it`, `${h} please book it`,
    `${h}, i can do thursday morning`]);
  S("confirmPM", [`${h}, please book it`, `${h}, i can do thursday afternoon`]);
  S("samconfirm", [`${h}, please cancel it`, `${h}, go ahead and cancel it`]);
  S("moveAM", [`${h}, please move it`]);
  S("movePM", [`${h}, please move it`]);
}
S("confirmAM", ["alright", "all right", "alright please", "all right thank you",
  "i can do thursday morning", "i can make thursday morning",
  "i can make it thursday morning", "thursday morning i can do",
  "ten thirty works", "ten thirty please", "thursday ten thirty please",
  "ten thirty on thursday please", "half past ten on thursday please",
  "thursday at ten thirty in the morning please", "that suits me",
  "that is fine with me", "fine by me", "see you thursday morning",
  "see you thursday at ten thirty", "add me for thursday morning please",
  "i would like thursday morning please", "i want thursday morning please",
  "can i have thursday morning please", "the thursday morning one please",
  "that one please", "the morning one please", "not friday, thursday",
  "thursday not friday", "actually thursday morning please",
  "sorry, thursday morning please", "i meant thursday morning",
  "make it thursday morning", "go with thursday morning please",
  "all confirmed thank you", "put thursday morning in the diary please",
  "i am free thursday morning, book it", "wonderful, thursday morning please",
  "book thursday at ten thirty", "book thursday at half past ten"]);
S("confirmPM", ["alright", "all right", "i can make thursday afternoon",
  "two please", "thursday two please", "see you thursday afternoon",
  "see you thursday at two", "i would like thursday afternoon please",
  "can i have thursday afternoon please", "the thursday afternoon one please",
  "i am free thursday afternoon, book it"]);
S("samconfirm", ["alright", "all right", "cancel eleven oclock friday",
  "yes, the friday one, cancel it", "friday, cancel it please",
  "yes, friday at eleven, cancel it", "not keep it, cancel it",
  "make it cancelled please", "confirmed, cancel friday",
  "take me out of friday please", "remove my friday appointment please",
  "delete my friday appointment please", "i cannot make friday, cancel it",
  "i wont be able to come friday, cancel it please",
  "cancel it please, i cannot attend"]);
S("moveAM", ["i can do thursday morning", "alright, please move it"]);
add("slot", ["as soon as possible please", "first one please",
  "i prefer the morning", "not the afternoon, the morning please",
  "i can do thursday morning", "ten thirty please"],
  "~morning|~sooner", "clear");
add("slot", ["the later one please", "i prefer the afternoon",
  "not the morning, the afternoon please", "two oclock please"],
  "~afternoon", "clear");
S("handoff", ["alright please", "all right please",
  "i want to speak to someone", "a real person please", "operator please",
  "receptionist please", "front desk please", "may i speak to someone please",
  "please get someone on the line", "i would like to talk to a person",
  "can i speak to someone please"]);
/* marker supersede still wins over a rejection prefix */
S("confirmAM", ["pass on this one, actually yes book it",
  "pass this time, actually yes book it"]);
S("neg", ["call me back today at three please", "today at three please",
  "tomorrow at ten please"]);

const byBeat = {};
for (const c of CASES) (byBeat[c[0]] ||= []).push(c);
const stats = { rejected: 0, leak: 0, clearTotal: 0, clearOk: 0, matcher: 0 };
async function runBeat(page, beat) {
  for (const [, spoken, want, cls] of byBeat[beat] || []) {
    const got = await page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
    stats.matcher++;
    const ok = want === null ? (got === null || got === "No, let's keep going") : want === "*" ? got !== null
      : want.split("|").some((w) => (got ?? "").toLowerCase().includes(w.slice(1)));
    if (!ok && want === null) {
      if (cls === "rejected") stats.rejected++;
      if (cls === "leak") stats.leak++;
    }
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
  await speak(page, "sure, please book it"); await page.waitForTimeout(400);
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
async function e2eMaya(phrase, shouldAdvance) {
  const f = await newPage(); await mayaTo(f.page, "Thursday morning works");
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
for (const p of ["yes, pass", "yes, thanks but no", "yes, without me",
    "yes but no", "yes, that will be the day", "yes, diary is full",
    "book thursday at ten", "yes book it, call me back about it"])
  await e2eMaya(p, false);
await e2eMaya("sure, please book it", true);
await e2eMaya("i can make thursday morning", true);
await e2eMaya("alright", true);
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
for (const p of ["yes, pass", "yes, thanks but no", "yes, that will be the day",
    "yes cancel it, call me back about it"])
  await e2eSam(p, false);
await e2eSam("sure, please cancel it", true);
await e2eSam("remove my friday appointment please", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, pass", "yes, that will be the day", "yes, no thanks"]) {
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
console.log(`\nDefault-clarify fix round 2 probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
