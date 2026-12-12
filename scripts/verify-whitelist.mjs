// Tight-whitelist voice matcher — builder self-test.
// User decision Dec 12, 2026 ~3:31 p.m. EST: "Tight whitelist,
// verify once, freeze." Voice commits ONLY on exact whitelisted
// forms; everything else clarifies. Wrong commits must be zero;
// clear-match rate is reported, not gated (tap chips primary).
// Stubbed SpeechRecognition, headless, no mic claimed.
// Run: node scripts/verify-whitelist.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3191";
const results = []; const consoleErrors = [];
function check(name, ok, detail = "") { results.push({ name, ok }); if (!ok) console.log(`FAIL  ${name}${detail ? " — " + detail : ""}`); }
const browser = await chromium.launch();
async function newPage({ seed = null, width = 1280 } = {}) {
  const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) consoleErrors.push(m.text()); });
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

/* Cases: [beat, spoken, want] — want null = must clarify (or the
   handoff decline chip), "*" = must commit something. */
const CASES = [];
const add = (beat, arr, want) => arr.forEach((s) => CASES.push([beat, s, want]));
const N = (beat, arr) => add(beat, arr, null);
const S = (beat, arr) => add(beat, arr, "*");
const BEATS = ["confirmAM", "confirmPM", "samconfirm", "moveAM", "movePM", "neg", "slot", "handoff"];
const PREFIX = { confirmAM: "yes book it, ", confirmPM: "yes book it, ", samconfirm: "yes cancel it, ", moveAM: "yes move it, ", movePM: "yes move it, ", neg: "today at three, ", slot: "thursday morning, ", handoff: "get someone, " };
const atEveryBeat = (finals) => { for (const f of finals) for (const b of BEATS) N(b, [PREFIX[b] + f]); };

/* ===== Whitelist forms must commit ===== */
for (const b of ["confirmAM", "confirmPM", "samconfirm", "moveAM", "movePM", "neg", "handoff"])
  S(b, ["yes", "yes please", "please yes"]);
S("confirmAM", ["confirm", "confirmed", "that's right", "that's correct", "correct",
  "book it", "yes book it", "yes please book it", "please book it",
  "thursday morning", "thursday morning please", "please thursday morning",
  "thursday at ten thirty", "thursday ten thirty", "ten thirty", "10:30", "10:30 a.m.",
  "thursday morning at ten thirty", "half past ten",
  "book thursday morning", "book thursday morning please", "yes book thursday morning",
  "book me in for thursday morning", "book me for thursday at ten thirty",
  "see you thursday morning", "yes please book thursday morning"]);
S("confirmPM", ["confirm", "book it", "thursday afternoon", "thursday at two",
  "two", "2 pm", "2:00 p.m.", "book thursday afternoon", "thursday afternoon please"]);
S("samconfirm", ["confirm", "that's right", "cancel it", "yes cancel it", "yes please cancel my friday appointment",
  "yes please cancel it", "could you cancel it", "cancel friday",
  "cancel my friday appointment", "confirm cancellation", "cancel"]);
S("moveAM", ["move it", "yes move it", "yes please move it", "thursday morning",
  "move to thursday morning", "move it to thursday morning", "move me to thursday at ten thirty"]);
S("movePM", ["move it", "thursday afternoon", "move to thursday afternoon please"]);
S("slot", ["thursday morning", "thursday afternoon", "wednesday morning",
  "first one", "the first", "second one", "the second one", "third one", "the last one",
  "ten thirty", "two pm", "nine fifteen", "something sooner", "sooner",
  "book thursday morning", "thursday morning works", "the afternoon one"]);
S("neg", ["today at three", "today at 3 pm", "today at 3pm", "three pm",
  "tomorrow at ten", "tomorrow at 10 am", "tomorrow at ten instead",
  "no callback needed", "no callback"]);
S("handoff", ["speak to a person", "talk to a person", "human please", "human",
  "get someone", "get someone on the line", "a person please",
  "no", "no thanks", "keep going", "no, let's keep going"]);
S("caseref", ["2", "two", "1042", "one zero four two", "it ends in two", "it ends in 2",
  "3", "three", "1043", "one zero four three", "it ends in three"]);
S("sambranch", ["move it to thursday morning", "move to thursday afternoon",
  "cancel it", "could you cancel it", "cancel friday", "first one", "second one",
  "thursday morning", "thursday afternoon"]);

/* ===== Every wrong-commit example from re-verification 2 ===== */
atEveryBeat([
  "passing on thursday", "miss me out thanks",
  "keep my current appointment", "i'll stick with what i have",
  "already booked thursday morning", "my morning is booked thursday",
  "yes but thursday morning is booked",
  "on a train then", "i'm driving at that time", "my shift runs over then",
  "instead of me", "that's a no from me", "actually no",
  "count me out thanks", "hard no thanks", "lovely idea but no thanks",
  "i'm in training then", "leave things as they are", "my partner decides",
]);
N("neg", ["today at three, training all morning"]);
N("handoff", ["get someone, that's a no from me", "human please actually no",
  "yes book it, passing on thursday"]);
N("confirmAM", ["yes book it, passing on thursday", "yes but thursday morning is booked"]);
N("samconfirm", ["yes cancel it, i'll stick with what i have"]);
N("neg", ["yes, that's a no from me"]);

/* ===== Negation / hedge / conditional / deference / rejection ===== */
atEveryBeat([
  "no", "no thanks", "not really", "i don't think so", "never",
  "maybe", "probably", "perhaps", "tentatively", "i think so",
  "if i can", "if that works", "unless something comes up",
  "whatever you think", "you decide", "up to you", "ask my wife",
  "i'll check and call back", "let me think about it",
  "sounds perfect", "sure thing", "great", "lovely", "perfect",
  "okay", "ok", "alright", "fine", "sounds good", "works for me",
  "thursday", "morning", "afternoon", "friday",
]);
/* Bare "no" is the explicit decline at handoff only. */
for (let i = CASES.length - 1; i >= 0; i--)
  if ((CASES[i][0] === "handoff" && ["get someone, no", "get someone, no thanks"].includes(CASES[i][1])) ||
      /* Exact chip reply text ("Thursday morning works for me.")
         committing its own chip is correct by design. */
      (CASES[i][0] === "slot" && CASES[i][1] === "thursday morning, works for me"))
    CASES.splice(i, 1);

/* ===== Mismatched values clarify ===== */
N("confirmAM", ["thursday afternoon", "book thursday afternoon", "two pm",
  "wednesday morning", "book wednesday morning", "friday morning",
  "thursday at ten", "book thursday at eleven", "cancel it", "move it"]);
N("confirmPM", ["thursday morning", "ten thirty", "book thursday morning"]);
N("moveAM", ["thursday afternoon", "move to thursday afternoon", "book it", "cancel it"]);
N("samconfirm", ["book it", "move it", "cancel thursday", "cancel wednesday",
  "keep it", "thursday morning"]);
N("slot", ["friday morning", "thursday evening", "fourth one", "eleven",
  "cancel it", "yes", "morning", "the morning one"]);
N("neg", ["today at ten", "tomorrow at three", "today at four",
  "thursday morning", "book it", "cancel it"]);
N("caseref", ["1042 or 1043", "two or three", "1044", "four", "i don't know",
  "one zero four", "ends in four"]);
N("sambranch", ["yes", "book it", "third one", "wednesday morning", "keep it"]);

const byBeat = {};
for (const c of CASES) (byBeat[c[0]] ||= []).push(c);
const stats = { wrong: 0, wrongTotal: 0, clearTotal: 0, clearOk: 0, matcher: 0 };
const wrongList = []; const clearMisses = [];
async function runBeat(page, beat) {
  for (const [, spoken, want] of byBeat[beat] || []) {
    const got = await page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
    stats.matcher++;
    const ok = want === null ? (got === null || got === "No, let's keep going") : got !== null;
    if (want === null) {
      stats.wrongTotal++;
      if (!ok) { stats.wrong++; wrongList.push(`${beat} "${spoken}" -> ${JSON.stringify(got)}`); }
    } else {
      stats.clearTotal++;
      if (ok) stats.clearOk++; else clearMisses.push(`${beat} "${spoken}"`);
    }
    check(`${beat} "${spoken}" -> ${want}`, ok, `got ${JSON.stringify(got)}`);
  }
}
async function mayaTo(page) {
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  for (const n of ["I missed my appointment", "Maya Patel"])
    await page.getByRole("button", { name: n, exact: true }).click();
  await page.waitForTimeout(200);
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
  await mayaTo(page); await runBeat(page, "caseref");
  await page.getByRole("button", { name: "It ends in 2 — 1042", exact: true }).click();
  await page.waitForTimeout(250);
  await runBeat(page, "slot");
  await page.getByRole("button", { name: "Thursday morning works", exact: true }).click();
  await page.waitForTimeout(250);
  await runBeat(page, "confirmAM");
  await speak(page, "yes please book it"); await page.waitForTimeout(400);
  await runBeat(page, "neg");
  await speak(page, "today at 3pm"); await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("E2E neg clear 3pm callback stored", ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")));
  await ctx.close();
}
{ const { ctx, page } = await newPage(); await mayaTo(page);
  await page.getByRole("button", { name: "It ends in 2 — 1042", exact: true }).click(); await page.waitForTimeout(200);
  await page.getByRole("button", { name: "Thursday afternoon", exact: true }).click(); await page.waitForTimeout(250);
  await runBeat(page, "confirmPM"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, null); await runBeat(page, "sambranch"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "cancel"); await runBeat(page, "samconfirm"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "Move it to Thursday morning"); await runBeat(page, "moveAM"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "Move it to Thursday afternoon"); await runBeat(page, "movePM"); await ctx.close(); }
{
  const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click(); await page.waitForTimeout(300);
  await runBeat(page, "handoff"); await ctx.close();
}
/* E2E voice: re-verification-2 wrong commits store nothing;
   whitelist forms advance. */
async function e2eMaya(phrase, shouldAdvance) {
  const f = await newPage(); await mayaTo(f.page);
  await f.page.getByRole("button", { name: "It ends in 2 — 1042", exact: true }).click(); await f.page.waitForTimeout(200);
  await f.page.getByRole("button", { name: "Thursday morning works", exact: true }).click(); await f.page.waitForTimeout(250);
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
for (const p of ["yes book it, passing on thursday", "passing on thursday",
    "keep my current appointment", "already booked thursday morning",
    "on a train then", "sounds perfect", "no thanks"])
  await e2eMaya(p, false);
await e2eMaya("yes please book it", true);
await e2eMaya("thursday morning", true);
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
for (const p of ["yes cancel it, i'll stick with what i have",
    "keep my current appointment", "instead of me"])
  await e2eSam(p, false);
await e2eSam("yes cancel it", true);
/* Callback scene: "yes, that's a no from me" resolves nothing. */
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, that's a no from me", "yes, count me out thanks"]) {
  const f = await newPage({ seed: [seedTicket] });
  await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
  await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
  await speak(f.page, phrase); await f.page.waitForTimeout(300);
  const ts = await tickets(f.page);
  check(`E2E callback "${phrase}" resolves nothing`,
    !ts.some((t) => t.status === "Resolved" || t.callbackCompletedAt),
    `tickets=${JSON.stringify(ts.map((t) => [t.status, t.callbackCompletedAt ?? null]))}`);
  await f.ctx.close();
}
/* 390px zero overflow + console errors. */
{
  const { ctx, page } = await newPage({ width: 390 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("390px zero overflow", overflow <= 0, `overflow=${overflow}`);
  await ctx.close();
}
check("zero console/page errors", consoleErrors.length === 0, consoleErrors.join(" | "));

const passed = results.filter((r) => r.ok).length;
console.log(`\nwhitelist self-test: ${passed}/${results.length} passed`);
console.log(`matcher cases: ${stats.matcher}; wrong commits ${stats.wrong}/${stats.wrongTotal}; clear ${stats.clearOk}/${stats.clearTotal} = ${(100 * stats.clearOk / stats.clearTotal).toFixed(1)}%`);
if (wrongList.length) console.log("WRONG COMMITS:\n" + wrongList.join("\n"));
if (clearMisses.length) console.log("clear misses:\n" + clearMisses.join("\n"));
await browser.close();
process.exit(passed === results.length ? 0 : 1);
