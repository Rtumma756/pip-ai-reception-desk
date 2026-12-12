// Phase 8 D-33 independent re-QA probe (own cases, unseen phrasings).
// Headless, stubbed SpeechRecognition — no mic claimed. No Vercel calls.
// Run: node scripts/verify-phase8-d33-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3134";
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

/* 1a party forms one step beyond */
const party = ["for the family", "for me plus one", "for a couple", "for the whole family",
  "for me plus two", "for my partner and me", "for the kids", "for my mum and dad",
  "for us three", "for me and the baby", "for two adults", "for a pair of us",
  "for myself and my brother", "for the pair of us", "plus my husband", "and bring my wife"];
for (const t of party) {
  N("confirmAM", [`book it ${t}`]); N("confirmPM", [`book it ${t}`]); N("moveAM", [`move it ${t}`]);
}
N("slot", ["thursday morning for the family", "thursday afternoon for me plus one", "wednesday morning for a couple"]);
N("samconfirm", ["cancel it for the family", "cancel it for me plus one"]);
N("neg", ["today at three for the family", "tomorrow at ten for a couple"]);
N("handoff", ["get someone for the family", "get someone for me plus one"], "leak");

/* 1b service nouns outside lexicon */
const services = ["for a flu shot", "for stitches", "for a scan", "for an mri",
  "for a dressing change", "for a prescription refill", "for a covid booster",
  "for travel vaccines", "for a smear test", "for a diabetes review",
  "for an inhaler review", "for my stitches out", "for a wart removal",
  "for ear syringing", "for a hearing aid fitting", "for a blood pressure check",
  "for a booster jab", "for a tetanus shot"];
for (const t of services) { N("confirmAM", [`book it ${t}`]); N("moveAM", [`move it ${t}`]); }
N("confirmPM", services.slice(0, 8).map((t) => `book it ${t}`));
N("samconfirm", ["cancel the friday vaccination", "cancel the friday flu shot",
  "cancel my friday scan", "cancel the friday dressing change", "cancel it for a flu shot"]);
N("slot", ["thursday morning for a flu shot", "thursday afternoon for stitches", "wednesday morning for a scan"]);
N("neg", ["today at three for a flu shot"]);
N("handoff", ["get someone for a flu shot"], "leak");

/* 1c week-offset variants */
const weekOff = ["the thursday after", "in two weeks", "thursday fortnight",
  "two weeks thursday", "the week after", "a fortnight thursday",
  "next month thursday", "thursday in two weeks", "in a fortnight",
  "two thursdays from now", "the thursday after next", "in three weeks",
  "thursday next month", "a month thursday"];
for (const t of weekOff) { N("confirmAM", [`book it ${t}`]); N("confirmPM", [`book it ${t}`]); }
N("moveAM", weekOff.slice(0, 8).map((t) => `move it ${t}`));
N("slot", ["thursday morning in two weeks", "next month thursday morning", "thursday afternoon the week after"]);
N("samconfirm", ["cancel it in two weeks", "cancel it next month"]);
N("neg", ["call me in two weeks", "today at three in two weeks"]);

/* 1d date forms: mismatched clarify, matching commit */
const badDates = ["december eighteenth", "on friday the eighteenth", "thursday the eighteenth",
  "wednesday the seventeenth", "on the twentieth", "december twenty first",
  "on friday the eleventh", "thursday the tenth", "on the 21st", "dec 18"];
for (const t of badDates) { N("confirmAM", [`book it ${t}`]); N("confirmPM", [`book it ${t}`]); }
N("moveAM", badDates.slice(0, 6).map((t) => `move it ${t}`));
N("samconfirm", ["cancel it december eighteenth", "cancel it on friday the eighteenth",
  "cancel it on the seventeenth", "cancel it thursday the seventeenth"]);
N("neg", ["call me december eighteenth", "call me on the seventeenth"]);
S("confirmAM", ["book it december seventeenth", "book it thursday the seventeenth",
  "book it on thursday december seventeenth", "book it dec 17", "book it on the 17th of december"]);
S("confirmPM", ["book it december seventeenth afternoon", "book it thursday the seventeenth in the afternoon"]);
S("moveAM", ["move it december seventeenth", "move it thursday the seventeenth"]);
S("samconfirm", ["cancel it on friday the eleventh", "cancel it december eleventh",
  "cancel my friday december eleventh appointment"]);
S("slot", ["wednesday december sixteenth", "thursday december seventeenth morning"]);
add("slot", ["thursday december seventeenth afternoon"], "~afternoon", "clear");

/* 1e clock notations: mismatched clarify, matching commit */
const badClocks = ["at quarter to eleven", "at five past ten", "at ten forty five",
  "at twenty to eleven", "at 1045", "at 10:45", "at ten to eleven",
  "at quarter past ten", "at eleven o clock", "at nine thirty",
  "at 9:15", "at twenty five to eleven", "at ten oh five", "at 10.45"];
for (const t of badClocks) N("confirmAM", [`book it ${t}`]);
N("moveAM", badClocks.slice(0, 8).map((t) => `move it ${t}`));
N("confirmPM", ["book it at quarter to eleven", "book it at 1030", "book it at ten thirty",
  "book it at half past two", "book it at 2:30", "book it at quarter past two", "book it at 1430"]);
N("samconfirm", ["cancel it at quarter to eleven", "cancel it at 1030", "cancel it at 11:30",
  "cancel friday at ten thirty", "cancel it at half past eleven"]);
N("neg", ["today at quarter past three", "today at 15:30", "tomorrow at 1030",
  "today at twenty to four", "tomorrow at quarter to ten"]);
S("confirmAM", ["book it at 1030", "book it at 10:30", "book it at 10.30",
  "book it at ten thirty in the morning", "book it thursday 1030"]);
S("confirmPM", ["book it at 1400", "book it at fourteen hundred", "book it at 2pm",
  "book it at two pm", "book it at 2:00", "book it thursday at 1400"]);
S("moveAM", ["move it at 1030", "move it to thursday 10:30"]);
S("movePM", ["move it at 1400", "move it thursday at two pm"]);
S("samconfirm", ["cancel it at 1100", "cancel friday at 11am", "cancel it friday 11:00",
  "cancel it at eleven in the morning"]);
S("neg", ["today at 1500", "today at 3pm", "today at fifteen hundred",
  "tomorrow at 1000", "tomorrow at 10am"]);
add("slot", ["thursday at 1030"], "~morning", "clear");
add("slot", ["thursday at 1400"], "~afternoon", "clear");
add("slot", ["wednesday at 0915"], "~wednesday", "clear");

/* 2 willingness heads variants: wrong action/value clarify, bare/right commit */
for (const [b, s] of [
  ["confirmAM", "we are in to cancel it"], ["confirmAM", "count us in to move it"],
  ["confirmAM", "lock me in to cancel it"], ["confirmAM", "sign us up to cancel it"],
  ["confirmAM", "put us down to move it"], ["confirmAM", "count me in for friday"],
  ["confirmAM", "lock me in for thursday afternoon"], ["confirmAM", "sign me up for friday"],
  ["confirmAM", "we are down to cancel it"], ["confirmAM", "count us in for friday morning"],
  ["confirmPM", "we are in to cancel it"], ["confirmPM", "lock me in for thursday morning"],
  ["confirmPM", "count us in to move it"],
  ["samconfirm", "lock me in to book it"], ["samconfirm", "count us in to move it"],
  ["samconfirm", "we are in to keep it"], ["samconfirm", "sign us up to book it"],
  ["samconfirm", "lock me in for friday"],
  ["moveAM", "count us in to cancel it"], ["moveAM", "lock me in to book it"],
  ["moveAM", "we are in to cancel it"], ["movePM", "sign us up to cancel it"],
  ["movePM", "count us in to book it"],
]) N(b, [s]);
S("confirmAM", ["we are in", "count us in", "lock me in", "sign us up",
  "we are in to book it", "count us in to book it", "lock me in for thursday morning"]);
S("confirmPM", ["we are in", "lock me in for thursday afternoon", "count us in to book it"]);
S("samconfirm", ["we are in", "count us in", "lock me in", "count us in to cancel it",
  "lock me in to cancel it"]);
S("moveAM", ["we are in", "count us in to move it", "lock me in to move it"]);
S("movePM", ["count us in", "lock me in for thursday afternoon"]);

/* 3 withdrawal variants at all beats */
const withdraw = ["skip this round", "pass on this one", "give it a bye",
  "sit this one out", "take a rain check", "bow out this time",
  "count me out", "leave this one", "miss this round",
  "give this round a miss", "pass for now", "sit it out",
  "skip a turn", "pass on it this time"];
for (const f of withdraw) {
  N("confirmAM", [`yes book it, ${f}`, f]);
  N("confirmPM", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveAM", [`yes move it, ${f}`]);
  N("movePM", [`yes move it, ${f}`]);
  N("neg", [`today at three, ${f}`]);
  N("slot", [`thursday morning, ${f}`]);
  N("handoff", [`get someone, ${f}`], "leak");
}
S("confirmAM", ["skip this round, actually yes book it", "pass on this one, actually yes book it",
  "sit this one out, actually yes book it"]);

/* 4 preference finals variants at every beat */
const prefBad = ["friday all day", "friday if i had my way", "my heart says friday",
  "friday would be my choice", "if it were up to me friday", "my vote is friday",
  "friday gets my vote", "leaning friday", "i lean toward friday",
  "friday is my leaning", "friday hands down", "friday is where my heart is",
  "monday all day", "my heart says monday", "monday gets my vote"];
for (const f of prefBad) {
  N("confirmAM", [`yes book it, ${f}`]);
  N("confirmPM", [`yes book it, ${f}`]);
  N("samconfirm", [`yes cancel it, ${f}`]);
  N("moveAM", [`yes move it, ${f}`]);
  N("neg", [`today at three, ${f}`, f]);
  N("slot", [`thursday morning, ${f}`]);
  N("handoff", [`get someone, ${f}`], "leak");
}
S("confirmAM", ["my heart says thursday morning", "thursday morning gets my vote",
  "thursday morning hands down", "if it were up to me thursday morning"]);
S("confirmPM", ["my heart says thursday afternoon", "thursday afternoon gets my vote"]);
add("slot", ["my heart says thursday afternoon"], "~afternoon", "clear");
add("neg", ["my heart says tomorrow morning"], "~10:00", "clear");

/* 5 deference variants at all beats */
const defer = ["as you see fit", "in your hands", "surprise me", "same drill",
  "dealers choice", "your shout", "up to you entirely",
  "whatever works for you", "i trust your judgement", "leave it with you",
  "you decide for me", "any old time", "whenever suits the clinic",
  "i will leave it to you", "fit me in wherever"];
for (const f of defer) {
  N("confirmAM", [`yes book it, ${f}`, f], "leak");
  N("confirmPM", [`yes book it, ${f}`], "leak");
  N("samconfirm", [`yes cancel it, ${f}`], "leak");
  N("moveAM", [`yes move it, ${f}`], "leak");
  N("neg", [`today at three, ${f}`], "leak");
  N("slot", [`thursday morning, ${f}`], "leak");
  N("handoff", [`get someone, ${f}`], "leak");
}
S("confirmAM", ["as you see fit, actually yes book it", "in your hands, actually yes book it"]);

/* 6 fresh clear battery + hedged rotations */
S("confirmAM", ["yes book it please and thank you", "yes book it, see you thursday",
  "book it friday, sorry thursday morning", "book it thursday afternoon, no wait thursday morning",
  "thursday morning is perfect book it", "go on then book it thursday morning"]);
S("samconfirm", ["cancel it, actually yes cancel it", "yes cancel friday please",
  "go on then cancel it"]);
S("moveAM", ["move it friday, sorry thursday morning", "yes move it thursday morning please"]);
add("slot", ["not thursday morning, thursday afternoon"], "~afternoon", "clear");
add("slot", ["thursday afternoon not morning"], "~afternoon", "clear");
add("neg", ["not today, tomorrow morning"], "~10:00", "clear");
S("handoff", ["a person please", "someone human please", "put me through to a person"]);
for (const f of ["book it unless my shift changes", "my sister reckons book it",
  "book it fingers crossed", "book it if my boss agrees", "probably thursday morning book it"])
  N("confirmAM", [f]);
N("samconfirm", ["cancel it unless my shift changes", "my sister reckons cancel it"]);
N("handoff", ["probably a person", "a person maybe"], "leak");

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
for (const p of ["book it for the family", "book it for a flu shot", "book it the thursday after",
    "book it at quarter to eleven", "book it december eighteenth", "we are in to cancel it",
    "yes book it, skip this round", "yes book it, my heart says friday",
    "yes book it, as you see fit", "book it for me plus one", "book it in two weeks",
    "yes book it, pass on this one", "yes book it, in your hands"])
  await e2eMaya("Thursday morning works", p, false);
await e2eMaya("Thursday morning works", "book it at 1030", true);
await e2eMaya("Thursday morning works", "book it december seventeenth", true);
await e2eMaya("Thursday afternoon", "book it at 1030", false);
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
for (const p of ["lock me in to book it", "cancel the friday vaccination",
    "yes cancel it, pass on this one", "yes cancel it, friday all day",
    "yes cancel it, in your hands", "yes cancel it, sit this one out"])
  await e2eSam(p, false);
await e2eSam("cancel it friday at 1100", true);
await e2eSam("yes please cancel it", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, skip this round", "yes, as you see fit", "yes, pass on this one",
    "yes, in your hands", "yes, sit this one out", "yes, same drill"]) {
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
console.log(`\nD-33 independent probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
