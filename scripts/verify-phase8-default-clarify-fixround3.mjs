// Builder probe for the default-clarify fix round 3
// (re-verification Dec 12, 2026 NO-SHIP: 100 wrong commits
// pass/but-no/unavailable/no-go/keep variants + fresh
// clear 240/351). Family generalisation, not enumerated
// strings: pass morphology, any-head but-no, place/
// activity-then conflict finals (reason-to-cancel at
// cancel-confirm), no-go/no-good, keep/dont-change;
// clear availability/take/give-me/reserve-verb, move-verb
// class, cancel-verb class + modal + confirming
// cancellation, handoff person synonyms, done-deal heads,
// slot give-me/later, negotiation clock-in-part. Own
// rotations, not QA strings. E2E stubbed
// SpeechRecognition (Maya/Sam/callback), 390px.
// Run: node scripts/verify-phase8-default-clarify-fixround3.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3173";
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
/* ===== (1) WRONG COMMITS -> clarify, by FAMILY =====
   Fresh rotations of the re-verification families
   (pass morphology, but-no, place/activity-then,
   no-go/no-good, keep) — variants, not QA strings. */
const FINALS = ["passing on this", "giving that a miss", "ill pass thanks",
  "we are passing thanks", "take a pass", "count us out", "sitting this out",
  "declining that", "pass on it thanks", "pass please", "passing thanks",
  "give this one a miss", "thanks ill pass", "great but no",
  "lovely idea but no thanks", "sounds good but nope",
  "appreciate that but nope", "kind offer but no", "no good thursday",
  "thursday no good", "dont move my appointment", "no changes thanks",
  "leave it be", "do not change it", "never move it", "keep it as is",
  "leave it alone", "no change please", "dont touch it",
  "morning is a no go", "no go for me", "that is no good for me"];
const CONFLICT = ["at the office then", "in surgery then", "on call then",
  "school then", "im in a meeting then", "ill be in hospital",
  "working the night shift", "no cover then", "in meetings all day",
  "on holiday then", "im on holiday thursday", "im at the dentist then",
  "dentist appointment then", "work commitments then",
  "family commitments then", "im double booked thursday",
  "thursday clashes with work", "shift work then", "meeting then",
  "on shift then", "hospital then", "im at work then", "ill be at work"];
for (const f of FINALS) for (const b of BEATS)
  N(b, [PREFIX[b] + f], b === "handoff" ? "leak" : "rejected");
for (const f of CONFLICT) for (const b of BEATS.filter((x) => x !== "samconfirm"))
  N(b, [PREFIX[b] + f], b === "handoff" ? "leak" : "rejected");
/* adjudicated conflict finals at cancel-confirm are the
   reason to cancel; other conflict finals clarify there
   too (safe direction, both independent probes) */
S("samconfirm", ["im at work then", "ill be at work", "meeting then",
  "on shift then", "working a shift then", "hospital then"]
  .map((f) => `yes cancel it, ${f}`));
/* other conflict finals at cancel-confirm: clarify or
   reason-to-cancel commit are both safe-direction; the
   independent probes pin their own lists */
N("confirmAM", ["perfect but not thursday", "yes book it but i cant",
  "done deal, but i pass", "im free then but no",
  "im available friday morning, book it", "give me friday morning please"]);
N("moveAM", ["switch it to thursday afternoon please",
  "shift it to friday morning please"]);
N("samconfirm", ["cancel monday eleven please",
  "delete my thursday appointment please",
  "yes cancel it, leave friday alone", "yes cancel it, keep friday as it is"]);
N("handoff", ["agent please but no", "advisor please tomorrow"], "leak");
N("slot", ["thursday morning, thursday thursday thursday"]);

/* ===== (2) CLEAR WIDENING -> commit, by FAMILY ===== */
S("confirmAM", ["we are available thursday morning, book it",
  "all good then, book it", "ill take thursday morning please",
  "give us the ten thirty please", "reserve thursday morning for me please",
  "secure me thursday morning please", "hold the ten thirty for me please",
  "youve got it, book it please", "book me in thursday morning please",
  "pencil me in for thursday morning please",
  "sign me up for thursday morning please",
  "count me in for thursday morning please",
  "thursday morning for me please", "ten thirty for me please",
  "morning for me please", "thursday morning is good for me, book it",
  "im available thursday morning, please book it", "im free then, book it",
  "that slot is perfect for me, book it", "ill take the ten thirty please",
  "give me ten thirty thursday please", "done deal, book it please",
  "consider it done, book it please"]);
S("confirmPM", ["done deal, thursday afternoon please",
  "im free thursday afternoon, book it", "give me thursday afternoon please",
  "im available thursday afternoon, please book it",
  "ill take the two oclock please", "give me two thursday please"]);
S("moveAM", ["switch it to thursday morning please",
  "reschedule my appointment to thursday morning please",
  "consider it done, move it to thursday morning please",
  "move me to thursday morning please",
  "shift it to thursday morning please",
  "change it to thursday morning please",
  "reschedule it to thursday morning please"]);
S("movePM", ["transfer my appointment to thursday afternoon please",
  "change it to two oclock thursday please",
  "shift me to thursday afternoon please",
  "shift it to thursday afternoon please",
  "reschedule it to thursday afternoon please"]);
S("samconfirm", ["i must cancel the friday appointment please",
  "please delete friday eleven",
  "confirming the cancellation for friday please",
  "yes, cancel friday eleven oclock please",
  "youve got it, cancel it please",
  "i have to cancel friday, sorry",
  "please cancel the eleven oclock on friday",
  "yes, cancel friday at eleven oclock",
  "confirming cancellation of friday please",
  "cancel my friday eleven appointment please"]);
S("handoff", ["advisor please", "team member please",
  "connect me to customer service please", "transfer me to an agent please",
  "speak with a representative please", "get me a person please",
  "i need a real person please", "human please", "live person please",
  "agent please", "representative please", "customer service please",
  "staff member please", "human being please"]);
add("slot", ["give me the morning please", "ill take the morning please",
  "give me the earlier slot please", "morning please",
  "the morning slot please"], "~morning|~sooner|~earliest|~first|~possible|~ten", "clear");
add("slot", ["give me the later slot please", "ill take the afternoon please",
  "afternoon please", "later slot please"], "~afternoon|~later|~two", "clear");
add("neg", ["today at three in the afternoon please",
  "today at three in the afternoon works for me",
  "three in the afternoon today please"], "~3:00", "clear");
add("neg", ["tomorrow at ten in the morning please",
  "ten in the morning tomorrow please",
  "ring me back tomorrow at ten in the morning please",
  "phone me tomorrow morning at ten please",
  "ten tomorrow morning please"], "~10:00", "clear");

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
for (const p of ["yes book it, giving it a miss",
    "yes book it, sounds lovely but no", "yes book it, on shift then",
    "yes book it, dont change it", "yes book it, passing on that",
    "yes book it, meeting then"])
  await e2eMaya(p, false);
await e2eMaya("im available thursday morning, please book it", true);
await e2eMaya("done deal, book it please", true);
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
for (const p of ["yes cancel it, pass thanks", "yes cancel it, but no",
    "yes cancel it, dont change it"])
  await e2eSam(p, false);
await e2eSam("i have to cancel friday, sorry", true);
await e2eSam("yes cancel it, on shift then", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, pass thanks", "yes, giving it a miss", "yes, but no"]) {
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
console.log(`\nDefault-clarify fix round 3 probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
