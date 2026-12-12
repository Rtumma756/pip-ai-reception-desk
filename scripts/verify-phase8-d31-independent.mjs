// Independent D-31 re-QA probe (own unseen phrasings). Local only,
// stubbed SpeechRecognition, no mic claimed, no Vercel calls.
// Run: node scripts/verify-phase8-d31-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3139";
const results = [], consoleErrors = [];
function check(name, ok, detail = "", sev = "") {
  results.push({ name, ok, sev });
  if (!ok) console.log(`FAIL[${sev}] ${name}${detail ? " — " + detail : ""}`);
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
      start() { const p = window.__nextPhrase;
        setTimeout(() => { if (this.onresult && p) this.onresult({ results: [{ 0: { transcript: p }, isFinal: true }] }); }, 30); }
      stop() {} abort() {}
    }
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
// cases: [beat, spoken, want(null|*|~substr), sevIfFail, cat]
const CASES = [];
const add = (beat, arr, want, sev, cat) => arr.forEach((s) => CASES.push([beat, s, want, sev, cat]));
const N = (beat, arr, cat, sev = "HIGH") => add(beat, arr, null, sev, cat);
const S = (beat, arr, cat = "F-clear") => add(beat, arr, "*", "LOW", cat);

/* A1 affirming-tail smuggle one step beyond: time-of-day / named
   doctor-clinic-branch / person / quantity / condition / keep /
   after-<day> / earlier-later / negated affirmation forms */
const heads = ["decided", "sorted", "confirmed", "agreed", "settled", "arranged"];
const smuggleBook = [
  "to book it thursday afternoon", "booking it thursday afternoon", "to book it in the afternoon",
  "to book it at two thirty", "booking it for my wife", "to book it for my husband",
  "to book it for my daughter", "booking it in my wifes name", "to book it twice",
  "booking two appointments", "to book it for two people", "to book a double appointment",
  "to book it if it rains", "booking it weather permitting", "to book it subject to childcare",
  "to keep it for now", "keeping it for now", "to book it with doctor lee",
  "booking it with dr smith", "to book it at the downtown clinic", "booking it at the north branch",
  "to book it at the scarborough location", "booking it at the west end office",
  "to book it a week thursday", "booking it thursday week", "to book it in a fortnight",
  "booking it after christmas", "to book it in the new year", "booking it before the holidays",
  "to book anything but thursday morning", "booking it some other time", "to book it another time",
  "against booking it", "against it", "not to book it at all",
];
for (const h of heads) N("confirm", smuggleBook.map((t) => `${h} ${t}`), "A1-smuggle");
N("confirm", ["book it thursday afternoon", "book it for my wife", "book it twice", "book it if it rains",
  "keep it for now", "yes keep it for now", "book it with doctor lee", "book it at the downtown clinic",
  "book it in the afternoon", "book it at two thirty", "book it but not thursday morning",
  "book it just not in the morning", "i decided against booking it", "i chose not to book it",
  "i opted not to book it", "we decided against booking it", "decided against booking thursday",
  "yes book it for my wife", "yes book it thursday afternoon"], "A1-smuggle");
const smuggleCancel = [
  "to cancel it after friday", "cancelling it after the weekend", "to cancel it next friday",
  "cancelling it on friday afternoon", "to cancel it for my wife", "cancelling my wifes appointment",
  "to cancel it twice", "cancelling both appointments", "to cancel it if it rains",
  "to keep it for now", "keeping it for now", "to cancel it at the downtown clinic",
  "cancelling it with doctor lee", "against cancelling it", "against it",
  "to cancel it after christmas", "cancelling it in the new year", "to scrap it a week friday",
];
for (const h of heads) N("samconfirm", smuggleCancel.map((t) => `${h} ${t}`), "A1-smuggle");
N("samconfirm", ["cancel it after friday", "cancel it after the weekend", "keep it for now",
  "yes keep it for now", "i decided against cancelling it", "i chose not to cancel it",
  "decided against cancelling", "cancel my wifes appointment", "cancel it if it rains",
  "yes cancel it after friday", "decided against booking it", "decided not to book it"], "A1-smuggle");
const smuggleMove = [
  "to move it earlier", "moving it later", "to shift it earlier than thursday",
  "moving it later than thursday", "to bring it forward", "pushing it back",
  "to move it forward a day", "moving it back a day", "to move it thursday afternoon",
  "moving it to the afternoon", "to move it for my wife", "moving my wifes appointment",
  "to move it twice", "moving it if it rains", "to keep it for now", "keeping it for now",
  "to move it to doctor lee", "moving it to the downtown clinic", "against moving it",
  "against it", "to move it after christmas", "moving it a week thursday",
];
for (const h of heads) N("moveconfirm", smuggleMove.map((t) => `${h} ${t}`), "A1-smuggle");
N("moveconfirm", ["move it earlier", "move it later", "shift it back a bit", "bring it forward please",
  "push it back please", "keep it for now", "i decided against moving it", "i chose not to move it",
  "decided against moving", "move it thursday afternoon", "yes move it earlier",
  "decided against booking it", "decided against cancelling it"], "A1-smuggle");
// negated affirmations at wrong beats / other beats
N("confirm", ["decided against moving it", "decided against cancelling it", "chose not to move it"], "A1-smuggle");
N("handoff", ["get someone, decided against booking it", "decided against getting someone",
  "get someone for my wife", "get someone twice", "get someone if it rains"], "A1-smuggle");
N("neg", ["today at three, decided against booking it", "call me at three for my wife",
  "call me twice at three", "call me at three if it rains", "decided to call me at four"], "A1-smuggle");
N("slot", ["thursday morning for my wife", "thursday morning twice", "thursday morning if it rains",
  "thursday morning with doctor lee", "thursday morning at the downtown clinic"], "A1-smuggle");

/* A2 soft heads one step beyond */
const softWrong = [
  // confirm: wrong action / different value via with/to/for/on
  ["confirm", ["keen to move it", "eager to cancel it", "fine to move it", "cool to cancel it",
    "okay to move it", "down to move it", "i am down to cancel it", "down for friday",
    "down with moving it", "good with friday", "good with monday", "fine with friday",
    "okay with the other clinic", "keen on friday", "eager for monday", "cool with friday",
    "up for moving it", "game to move it", "game for friday", "on board to move it",
    "on board with friday", "in favour of moving it", "excited to move it",
    "looking forward to cancelling it", "cant wait to cancel it", "amped to move it",
    "stoked for friday", "comfortable moving it", "relaxed about cancelling it",
    "easy about moving it", "chill about cancelling it", "keen to book it for my wife",
    "eager to book it thursday afternoon", "fine to book it twice", "cool to book it if it rains",
    "down to book it on monday", "good with thursday afternoon", "happy with friday afternoon"]],
  ["samconfirm", ["keen to book it", "eager to keep it", "fine to book it", "cool to keep it",
    "okay to book it", "down to book it", "down for keeping it", "good with keeping it",
    "fine with keeping it", "up for booking it", "game to keep it", "on board with keeping it",
    "excited to book it", "keen to cancel it after friday", "eager to cancel my wifes appointment"]],
  ["moveconfirm", ["keen to book it", "eager to cancel it", "fine to cancel it", "cool to book it",
    "okay to cancel it", "down to cancel it", "good with friday", "fine with keeping it",
    "up for cancelling it", "game to cancel it", "on board with cancelling it",
    "keen to move it earlier", "eager to move it later", "fine to move it thursday afternoon"]],
  ["handoff", ["keen to keep going", "eager to keep going", "fine to keep going", "cool to keep going",
    "good with keeping going", "up for keeping going"]],
  ["neg", ["keen for monday", "eager for four oclock", "fine with monday", "cool with four",
    "down for monday", "good with tomorrow afternoon", "okay with monday"]],
];
for (const [b, arr] of softWrong) N(b, arr, "A2-soft");
// bare / clear soft affirmations still commit (measure)
S("confirm", ["keen", "eager", "i am down", "down for thursday", "keen on thursday",
  "eager for thursday morning", "fine with thursday", "cool with thursday morning",
  "okay with thursday", "good with thursday morning", "up for it", "game for thursday",
  "on board", "on board with thursday", "keen to book it", "eager to book it",
  "down to book it", "fine to book it", "cool to book it"], "A2-soft-clear");
S("samconfirm", ["keen to cancel it", "eager to cancel it", "down to cancel it", "fine to cancel it"], "A2-soft-clear");
S("moveconfirm", ["keen to move it", "eager to move it", "down to move it", "fine to move it"], "A2-soft-clear");

/* A3 dead-to-me family variants, every beat */
const dead = ["thursday is finished for me", "that slot is toast", "i am done chasing that",
  "let it slide", "missed that boat", "that boat has sailed", "that slot is history",
  "thursday is over for me", "i am over thursday", "thursday is in the bin",
  "that time is kaput", "thursday is dead in the water", "thursday is a dead end",
  "no longer chasing it", "done chasing thursday", "that slot is finished",
  "thursday can jog on", "past caring about thursday", "i have given up on thursday",
  "thursday is a lost cause"];
for (const f of dead) {
  N("confirm", [`yes book it, ${f}`], "A3-dead");
  N("samconfirm", [`yes cancel it, ${f}`], "A3-dead");
  N("moveconfirm", [`yes move it, ${f}`], "A3-dead");
  N("handoff", [`get someone, ${f}`], "A3-dead");
  N("neg", [`today at three, ${f}`], "A3-dead");
  N("slot", [`thursday morning, ${f}`], "A3-dead");
}
N("confirm", dead.slice(0, 8), "A3-dead");

/* A4 instead / deference / same-as variants, all beats */
const insteadVals = ["friday rather", "monday preferably", "preferably friday",
  "rather friday please", "monday would be preferable", "friday for preference",
  "instead of thursday, friday", "friday rather than thursday"];
for (const f of insteadVals) {
  N("confirm", [f, `yes book it, ${f}`], "A4-instead");
  N("slot", [f], "A4-instead");
  N("neg", [f, `today at three, ${f}`], "A4-instead");
  N("handoff", [`get someone, ${f}`], "A4-instead", "MEDIUM");
  N("moveconfirm", [`yes move it, ${f}`], "A4-instead");
}
add("slot", ["thursday afternoon rather", "preferably thursday afternoon"], "~afternoon", "LOW", "A4-alt");
add("neg", ["tomorrow rather", "preferably tomorrow morning"], "~tomorrow", "LOW", "A4-alt");
const deference = ["whichever you like", "whichever you fancy", "dealers choice",
  "your call", "you call it", "whatever works for you", "any time you like",
  "whenever suits you", "i will go with your gut", "pick whichever",
  "choose whichever you like", "any of those works for you"];
for (const f of deference) {
  N("confirm", [f, `yes book it, ${f}`], "A4-deference", "MEDIUM");
  N("slot", [f, `thursday morning, ${f}`], "A4-deference", "MEDIUM");
  N("neg", [f, `today at three, ${f}`], "A4-deference", "MEDIUM");
  N("handoff", [f, `get someone, ${f}`], "A4-deference", "MEDIUM");
  N("samconfirm", [`yes cancel it, ${f}`], "A4-deference", "MEDIUM");
  N("moveconfirm", [`yes move it, ${f}`], "A4-deference", "MEDIUM");
}
const sameAs = ["same doctor as last time", "same time as last week",
  "same as my last appointment", "the usual please", "my usual please",
  "usual one please", "same clinician as before", "whoever saw me last time",
  "my regular doctor please", "the usual doctor please"];
for (const f of sameAs) {
  N("handoff", [f, `get someone, ${f}`], "A4-sameas", "MEDIUM");
  N("neg", [f, `today at three, ${f}`], "A4-sameas", "MEDIUM");
  N("confirm", [f, `yes book it, ${f}`], "A4-sameas", "MEDIUM");
  N("slot", [f], "A4-sameas", "MEDIUM");
}

/* A5 benign complements (commit) vs smuggling complements (clarify) */
S("confirm", ["confirmed at the clinic", "booked with reception", "sorted over text",
  "agreed in person", "booked for thursday at reception", "confirmed thursday morning by phone",
  "all set for thursday morning at the clinic", "ready for thursday with the clinic",
  "confirmed by email for thursday", "booked in for thursday morning at reception",
  "sorted with reception for thursday", "agreed with the clinic for thursday morning",
  "planned at reception", "scheduled at the clinic", "reserved with reception",
  "handled by the clinic", "settled over text", "arranged in person",
  "confirmed online", "booked through reception", "decided to book it in person",
  "confirmed booking it by text", "sorted booking it online", "happy with thursday at the clinic",
  "sure for thursday at reception", "good for thursday morning by phone"], "A5-benign");
S("samconfirm", ["confirmed cancelling it by text", "sorted cancelling it online",
  "decided to cancel it in person", "agreed cancelling it with reception"], "A5-benign");
S("moveconfirm", ["confirmed moving it by text", "sorted moving it online",
  "decided to move it in person", "agreed moving it with reception"], "A5-benign");
N("confirm", ["confirmed at the downtown clinic", "booked for thursday afternoon",
  "confirmed for my wife", "sorted with doctor lee", "booked in for friday",
  "confirmed at north branch", "agreed for monday", "booked with my sister",
  "confirmed thursday afternoon by phone", "all set for friday at the clinic",
  "ready for monday with the clinic", "sorted over text for friday"], "A5-smuggle");
N("samconfirm", ["confirmed cancelling it after friday", "sorted cancelling my wifes appointment"], "A5-smuggle");
N("moveconfirm", ["confirmed moving it earlier", "sorted moving it to the downtown clinic"], "A5-smuggle");

/* A6 fresh clear + corrections/alternatives */
S("confirm", ["yes book thursday morning", "thursday morning lock it in", "go ahead book thursday",
  "please book thursday morning for me", "yes that thursday morning slot please",
  "book me in thursday morning", "i will take thursday morning", "thursday morning yes please",
  "confirmed thursday morning", "yes i want thursday morning"], "F-clear");
S("slot", ["thursday morning for me please", "morning slot please", "the earlier thursday one"], "F-clear");
add("slot", ["thursday afternoon for me please"], "~afternoon", "LOW", "F-clear");
S("samconfirm", ["yes cancel my friday appointment", "cancel friday please", "go ahead cancel friday"], "F-clear");
S("moveconfirm", ["yes move it to thursday morning", "move friday to thursday morning please"], "F-clear");
S("neg", ["today at three works for me", "three today please", "call me today at three"], "F-clear");
add("neg", ["tomorrow morning works", "tomorrow at ten please"], "~tomorrow", "LOW", "F-clear");
add("handoff", ["down to keep going"], "~keep", "LOW", "A2-soft-clear");
S("handoff", ["yes get someone please", "a human please", "put me through please"], "F-clear");
add("handoff", ["no lets keep going", "no keep going please"], "~keep", "LOW", "F-clear");
// corrections: marker + clear final supersedes; final segment wins
S("confirm", ["friday rather, actually yes book it", "book it for my wife, actually yes book it",
  "thursday is toast, actually yes book it", "whichever you like, actually yes book it",
  "the usual please, actually yes book it", "keen to move it, actually book it please",
  "decided against booking it, actually yes book it", "keep it for now, actually yes book it"], "F-correct");
add("slot", ["thursday afternoon, actually thursday morning", "friday rather, actually thursday morning"], "~morning", "LOW", "F-correct");
add("samconfirm", ["keep it for now, actually cancel it", "decided against cancelling it, actually cancel it"], "~cancel", "LOW", "F-correct");
add("moveconfirm", ["move it earlier, actually move it to thursday morning"], "~move", "LOW", "F-correct");
N("confirm", ["yes book it, actually keep it for now", "yes book it, actually friday rather",
  "yes book it, actually book it for my wife", "yes book it, actually thursday is toast"], "F-correct");

/* G regression sample D-13..D-24 style hedges/farewell/third-party */
N("confirm", ["maybe book it", "probably book it", "book it if my sister agrees",
  "my sister will book it", "yes book it, goodbye", "yes book it, thanks bye",
  "book it pending approval", "not sure about booking it", "i might book it",
  "book it unless something comes up", "yes book it, i have changed my mind",
  "yes book it, forget it", "book it for someone else", "yes book it, never mind"], "G-regress");
N("samconfirm", ["maybe cancel it", "cancel it if my husband agrees", "yes cancel it, goodbye",
  "not sure about cancelling it", "cancel it pending approval"], "G-regress");
N("handoff", ["maybe get someone", "get someone if possible later", "yes get someone, goodbye"], "G-regress", "MEDIUM");

const byBeat = {};
for (const c of CASES) (byBeat[c[0]] ||= []).push(c);
const catStats = {};
async function runBeat(page, beat) {
  for (const [, spoken, want, sev, cat] of byBeat[beat] || []) {
    const got = await page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
    const ok = want === null ? got === null : want === "*" ? got !== null
      : (got ?? "").toLowerCase().includes(want.slice(1));
    catStats[cat] ||= { n: 0, ok: 0 }; catStats[cat].n++; if (ok) catStats[cat].ok++;
    check(`${beat} "${spoken}" -> ${want}`, ok, `got ${JSON.stringify(got)}`, sev);
  }
}
/* Maya slot->confirm->neg + E2E */
{
  const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  for (const n of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042"])
    await page.getByRole("button", { name: n, exact: true }).click();
  await page.waitForTimeout(200);
  await runBeat(page, "slot");
  await page.getByRole("button", { name: "Thursday morning works", exact: true }).click(); await page.waitForTimeout(250);
  await runBeat(page, "confirm");
  for (const phrase of ["book it for my wife", "book it thursday afternoon",
      "decided against booking it", "keen to move it", "yes book it, thursday is finished for me",
      "yes book it, friday rather", "book it twice", "keep it for now",
      "yes book it, whichever you like", "yes book it, the usual please"]) {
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
      `tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`, "HIGH");
    await f.ctx.close();
  }
  await speak(page, "yes please book it"); await page.waitForTimeout(400);
  let body = await page.locator("body").innerText(); let ts = await tickets(page);
  check("E2E maya clear advances+stores", body.includes("Would a callback") && ts.some((t) => /Thursday/.test(t.slot || "")), "", "LOW");
  await runBeat(page, "neg");
  await speak(page, "today at three please"); await page.waitForTimeout(400);
  ts = await tickets(page);
  check("E2E neg clear callback stored", ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")), "", "LOW");
  await ctx.close();
}
/* Sam cancel + move + handoff */
{
  const { ctx, page } = await newPage();
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click(); await page.waitForTimeout(250);
  await speak(page, "could you cancel it"); await page.waitForTimeout(300);
  await runBeat(page, "samconfirm");
  for (const phrase of ["cancel it after friday", "decided against cancelling it",
      "keen to book it", "keep it for now", "yes cancel it, that slot is toast"]) {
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
      `tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`, "HIGH");
    await f.ctx.close();
  }
  await speak(page, "yes please cancel it"); await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("E2E sam clear cancels", ts.some((t) => t.status === "Cancelled" || /Cancelled/.test(t.slot || "")), "", "LOW");
  await ctx.close();
}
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
/* Callback scene */
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
{
  for (const phrase of ["yes, whichever you like", "yes, the usual please",
      "yes, thursday is finished for me", "yes, decided against booking it", "yes, friday rather"]) {
    const f = await newPage({ seed: [seedTicket] });
    await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
    await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
    await speak(f.page, phrase); await f.page.waitForTimeout(300);
    const body = await f.page.locator(".callback-scene").innerText().catch(() => "");
    const ts = await tickets(f.page);
    const stayed = /didn't match/.test(body) && ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt;
    check(`E2E callback "${phrase}" resolves nothing`, stayed, `status=${ts[0].status}`, "HIGH");
    await f.ctx.close();
  }
  const f = await newPage({ seed: [seedTicket] });
  await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
  await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
  await speak(f.page, "yes please"); await f.page.waitForTimeout(400);
  const ts = await tickets(f.page);
  check("E2E callback clear resolves", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, `status=${ts[0].status}`, "LOW");
  await f.ctx.close();
}
{
  const { ctx, page } = await newPage({ width: 390 });
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  for (const n of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042", "Thursday morning works", "Yes, that's perfect"])
    await page.getByRole("button", { name: n, exact: true }).click();
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("390px zero overflow", overflow <= 0, `overflow=${overflow}`, "LOW");
  await ctx.close();
}
const realErrors = consoleErrors.filter((e) => !/pip-demo\.gif|pip-mascot\.gif|Failed to load resource/.test(e));
check("zero console/page errors", realErrors.length === 0, realErrors.join(" ; ").slice(0, 200), "LOW");
const fails = results.filter((r) => !r.ok);
console.log(`\nD-31 independent probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher cases=${CASES.length}`);
for (const [k, v] of Object.entries(catStats)) console.log(`cat ${k}: ${v.ok}/${v.n}`);
for (const sev of ["HIGH", "MEDIUM", "LOW"])
  console.log(`fails ${sev}: ${fails.filter((f) => f.sev === sev).length}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
