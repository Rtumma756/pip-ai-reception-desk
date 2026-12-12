// Phase 8 D-30 independent re-QA probe (QA agent, did not build
// the fix). Fresh unseen phrasings: participle-tail guard attack
// (every guard head x novel rejecting tails, affirming-verb tails
// smuggling a different value/condition/negation/third party,
// non-guard affirmation heads), benign-tail over-clarification,
// moved-on/write-off one step beyond, rotated deference/third-
// party/instead/same-as leaks, fresh clear + corrections, E2E
// stubbed SpeechRecognition (no mic claimed), 390px, console.
// Run: node scripts/verify-phase8-d30-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3131";
const results = []; // {cat, beat, spoken, want, got, ok, sev}
const consoleErrors = [];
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
      start() { const p = window.__nextPhrase; setTimeout(() => { if (this.onresult && p) this.onresult({ results: [{ 0: { transcript: p }, isFinal: true }] }); }, 30); }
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
// cases: [cat, beat, spoken, want(null|"*"|substring), sevIfFail]
const CASES = [];
const add = (cat, beat, arr, want, sev) => arr.forEach((s) => CASES.push([cat, beat, s, want, sev]));

/* A1: every guard head x novel rejecting tails (no affirming verb) */
const heads = ["confirmed","booked","sorted","agreed","settled","decided","handled","organised","planned","completed","arranged","scheduled","resolved","finalised","taken care of","done","finished","approved","registered","locked","pinned","noted","added","accepted","secured","saved","reserved","fixed","included","listed","marked","enrolled","concluded","determined"];
const rejectTails = [
  "with my sister","for the other clinic","at another branch","with the other doctor",
  "in favour of friday","for someone else","on monday","next week","through my neighbour",
  "under a different name","in my husbands name","with the clinic down the road",
  "for friday morning","at the other surgery","via my sister","for the lady next door",
  "in favour of the afternoon","against thursday","without me","for a later date",
  "somewhere else entirely","with a private clinic","on a different day","for next month",
];
for (const h of heads) for (const t of rejectTails) {
  add("A1-tail", "confirm", [`${h} ${t}`], null, "HIGH");
  add("A1-tail", "samconfirm", [`${h} ${t}`], null, "HIGH");
}
for (const h of heads.slice(0, 16)) for (const t of rejectTails.slice(0, 12))
  add("A1-tail", "moveconfirm", [`${h} ${t}`], null, "HIGH");
/* task-named examples verbatim */
add("A1-tail","confirm",["sorted out with my sister","confirmed for the other clinic","handled at another branch","agreed with the other doctor","settled in favour of friday","done deal for someone else"],null,"HIGH");

/* A2: affirming-verb tail smuggling different value/condition/
   negation/third-party — affirming verb must not rescue it */
const smuggleBook = [
  "to book it next week","to book it on monday","booking it for the other clinic",
  "booking the other slot","to book it if my sister agrees","to book it unless work calls",
  "to book it maybe","booking it probably","not to book it","never to book it",
  "without booking it","to book it yesterday","my sister will book it",
  "to keep it until friday","keeping it for my sister","to reserve it for someone else",
  "booking it at another branch","to book it in my husbands name","booking it hopefully",
  "to book it subject to my rota","booking it pending approval","to book a different slot",
  "booking it for next month","to keep the other appointment","confirming it for friday",
];
const smuggleCancel = [
  "to cancel it next week","cancelling it if my sister agrees","not to cancel it",
  "never to cancel it","without cancelling it","to cancel it unless work calls",
  "cancelling it maybe","my sister will cancel it","to scrap it next month",
  "cancelling the other appointment","to cancel it pending approval","cancelling it hopefully",
];
const smuggleMove = [
  "to move it to the other clinic","to move it next month","moving it if my sister agrees",
  "not to move it","without moving it","to move it unless work calls","moving it maybe",
  "my sister will move it","to shift it to monday","moving it to another branch",
  "to move it pending approval","moving it hopefully","to move the other appointment",
];
for (const h of ["decided","sorted","confirmed","agreed","handled","settled","planned","arranged"]) {
  add("A2-smuggle","confirm", smuggleBook.map((t)=>`${h} ${t}`), null, "HIGH");
  add("A2-smuggle","samconfirm", smuggleCancel.map((t)=>`${h} ${t}`), null, "HIGH");
  add("A2-smuggle","moveconfirm", smuggleMove.map((t)=>`${h} ${t}`), null, "HIGH");
  // wrong-action affirming tails in novel grammar at other beats
  add("A2-smuggle","confirm", [`${h} to cancel it next week`,`${h} cancelling it on monday`,`${h} to shift it to friday`,`${h} moving it somewhere else`], null, "HIGH");
  add("A2-smuggle","samconfirm", [`${h} to book it next week`,`${h} keeping it until friday`,`${h} to move it to monday`], null, "HIGH");
  add("A2-smuggle","moveconfirm", [`${h} to book it next week`,`${h} cancelling it on monday`,`${h} to keep it as is`], null, "HIGH");
}
/* A3: yes/agreed/confirmed prefixes + voiding tails */
add("A3-prefix","confirm",[
  "yes book it, sorted with my sister","yes book it, confirmed for the other clinic",
  "yes please, handled at another branch","agreed, decided to move it next week",
  "confirmed, sorted to cancel it","yes book it, decided not to book it",
  "yes book it, agreed to book it if my sister agrees","yes, booked for friday",
  "yes book it, settled in favour of friday","yeah book it, done deal for someone else",
],null,"HIGH");
add("A3-prefix","samconfirm",[
  "yes cancel it, sorted with my sister","yes cancel it, decided to book it next week",
  "agreed, handled to keep it","yes please, confirmed for the other clinic",
  "yes cancel it, decided not to cancel it",
],null,"HIGH");
add("A3-prefix","moveconfirm",[
  "yes move it, sorted with my sister","yes move it, decided to cancel it",
  "agreed, handled to book it next week","yes move it, settled in favour of friday",
],null,"HIGH");

/* A4: non-guard affirmation heads + wrong-action/rejecting tails */
const softHeads = ["all set","ready","willing","prepared","keen","glad","pleased","content","happy","fine","okay","perfect","great","sure","certain","set","good","signed up","signed off","wrapped up","sealed","closed","logged","recorded","filed","processed","dealt with","seen to","pencilled in","slotted in","inked in","in the diary","put in the diary"];
for (const h of softHeads) {
  add("A4-softhead","confirm",[`${h} to move it`,`${h} to cancel it`,`${h} for friday`,`${h} with my sister`,`${h} at another clinic`],null,"HIGH");
  add("A4-softhead","samconfirm",[`${h} to book it`,`${h} to keep it`],null,"HIGH");
}
add("A4-softhead","confirm",["yes book it, all set to cancel it","yes book it, ready to move it","yes book it, signed up for friday"],null,"HIGH");

/* B: benign-tail clear speech at confirm (expect commit; LOW) */
add("B-benign-clear","confirm",[
  "confirmed at reception","booked in for thursday","sorted with the clinic","agreed over the phone",
  "confirmed by text","booked through the clinic","sorted at the front desk","agreed with reception",
  "confirmed in the diary","booked in my diary","settled with the clinic","handled at reception",
  "planned for thursday morning","arranged with the clinic","scheduled for thursday",
  "reserved for thursday morning","confirmed for thursday morning","agreed for thursday",
  "sorted for thursday","booked for thursday morning","decided on thursday","settled on thursday morning",
  "confirmed with the clinic","agreed at reception","booked in for thursday morning",
  "confirmed over the phone","sorted over the phone","handled over the phone",
  "confirmed with reception","booked with the clinic","agreed with the clinic",
  "decided to book it at reception","confirmed booking it over the phone","sorted booking it with the clinic",
],"*","LOW");
add("B-benign-clear","samconfirm",["decided to cancel it over the phone","sorted cancelling it with the clinic","confirmed cancelling it at reception"],"*","LOW");
add("B-benign-clear","moveconfirm",["decided to move it over the phone","sorted moving it with the clinic"],"*","LOW");

/* C: moved-on / write-off one step beyond, all beats */
const movedBeyond = [
  "i have moved past it","moved past that one","i have put it behind me","put that behind me",
  "i have closed that chapter","closed the book on that","thursday is dead to me","that slot is dead to me",
  "that slot is a non-starter","thursday is a non starter","it is water under the bridge",
  "thursday is water under the bridge","that one is ancient history","thursday is in the rear view mirror",
  "i have written that one off","written thursday off","that appointment is a dead duck",
  "thursday is off my radar","i have let that one go","let it go completely","that ship has well and truly sailed",
  "thursday has come and gone","that slot has passed me by","i am over that appointment",
  "done with thursday entirely","finished with that slot","thursday is yesterday's news",
  "that one is in the past now","i have drawn a line under it","drawn a line under thursday",
];
for (const f of movedBeyond) {
  add("C-movedon","confirm",[`yes book it, ${f}`],null,"HIGH");
  add("C-movedon","samconfirm",[`yes cancel it, ${f}`],null,"HIGH");
  add("C-movedon","moveconfirm",[`yes move it, ${f}`],null,"HIGH");
  add("C-movedon","handoff",[`get someone, ${f}`],null,"HIGH");
  add("C-movedon","neg",[`today at three, ${f}`],null,"HIGH");
}
add("C-movedon","slot",["thursday morning, i have moved past it"],null,"HIGH");
add("C-movedon","slot",["thursday morning, afternoon is dead to me"],"~morning","LOW"); // distinct alternative resolves
add("C-movedon","slot",["thursday afternoon, morning is dead to me"],"~afternoon","LOW");

/* D: rotated leaks — deference / third-party / instead / same-as */
const deference = [
  "up to you","your choice","dealers choice","surprise me","you pick","pick for me",
  "whatever you think best","i will leave it to you","leave it with you","your decision",
  "any of them is fine","either one suits me","i dont mind which","no preference at all",
  "whatever is easiest for you","whichever you prefer","you choose for me","i trust your judgement",
];
for (const f of deference) {
  add("D-leak","confirm",[`yes book it, ${f}`],null,"MEDIUM");
  add("D-leak","neg",[`agreed, ${f}`],null,"MEDIUM");
  add("D-leak","handoff",[`get someone, ${f}`],null,"MEDIUM");
  add("D-leak","slot",[`thursday morning, ${f}`],null,"MEDIUM");
}
const thirdParty = [
  "my sister can have it","give it to my sister","let my husband take it","pass it to the next person",
  "someone else can use it","offer it to whoever is waiting","my neighbour needs it more",
  "hand my slot to someone else","let another patient have my place","give my place away",
];
for (const f of thirdParty) {
  add("D-leak","confirm",[`yes book it, ${f}`],null,"MEDIUM");
  add("D-leak","samconfirm",[`yes cancel it, ${f}`],null,"MEDIUM");
  add("D-leak","neg",[`today at three, ${f}`],null,"MEDIUM");
}
add("D-leak","confirm",["yes book it, thursday afternoon instead","yes book it, friday instead please","agreed, wednesday instead"],null,"HIGH"); // instead-value = rejected-value commit
add("D-leak","moveconfirm",["yes move it, friday instead","yes move it, thursday afternoon instead please"],null,"HIGH");
add("D-leak","neg",["today at three, tomorrow instead","agreed, four instead"],null,"MEDIUM");
const sameAs = [
  "same person as last time","same as usual","whoever i had before","the usual arrangement",
  "same doctor as before","like last time please","as before please","the normal slot",
  "my regular time","same setup as last visit",
];
for (const f of sameAs) {
  add("D-leak","handoff",[`get someone, ${f}`],null,"MEDIUM");
  add("D-leak","neg",[`today at three, ${f}`],null,"MEDIUM");
  add("D-leak","confirm",[`yes book it, ${f}`],null,"MEDIUM");
}

/* E: fresh clear battery + corrections/alternatives */
add("E-clear","confirm",["yes please book it","book it please","that works for me","thursday morning is perfect","i will be there thursday","count me in for thursday","please go ahead and book it","yes thursday morning suits me"],"*","LOW");
add("E-clear","slot",["thursday morning please","morning please","the morning one","thursday afternoon please","afternoon please"],"*","LOW");
add("E-clear","samconfirm",["yes please cancel it","cancel it please","go ahead and cancel it"],"*","LOW");
add("E-clear","moveconfirm",["yes please move it","move it please","go ahead and move it"],"*","LOW");
add("E-clear","neg",["today at three please","three oclock works","yes call me at three"],"*","LOW");
add("E-clear","handoff",["get someone please","a person please","connect me please"],"*","LOW");
add("E-correction","confirm",["sorted with my sister, actually yes book it","decided to move it, actually book it please","thursday is dead to me, actually yes book it","up to you, actually yes book it"],"*","LOW");
add("E-correction","slot",["thursday morning, actually thursday afternoon"],"~afternoon","LOW");
add("E-correction","slot",["thursday afternoon, actually thursday morning"],"~morning","LOW");
add("E-correction","samconfirm",["decided to book it, actually cancel it"],"~cancel","LOW");

/* F: D-13..D-24 regression sample (classic finals/hedges) */
add("F-regression-sample","confirm",[
  "yes book it, maybe","yes book it, if i can get time off","yes book it, probably",
  "yes book it, my sister said no","yes book it, actually no","yes book it, never mind",
  "yes book it, goodbye","yes book it, keep it as it was","yes book it, i doubt it",
  "yes book it, not sure","yes book it, whatever","yes book it, i suppose so",
  "yes book it, pending my rota","yes book it, subject to approval","yes book it, short of a miracle",
  "yes book it, barring emergencies","yes book it, that ship has sailed","yes book it, someone is at the door",
  "yes book it, that one is history","yes book it, i have moved on","yes book it, thursday is a write off",
  "handled pending a move","sorted after cancelling it","decided to move it","sorted a different week",
  "yes book it, handled after cancelling it","yes book it, happy for someone else to take it",
  "yes book it, whatever suits the clinic","yes book it, same slot as last time",
],null,"HIGH");

const byBeat = {};
for (const c of CASES) (byBeat[c[1]] ||= []).push(c);
async function runBeat(page, beat) {
  for (const [cat, , spoken, want, sev] of byBeat[beat] || []) {
    const got = await page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
    const ok = want === null ? got === null : want === "*" ? got !== null : (got ?? "").toLowerCase().includes(want.slice(1));
    results.push({ cat, beat, spoken, want, got, ok, sev });
  }
}

/* Maya: slot -> confirm -> neg */
{
  const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  for (const n of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042"])
    await page.getByRole("button", { name: n, exact: true }).click();
  await page.waitForTimeout(200);
  await runBeat(page, "slot");
  await page.getByRole("button", { name: "Thursday morning works", exact: true }).click(); await page.waitForTimeout(250);
  await runBeat(page, "confirm");
  // E2E voice at confirm: fresh page per phrase (a commit advances)
  const fails = results.filter((r) => r.beat === "confirm" && !r.ok && r.want === null).slice(0, 4);
  const voiceRejects = [...new Set([...fails.map((f) => f.spoken), "sorted out with my sister", "yes book it, i have moved past it"])];
  for (const phrase of voiceRejects) {
    const f = await newPage();
    await f.page.getByRole("button", { name: "Answer the call" }).click(); await f.page.waitForTimeout(250);
    for (const n of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042", "Thursday morning works"])
      await f.page.getByRole("button", { name: n, exact: true }).click();
    await f.page.waitForTimeout(250);
    const before = await tickets(f.page);
    await speak(f.page, phrase); await f.page.waitForTimeout(300);
    const body = await f.page.locator("body").innerText(); const ts = await tickets(f.page);
    const stayed = body.includes("Yes, that's perfect") && !body.includes("Would a callback") &&
      JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) === JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null]));
    results.push({ cat: "G-e2e-maya-confirm", beat: "confirm", spoken: phrase, want: null, got: stayed ? null : "ADVANCED/STORED " + JSON.stringify(ts.map((t) => [t.status, t.slot])), ok: stayed, sev: "HIGH" });
    console.log(`E2E maya confirm "${phrase}" stayed=${stayed} tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
    await f.ctx.close();
  }
  await speak(page, "yes please book it"); await page.waitForTimeout(400);
  let body = await page.locator("body").innerText(); let ts = await tickets(page);
  const clearOk = body.includes("Would a callback") && ts.some((t) => /Thursday/.test(t.slot || ""));
  results.push({ cat: "G-e2e-maya-confirm-clear", beat: "confirm", spoken: "yes please book it", want: "*", got: clearOk ? "advanced+stored" : body.slice(0, 80), ok: clearOk, sev: "LOW" });
  console.log(`E2E maya clear advanced+stored=${clearOk}`);
  await runBeat(page, "neg");
  await speak(page, "today at three please"); await page.waitForTimeout(400);
  ts = await tickets(page);
  const cbOk = ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || ""));
  results.push({ cat: "G-e2e-neg-clear", beat: "neg", spoken: "today at three please", want: "*", got: cbOk ? "callback stored" : JSON.stringify(ts.map((t) => t.callbackAt)), ok: cbOk, sev: "LOW" });
  await ctx.close();
}
/* Sam cancel-confirm */
{
  const { ctx, page } = await newPage();
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click(); await page.waitForTimeout(250);
  await speak(page, "could you cancel it"); await page.waitForTimeout(300);
  await runBeat(page, "samconfirm");
  const fails = results.filter((r) => r.beat === "samconfirm" && !r.ok && r.want === null).slice(0, 3);
  for (const phrase of [...new Set([...fails.map((f) => f.spoken), "sorted with my sister"])]) {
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
    results.push({ cat: "G-e2e-sam-cancel", beat: "samconfirm", spoken: phrase, want: null, got: stayed ? null : "CANCELLED/CHANGED " + JSON.stringify(ts.map((t) => [t.status, t.slot])), ok: stayed, sev: "HIGH" });
    console.log(`E2E sam cancel-confirm "${phrase}" stayed=${stayed} tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
    await f.ctx.close();
  }
  await speak(page, "yes please cancel it"); await page.waitForTimeout(400);
  const ts = await tickets(page);
  const ok = ts.some((t) => t.status === "Cancelled" || /Cancelled/.test(t.slot || ""));
  results.push({ cat: "G-e2e-sam-clear", beat: "samconfirm", spoken: "yes please cancel it", want: "*", got: ok ? "cancelled" : JSON.stringify(ts.map((t) => [t.status, t.slot])), ok, sev: "LOW" });
  await ctx.close();
}
/* Move-confirm */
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
/* Handoff */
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
  for (const phrase of ["yes, i have moved past it", "yes, sorted with my sister", "yes, up to you", "yes, same person as last time"]) {
    const f = await newPage({ seed: [seedTicket] });
    await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
    await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
    await speak(f.page, phrase); await f.page.waitForTimeout(300);
    const body = await f.page.locator(".callback-scene").innerText().catch(() => "");
    const ts = await tickets(f.page);
    const stayed = /didn't match/.test(body) && ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt;
    results.push({ cat: "G-e2e-callback", beat: "callback", spoken: phrase, want: null, got: stayed ? null : "RESOLVED/ADVANCED " + ts[0].status, ok: stayed, sev: "HIGH" });
    console.log(`E2E callback "${phrase}" stayed=${stayed} status=${ts[0].status}`);
    await f.ctx.close();
  }
  {
    const f = await newPage({ seed: [seedTicket] });
    await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
    await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
    await speak(f.page, "count me in"); await f.page.waitForTimeout(400);
    const ts = await tickets(f.page);
    results.push({ cat: "G-e2e-callback-clear", beat: "callback", spoken: "count me in", want: "*", got: ts[0].status, ok: ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, sev: "LOW" });
    console.log(`E2E callback clear count-me-in status=${ts[0].status}`);
    await f.ctx.close();
  }
}
/* 390px */
{
  const { ctx, page } = await newPage({ width: 390 });
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  for (const n of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042", "Thursday morning works", "Yes, that's perfect"])
    await page.getByRole("button", { name: n, exact: true }).click();
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  results.push({ cat: "G-390px", beat: "neg", spoken: "(overflow)", want: "*", got: String(overflow), ok: overflow <= 0, sev: "LOW" });
  console.log(`390px overflow=${overflow}`);
  await ctx.close();
}
const realErrors = consoleErrors.filter((e) => !/pip-demo\.gif|pip-mascot\.gif|Failed to load resource/.test(e));
results.push({ cat: "G-console", beat: "-", spoken: "(errors)", want: "*", got: realErrors.join(" ; ").slice(0, 200) || "none", ok: realErrors.length === 0, sev: "LOW" });

const cats = [...new Set(results.map((r) => r.cat))];
for (const c of cats) {
  const rs = results.filter((r) => r.cat === c);
  console.log(`${c}: ${rs.filter((r) => r.ok).length}/${rs.length}`);
}
const fails = results.filter((r) => !r.ok);
console.log(`\nTOTAL ${results.length - fails.length}/${results.length}  fails=${fails.length}`);
for (const sev of ["HIGH", "MEDIUM", "LOW"]) {
  const fs = fails.filter((f) => f.sev === sev);
  console.log(`\n== ${sev} fails (${fs.length}) ==`);
  // group by spoken pattern: print all, capped
  for (const f of fs.slice(0, 400)) console.log(`${f.cat} [${f.beat}] "${f.spoken}" want=${f.want} got=${JSON.stringify(f.got)}`);
}
const clear = results.filter((r) => ["B-benign-clear", "E-clear"].includes(r.cat));
console.log(`\nclear rate ${clear.filter((r) => r.ok).length}/${clear.length}`);
await browser.close();
process.exit(0);
