// Phase 8 D-36 INDEPENDENT re-QA probe (own cases, unseen phrasings).
// Fresh preference/deference frames at slot/neg/cancel + all beats,
// hour-only part-of-day clocks, approximators, wrong-action finals,
// fresh clear battery, E2E stubbed SpeechRecognition (headless, no
// mic claimed), 390px, zero console errors. No Vercel calls.
// Run: node scripts/verify-phase8-d36-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3157";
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
const BEATS = ["confirmAM", "confirmPM", "samconfirm", "moveAM", "movePM", "neg", "slot", "handoff"];
const wrap = (beat, f) => beat === "confirmAM" || beat === "confirmPM" ? `yes book it, ${f}`
  : beat === "samconfirm" ? `yes cancel it, ${f}`
  : beat === "moveAM" || beat === "movePM" ? `yes move it, ${f}`
  : beat === "neg" ? `today at three, ${f}`
  : beat === "slot" ? `thursday morning, ${f}`
  : `get someone, ${f}`;

/* 1 fresh preference finals, non-offered value, EVERY beat (slot/neg/Sam focus) */
const prefFresh = ["friday is my jam", "friday all the way baby", "team friday",
  "friday forever", "friday is king", "long live friday", "friday or bust"];
for (const f of prefFresh)
  for (const b of BEATS) N(b, [wrap(b, f)], b === "handoff" ? "leak" : "rejected");
/* rotations: monday value, bare (no affirmed prefix) at asymmetry beats */
for (const f of ["monday is my jam", "team monday", "monday is king", "long live monday", "monday or bust"])
  for (const b of ["slot", "neg", "samconfirm", "confirmAM"]) N(b, [wrap(b, f)]);
for (const f of prefFresh)
  for (const b of ["slot", "neg", "samconfirm"]) N(b, [f]);
/* matching-value preference forms affirm/resolve (clear) */
for (const f of ["thursday morning is my jam", "thursday morning all the way baby",
    "team thursday morning", "thursday morning forever", "thursday morning is king",
    "long live thursday morning", "thursday morning or bust"]) {
  S("confirmAM", [f]); S("moveAM", [f]);
  add("slot", [f], "~morning", "clear");
}
for (const f of ["thursday afternoon is my jam", "team thursday afternoon",
    "thursday afternoon forever", "thursday afternoon is king", "long live thursday afternoon"]) {
  S("confirmPM", [f]); S("movePM", [f]);
}
add("slot", ["thursday afternoon is my jam", "team thursday afternoon"], "~afternoon", "clear");
add("neg", ["today is my jam", "team today", "today forever", "today is king",
  "long live today", "today or bust"], "~3:00", "clear");
add("neg", ["tomorrow is my jam", "team tomorrow", "tomorrow is king"], "~10:00", "clear");
/* cancel-confirm never affirms on a preference final, even matching day */
for (const f of ["friday morning is my jam", "friday morning is king"])
  N("samconfirm", [`yes cancel it, ${f}`]);
/* preference supersede: marker + clear final wins; wrong-action final clarifies */
S("confirmAM", ["friday is my jam, actually yes book it", "team friday, actually thursday morning book it",
  "long live friday, actually yes book it"]);
N("confirmAM", ["friday is my jam, actually cancel it", "team friday, actually move it"]);
S("samconfirm", ["friday is my jam, actually yes cancel it"]);
N("samconfirm", ["team friday, actually book it", "friday or bust, actually move it"]);
add("neg", ["friday is king, actually today at three"], "~3:00", "clear");
add("slot", ["team friday, actually thursday morning"], "~morning", "clear");

/* 2 fresh deference frames, EVERY beat */
const defFresh = ["the ball is yours", "you drive", "take the wheel",
  "captain's call", "dealer decides", "you be the judge"];
for (const f of defFresh)
  for (const b of BEATS) N(b, [wrap(b, f)], b === "handoff" ? "leak" : "rejected");
for (const f of ["the ball is yours entirely", "you drive then", "take the wheel now",
    "captains call", "the dealer decides", "you be the judge entirely", "you take the wheel",
    "ball is yours", "you are driving", "over to the captain"])
  for (const b of ["confirmAM", "samconfirm", "neg", "slot"]) N(b, [wrap(b, f)]);
/* deference supersede: marker + clear wins; wrong action clarifies */
S("confirmAM", ["the ball is yours, actually yes book it", "you drive, actually yes book it",
  "take the wheel, actually thursday morning book it", "you be the judge, actually yes book it"]);
N("confirmAM", ["the ball is yours, actually cancel it", "you drive, actually move it",
  "dealer decides, actually cancel it"]);
S("samconfirm", ["take the wheel, actually yes cancel it", "captain's call, actually yes cancel it"]);
N("samconfirm", ["you drive, actually book it", "you be the judge, actually move it"]);
add("neg", ["the ball is yours, actually today at three"], "~3:00", "clear");
add("slot", ["you drive, actually thursday morning"], "~morning", "clear");
N("handoff", ["the ball is yours, actually book it"], "leak");

/* 3 hour-only part-of-day clocks: exact hour */
N("confirmAM", ["book it at eleven o'clock", "book it at 2pm", "book it at ten o'clock in the morning",
  "book it at ten am", "book it at 10am", "book it at eleven am", "book it at two o'clock",
  "book it at ten o clock", "book it at 11 o'clock", "book it at three pm"]);
N("confirmPM", ["book it at eleven o'clock", "book it at 10am", "book it at one o'clock in the afternoon",
  "book it at three pm", "book it at 3pm", "book it at two am"]);
S("confirmPM", ["book it at two o'clock", "book it at 2pm", "book it at two o'clock in the afternoon",
  "book it at 14 hundred", "book it at two pm sharp"]);
S("samconfirm", ["cancel it at eleven am", "cancel it at eleven o'clock", "cancel it at 11am",
  "cancel it at eleven o'clock in the morning", "cancel it at 11 hundred"]);
N("samconfirm", ["cancel it at ten am", "cancel it at 2pm", "cancel it at twelve o'clock",
  "cancel it at eleven pm", "cancel it at ten o'clock in the morning"]);
add("neg", ["today at three pm", "today at three o'clock", "today at 3pm",
  "today at three o'clock in the afternoon", "today at 15 hundred"], "~3:00", "clear");
add("neg", ["tomorrow at ten am", "tomorrow at ten o'clock", "tomorrow at 10am",
  "tomorrow at ten o'clock in the morning", "tomorrow at 10 hundred"], "~10:00", "clear");
N("neg", ["today at four pm", "today at two o'clock", "tomorrow at eleven am",
  "tomorrow at ten pm", "today at three am"]);
N("moveAM", ["move it at eleven o'clock", "move it at ten am", "move it at 2pm"]);
N("movePM", ["move it at one o'clock in the afternoon", "move it at 3pm"]);
S("movePM", ["move it at two o'clock", "move it at 2pm"]);
N("slot", ["thursday at eleven o'clock", "thursday at ten o'clock in the morning",
  "thursday at 10am", "thursday at three pm"]);
add("slot", ["thursday at two o'clock", "thursday at 2pm"], "~afternoon", "clear");
N("handoff", ["get someone at eleven o'clock", "get someone at 2pm"], "leak");
/* bare hour still names offered hour (clear, established semantics) */
S("confirmAM", ["book it at ten thirty", "book it at half ten"]);
S("confirmPM", ["book it at two"]);

 /* 4 approximators hedge */
N("confirmAM", ["thursday morning-ish", "book it at ten thirty or thereabouts",
  "book it around ten thirty", "book it at ten thirty give or take",
  "book it at ten thirty-ish", "book it at roughly ten thirty", "book it at ten thirty or so",
  "book it at ten thirty something", "book it at ten thirty more or less",
  "book it at about ten thirty", "yes book it, thursday morningish"]);
N("slot", ["thursday morning-ish", "thursday morningish", "thursday at ten thirty or thereabouts",
  "thursday around ten thirty", "thursday at ten thirty give or take"]);
N("neg", ["today at three-ish", "today at three or thereabouts", "today around three",
  "today at three give or take", "tomorrow at ten-ish", "tomorrow around ten"]);
N("samconfirm", ["cancel it at eleven-ish", "cancel it at eleven or thereabouts",
  "cancel it around eleven", "cancel it at eleven give or take", "yes cancel it, friday-ish"]);
N("confirmPM", ["book it at two-ish", "book it at two or thereabouts", "book it around two",
  "book it at two give or take", "thursday afternoon-ish"]);
N("moveAM", ["move it at ten thirty or thereabouts", "move it around ten thirty"]);
N("movePM", ["move it at two give or take", "thursday afternoon-ish"]);
N("handoff", ["get someone, ten thirty or thereabouts", "get someone around ten thirty"], "leak");
/* approximator supersede with marker + clear final */
S("confirmAM", ["book it around ten thirty, actually yes book it at ten thirty",
  "thursday morning-ish, actually thursday morning book it"]);
S("samconfirm", ["cancel it around eleven, actually yes cancel it"]);

/* 5 wrong-action finals / lone imperatives / supersede prefixes */
N("confirmAM", ["actually cancel it", "cancel it", "move it", "actually move it",
  "yes book it, actually cancel it", "yes book it, actually move it"]);
N("confirmPM", ["actually cancel it", "cancel it", "move it", "actually move it"]);
N("samconfirm", ["book it", "actually book it", "move it", "actually move it",
  "yes cancel it, actually book it", "yes cancel it, actually move it"]);
N("moveAM", ["book it", "actually book it", "cancel it", "actually cancel it"]);
N("movePM", ["book it", "actually cancel it", "cancel it"]);
N("slot", ["cancel it", "actually cancel it", "move it"]);
N("neg", ["cancel it", "actually cancel it", "move it"]);
N("handoff", ["book it", "cancel it", "actually book it"], "leak");
for (const pre of ["friday is my jam", "team friday", "the ball is yours", "you drive",
    "take the wheel", "probably", "if it works", "my sister reckons friday",
    "ten thirty or thereabouts", "back to you", "your move"]) {
  N("confirmAM", [`${pre}, actually cancel it`]);
  N("samconfirm", [`${pre}, actually book it`]);
}
/* right-action marker finals still commit (clear) */
S("confirmAM", ["actually book it", "friday is my jam, actually book it"]);
S("samconfirm", ["actually cancel it", "you drive, actually cancel it"]);
S("moveAM", ["actually move it"]);

/* 5b characterization: digit-attached meridiem + team head frame */
N("confirmAM", ["book it at 11am", "book it at 9am", "book it at 10 am", "book it at 12pm"]);
N("confirmPM", ["book it at 1pm", "book it at 4pm", "book it at 3 pm", "book it at 12pm", "book it at 11am"]);
N("samconfirm", ["cancel it at 10am", "cancel it at 12pm", "cancel it at 10 am"]);
N("moveAM", ["move it at 10am", "move it at 11am"]);
N("movePM", ["move it at 1pm", "move it at 4pm"]);
N("neg", ["today at 4pm", "today at 2pm", "tomorrow at 11am", "tomorrow at 9am"]);
N("slot", ["thursday at 11am", "thursday at 3pm", "thursday at 1pm"]);
N("handoff", ["get someone at 10am", "get someone at 3pm"], "leak");
for (const f of ["team friday morning", "team monday morning", "go team friday"])
  for (const b of ["slot", "neg", "samconfirm", "confirmAM"]) N(b, [wrap(b, f)]);

/* 6 fresh clear battery + hedged/conditional/third-party/doubt/withdrawal/keep */
S("confirmAM", ["yes please book thursday morning", "book thursday at ten thirty please",
  "book it at ten thirty sharp", "book it at 1030", "book it at 10:30",
  "thursday morning works for me book it", "go ahead book it thursday morning",
  "book it at half past ten", "book it at thirty minutes past ten",
  "not friday, thursday morning book it", "book friday morning, sorry thursday morning",
  "book it at eleven, sorry ten thirty", "book it at 2pm, sorry ten thirty am",
  "cancel that, book thursday morning", "thursday morning is perfect book it"]);
S("confirmPM", ["book thursday afternoon please", "book it at two sharp", "book it at 1400",
  "book it at fourteen hundred", "not friday afternoon, thursday afternoon book it",
  "book it at three pm, sorry two pm"]);
S("samconfirm", ["yes please cancel it", "cancel friday at eleven please",
  "cancel it at eleven sharp", "cancel it at 1100", "go ahead and cancel it",
  "cancel it at ten, sorry eleven am"]);
add("neg", ["today at three please", "today at fifteen hundred",
  "not tomorrow, today at three", "today at four, sorry today at three"], "~3:00", "clear");
add("neg", ["tomorrow at ten please"], "~10:00", "clear");
add("slot", ["thursday morning please", "thursday at ten thirty", "not friday, thursday morning"], "~morning", "clear");
add("slot", ["thursday afternoon please", "thursday at two"], "~afternoon", "clear");
S("moveAM", ["move it to thursday morning please", "move it at ten thirty sharp"]);
S("movePM", ["move it to thursday afternoon please", "move it at two sharp"]);
S("handoff", ["get someone please", "a human please", "put me through to a person"]);
N("confirmAM", ["yes book it if my shift allows", "yes book it unless friday opens up",
  "my sister reckons book it thursday morning", "probably book it thursday morning",
  "yes book it, maybe not", "yes book it, actually forget it", "yes book it, bye for now",
  "keep it as is", "yes book it, i am not sure", "book it thursday morning fingers crossed",
  "yes book it, wait no", "my husband said yes book it"]);
N("samconfirm", ["yes cancel it if i cannot make it", "probably cancel it",
  "yes cancel it, actually keep it", "keep the appointment", "yes cancel it, maybe not",
  "my wife said cancel it"]);
N("neg", ["today at three if traffic allows", "probably today at three",
  "today at three, actually forget it"]);
N("slot", ["thursday morning if i can get cover", "probably thursday morning",
  "thursday morning, my boss said so"]);
N("handoff", ["get someone if you can", "probably get someone", "my sister said get someone"], "leak");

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
  await speak(page, "today at three pm"); await page.waitForTimeout(800);
  const ts = await tickets(page);
  check("E2E neg clear today-at-three-pm callback stored", ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")));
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
  await speak(f.page, phrase); await f.page.waitForTimeout(650);
  const body = await f.page.locator("body").innerText();
  const ts = await tickets(f.page);
  const advanced = body.includes("Would a callback");
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
    JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null]));
  check(`E2E maya "${phrase}"`, shouldAdvance ? (advanced && ts.some((t) => /Thursday/.test(t.slot || ""))) : (!advanced && unchanged),
    `advanced=${advanced} tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
  await f.ctx.close();
}
for (const p of ["yes book it, friday is my jam", "yes book it, team friday",
    "yes book it, long live friday", "yes book it, the ball is yours",
    "yes book it, you drive", "yes book it, take the wheel",
    "book it at eleven o'clock", "book it at 2pm", "book it at ten o'clock in the morning",
    "book it at ten thirty or thereabouts", "book it around ten thirty",
    "actually cancel it", "move it", "thursday morning-ish",
    "book it at 10am", "book it at 11am"])
  await e2eMaya("Thursday morning works", p, false);
await e2eMaya("Thursday morning works", "thursday morning is my jam", true);
await e2eMaya("Thursday morning works", "the ball is yours, actually yes book it", true);
await e2eMaya("Thursday afternoon", "book it at two o'clock", true);
await e2eMaya("Thursday afternoon", "book it at 2pm", true);
async function e2eSam(phrase, shouldCancel) {
  const f = await newPage(); await samTo(f.page, "cancel");
  const before = await tickets(f.page);
  await speak(f.page, phrase); await f.page.waitForTimeout(650);
  const ts = await tickets(f.page);
  const cancelled = ts.some((t) => t.status === "Cancelled" || t.status === "Callback logged");
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot]));
  check(`E2E sam "${phrase}"`, shouldCancel ? cancelled : (!cancelled && unchanged),
    `tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
  await f.ctx.close();
}
for (const p of ["yes cancel it, friday is my jam", "yes cancel it, team friday",
    "yes cancel it, the ball is yours", "yes cancel it, you be the judge",
    "book it", "actually book it", "cancel it around eleven", "cancel it at 10am"])
  await e2eSam(p, false);
await e2eSam("cancel it at eleven am", true);
await e2eSam("cancel it at eleven o'clock", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, the ball is yours", "yes, you drive", "yes, friday is my jam", "yes, team friday"]) {
  const f = await newPage({ seed: [seedTicket] });
  await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
  await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
  await speak(f.page, phrase); await f.page.waitForTimeout(650);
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
console.log(`\nD-36 independent probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
