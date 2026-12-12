// Phase 8 D-37 fix-round builder probe: "team <value>" /
// go-team / long-live preference head frames and is-my-jam /
// is-king / or-bust / all-the-way-baby tail frames value-aware
// at EVERY beat via the single PREF source + final-day
// structural guard (last stated day wins, ambiguous distinct
// days clarify), digit-attached/spaced meridiem exact clocks
// (10am / 10:30am / 1030am / 3pm / 2:00pm) at every beat,
// fresh deference (ball-is-yours / you-drive / take-the-wheel /
// captains-call / dealer-decides / you-be-the-judge) + LOW
// matching preference / deference-supersede / correction
// finals. Every D-37 example from independent D-36 re-QA at
// confirmAM/PM, cancel, move, neg, slot, handoff + several
// hundred fresh unseen, E2E voice (stubbed SpeechRecognition,
// headless, no mic), 390px, zero console errors. No Vercel
// calls (upload 429). Run: node
// scripts/verify-phase8-d37-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3158";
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

/* 1 team/go-team/long-live + fresh tail preference, EVERY beat */
atEveryBeat([
  "team friday", "team monday", "team friday morning",
  "team monday morning", "go team friday", "go team monday",
  "team tuesday", "team saturday", "team sunday afternoon",
  "long live friday", "long live monday morning",
  "friday is my jam", "monday is my jam", "friday morning is my jam",
  "friday is king", "monday is queen", "friday or bust",
  "monday morning or bust", "friday all the way baby",
  "friday is my vibe", "friday is my thing",
]);
/* bare forms clarify at slot/neg/Sam too */
for (const f of ["team friday", "go team friday", "long live friday",
    "friday is my jam", "friday is king", "friday or bust"])
  for (const b of ["slot", "neg", "samconfirm", "confirmAM"]) N(b, [f]);
/* residual position + supersede semantics */
for (const f of ["team friday", "go team monday", "long live friday",
    "friday is my jam", "friday is king", "friday or bust",
    "friday all the way baby"]) {
  N("confirmAM", [`${f}, yes book it`]);
  S("confirmAM", [`${f}, actually yes book it`]);
  N("confirmAM", [`${f}, actually move it`, `${f}, actually cancel it`]);
  N("samconfirm", [`${f}, yes cancel it`, `${f}, actually book it`]);
  S("samconfirm", [`${f}, actually yes cancel it`]);
  N("handoff", [`${f}, get someone`], "leak");
}
S("confirmAM", ["team friday, actually thursday morning book it"]);
add("slot", ["team friday, actually thursday morning"], "~morning", "clear");
add("neg", ["friday is king, actually today at three"], "~3:00", "clear");
/* matching preference frames affirm / resolve (LOW clear) */
for (const f of ["team thursday morning", "go team thursday morning",
    "long live thursday morning", "thursday morning is my jam",
    "thursday morning all the way baby", "thursday morning is king",
    "thursday morning or bust", "thursday morning forever",
    "thursday morning is my vibe"]) {
  S("confirmAM", [f]); S("moveAM", [f]);
  add("slot", [f], "~morning", "clear");
}
for (const f of ["team thursday afternoon", "long live thursday afternoon",
    "thursday afternoon is my jam", "thursday afternoon is king",
    "thursday afternoon or bust", "thursday afternoon forever"]) {
  S("confirmPM", [f]); S("movePM", [f]);
  add("slot", [f], "~afternoon", "clear");
}
add("neg", ["team today", "today is my jam", "long live today",
  "today is king", "today or bust", "today forever",
  "today all the way baby"], "~3:00", "clear");
add("neg", ["team tomorrow", "tomorrow is my jam", "tomorrow is king",
  "long live tomorrow", "tomorrow or bust"], "~10:00", "clear");
/* cancel-confirm never affirms on a preference final */
N("samconfirm", ["team friday", "yes cancel it, team friday morning",
  "friday morning is my jam", "yes cancel it, friday is king",
  "long live friday morning"]);
N("confirmAM", ["maybe team thursday morning",
  "probably thursday morning is my jam", "team thursday morning probably"]);
/* distinct alternative preference final resolves its chip */
add("slot", ["wednesday morning, team thursday afternoon",
  "thursday morning, team wednesday morning"], "~afternoon|~sooner", "clear");
/* 1b final-day structural guard: frame outside the source */
N("slot", ["thursday morning, friday", "thursday morning, go friday",
  "thursday morning, monday", "wednesday morning thursday morning",
  "thursday morning wednesday morning"]);
N("neg", ["today at three, friday", "today at three, go monday",
  "today or tomorrow", "today at three, thursday"]);
N("confirmAM", ["book thursday morning, friday",
  "yes book it, monday morning"]);
S("confirmAM", ["not friday, thursday morning book it",
  "not friday, not monday, thursday morning book it",
  "book friday morning, sorry thursday morning"]);
add("neg", ["not tomorrow, today at three",
  "today at three doesn't work, tomorrow at ten"], "*", "clear");
S("moveAM", ["move it to thursday morning please"]);
S("samconfirm", ["cancel friday appointment", "yes cancel my friday appointment"]);

/* 2 digit-attached/spaced meridiem exact clocks, EVERY beat */
N("confirmAM", ["book it at 10am", "book it at 11am", "book it at 9am",
  "book it at 12pm", "book it at 10 am", "book it at 10 a m",
  "book it at 10:45am", "book it at 1045am", "book it at 10:00am",
  "book it at 1000am", "book it 10am", "yes 10am", "yes book it at 11am",
  "book it at 10am sharp", "book it at 13pm", "book it at 10:99am",
  "book it at 2pm", "book it at 2:30pm"]);
S("confirmAM", ["book it at 10:30am", "book it at 1030am",
  "book it at 10 30 am", "book it at 10:30 a.m.",
  "book it at 10:30am sharp", "book it at ten thirty am"]);
N("moveAM", ["move it at 10am", "move it at 11am", "move it at 10:45am"]);
S("moveAM", ["move it at 10:30am"]);
N("confirmPM", ["book it at 3pm", "book it at 1pm", "book it at 4pm",
  "book it at 12pm", "book it at 11am", "book it at 3 pm",
  "book it at 2:30pm", "book it at 230pm", "book it at 1400pm",
  "yes 3pm", "book it 4pm"]);
S("confirmPM", ["book it at 2pm", "book it at 2:00pm", "book it at 200pm",
  "book it at 2 pm", "book it at 2 p m", "book it at 2pm sharp"]);
N("movePM", ["move it at 3pm", "move it at 1pm", "move it at 4pm",
  "move it at 2:30pm"]);
S("movePM", ["move it at 2pm", "move it at 2:00pm"]);
N("samconfirm", ["cancel it at 10am", "cancel it at 12pm",
  "cancel it at 10 am", "cancel it at 11:30am", "cancel it at 1130am",
  "cancel it at 9am", "yes cancel it at 10am"]);
S("samconfirm", ["cancel it at 11am", "cancel it at 11:00am",
  "cancel it at 1100am", "cancel it at 11 am", "cancel it at eleven am"]);
add("neg", ["today at 3pm", "today at 3:00pm", "today at 300pm"], "~3:00", "clear");
add("neg", ["tomorrow at 10am", "tomorrow at 10:00am"], "~10:00", "clear");
N("neg", ["today at 4pm", "today at 2pm", "today at 3:30pm",
  "tomorrow at 11am", "tomorrow at 9am", "tomorrow at 10:30am"]);
add("slot", ["thursday at 10:30am", "thursday at 1030am"], "~morning", "clear");
add("slot", ["thursday at 2pm", "thursday at 2:00pm"], "~afternoon", "clear");
add("slot", ["wednesday at 9:15am"], "~sooner", "clear");
N("slot", ["thursday at 10am", "thursday at 11am", "thursday at 3pm",
  "thursday at 1pm", "thursday at 10:45am", "thursday at 2:30pm",
  "wednesday at 9am", "wednesday at 9:45am"]);
N("handoff", ["get someone at 10am", "get someone at 3pm",
  "get someone at 10:30am"], "leak");
/* digit clock final after a matching value / approximator */
N("confirmAM", ["book it at ten thirty, 11am", "book it at 10:30am something",
  "book it at 11am something", "around 10am book it"]);
S("confirmAM", ["book it at 11am, actually yes book it"]);
N("confirmAM", ["book it at 11am, actually move it"]);

/* 3 fresh deference at every beat + supersede */
atEveryBeat([
  "the ball is yours", "ball is yours", "you drive", "you are driving",
  "take the wheel", "you take the wheel", "captain's call",
  "captains call", "dealer decides", "the dealer decides",
  "you be the judge", "the ball is yours entirely", "you drive then",
  "take the wheel now", "you be the judge entirely", "over to the captain",
], "leak");
for (const f of ["the ball is yours", "you drive", "take the wheel",
    "captain's call", "dealer decides", "you be the judge"]) {
  S("confirmAM", [`${f}, actually yes book it`]);
  N("confirmAM", [`${f}, actually move it`, `${f}, actually cancel it`]);
  S("samconfirm", [`${f}, actually yes cancel it`]);
  N("samconfirm", [`${f}, actually book it`, `${f}, actually move it`]);
  S("moveAM", [`${f}, actually yes move it`]);
}
S("confirmAM", ["take the wheel, actually thursday morning book it"]);
add("neg", ["the ball is yours, actually today at three",
  "you drive, actually today at three"], "~3:00", "clear");
add("slot", ["you drive, actually thursday morning"], "~morning", "clear");
N("handoff", ["the ball is yours, actually book it"], "leak");
S("handoff", ["the ball is yours, actually get someone"]);

/* 4 LOW correction / approximator supersede finals */
S("confirmAM", ["book it at 2pm, sorry ten thirty am",
  "book it at 11am, sorry 10:30am", "cancel that, book thursday morning",
  "thursday morning-ish, actually thursday morning book it",
  "book it around ten thirty, actually yes book it"]);
S("confirmPM", ["book it at three pm, sorry two pm",
  "book it at 3pm, sorry 2pm", "cancel that, book thursday afternoon"]);
S("samconfirm", ["cancel it around eleven, actually yes cancel it",
  "cancel it at 10am, sorry 11am", "cancel it at ten, sorry eleven am"]);
N("samconfirm", ["cancel that, book thursday morning"]);
N("confirmAM", ["cancel that, move it", "cancel that, cancel it"]);

/* 5 hedged/conditional/third-party/doubt/withdrawal/keep sample */
N("confirmAM", ["yes book it if my shift allows", "probably book it thursday morning",
  "yes book it, maybe not", "yes book it, actually forget it",
  "keep it as is", "my husband said yes book it", "team thursday morning if i can"]);
N("samconfirm", ["probably cancel it", "yes cancel it, actually keep it",
  "keep the appointment", "my wife said cancel it"]);
N("neg", ["today at three if traffic allows", "probably today at three"]);
N("slot", ["probably thursday morning", "thursday morning, my boss said so"]);
N("handoff", ["probably get someone", "my sister said get someone"], "leak");
S("confirmAM", ["yes please book thursday morning", "book it at ten thirty sharp",
  "go ahead book it thursday morning"]);
S("handoff", ["get someone please", "a human please"]);

const byBeat = {};
for (const c of CASES) (byBeat[c[0]] ||= []).push(c);
const stats = { rejected: 0, leak: 0, clearTotal: 0, clearOk: 0, matcher: 0 };
async function runBeat(page, beat) {
  for (const [, spoken, want, cls] of byBeat[beat] || []) {
    const got = await page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
    stats.matcher++;
    const ok = want === null ? got === null : want === "*" ? got !== null
      : want.split("|").some((w) => (got ?? "").toLowerCase().includes(w.slice(1)));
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
for (const p of ["book it at 10am", "book it at 11am", "book it at 10:45am",
    "yes book it, team friday", "thursday morning, team friday",
    "yes book it, the ball is yours", "yes book it, you drive",
    "friday is my jam", "long live friday"])
  await e2eMaya("Thursday morning works", p, false);
await e2eMaya("Thursday morning works", "book it at 10:30am", true);
await e2eMaya("Thursday morning works", "team thursday morning", true);
await e2eMaya("Thursday morning works", "the ball is yours, actually yes book it", true);
await e2eMaya("Thursday afternoon", "book it at 2pm", true);
await e2eMaya("Thursday afternoon", "book it at 3pm", false);
await e2eMaya("Thursday afternoon", "team thursday afternoon", true);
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
for (const p of ["yes cancel it, team friday", "cancel it at 10am",
    "yes cancel it, go team friday", "cancel it at 11:30am",
    "yes cancel it, take the wheel", "friday is my jam, yes cancel it"])
  await e2eSam(p, false);
await e2eSam("cancel it at 11am", true);
await e2eSam("yes please cancel it", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, team friday", "yes, the ball is yours",
    "yes, you drive", "yes, friday is my jam"]) {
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
console.log(`\nD-37 fixround probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} clear ${stats.clearOk}/${stats.clearTotal}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
