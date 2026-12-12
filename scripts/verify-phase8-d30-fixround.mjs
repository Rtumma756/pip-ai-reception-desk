// Phase 8 D-30 fix-round builder probe: infinitive tails
// (participle + to move/book/cancel/shift/keep it) void the
// benign-participle exemption symmetrically for every action
// verb and affirm only the beat naming that action; every
// participle head (sorted included — it is a bare affirmation
// word in the inner rules, which is why its novel tails
// committed) takes the same tail grammar: after/once/following
// gerunds, already + participle + particle, for + the/my/next
// party, bare different/another + any noun, tails with trailing
// time phrases, and a yes-prefix never re-exempts a voiding
// tail; moved-on and write-off/lost-cause finals clarify like
// beyond/history/ship-sailed; rotated leaks (happy for someone
// else, whatever suits the clinic, open to giving it up, okay
// with <value> instead, same slot as last time) clarify at
// every beat; clear afternoon-works / would-like-that-
// appointment / move-my-appointment speech commits and
// novel-doubt corrections resolve to the clear final. Every
// D-30 example from independent D-29 re-QA at confirm/cancel/
// move + rotated beats, every participle x novel tails, several
// hundred fresh unseen phrasings, E2E (Maya D-30 confirm stores
// nothing; Sam sorted-after-moving cancels nothing; callback
// moved-on resolves nothing; clear speech completes), 390px,
// zero console errors. D-29/D-28/D-27/D-26/D-25 probes run
// separately. Headless, stubbed SpeechRecognition — no mic,
// real audio never claimed. External images are route-aborted.
// No Vercel calls (upload 429).
// Run: node scripts/verify-phase8-d30-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3131";
const results = [];
const consoleErrors = [];
function check(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
}
const browser = await chromium.launch();
async function newPage({ fixed = "2026-12-11T15:08:00Z", seed = null, width = 1280 } = {}) {
  const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
  await page.clock.install({ time: new Date(fixed) });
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
const match = (page, spoken) => page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
let clearTotal = 0, clearOk = 0;
async function matrix(page, label, cases, { clear = false } = {}) {
  for (const [spoken, want] of cases) {
    const got = await match(page, spoken);
    const ok = want === null ? got === null
      : want === "*" ? got !== null
      : want.startsWith("~") ? (got ?? "").includes(want.slice(1))
      : got === want;
    if (clear) { clearTotal++; if (ok) clearOk++; }
    check(`${label} "${spoken}" -> ${want}`, ok, `got ${JSON.stringify(got)}`);
  }
}
async function speak(page, phrase) {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  const mic = page.locator(".mic-btn").last();
  const label = await mic.innerText();
  if (/Listening/.test(label)) { await mic.click(); await page.waitForTimeout(150); }
  await mic.click();
  await page.waitForTimeout(450);
}
async function mayaToNegotiation(page) {
  await page.getByRole("button", { name: "Answer the call" }).click();
  for (const name of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042", "Thursday morning works", "Yes, that's perfect"])
    await page.getByRole("button", { name, exact: true }).click();
  await page.waitForTimeout(300);
}
const byBeat = (arr, beat) => arr.filter(([b]) => b === beat).map(([, s, w]) => [s, w ?? null]);

const N=(beat,arr)=>arr.map(s=>[beat,s,null]);
const S=(beat,arr)=>arr.map(s=>[beat,s,"*"]);
/* Every D-30 example from independent D-29 re-QA. */
const parts6=["decided","handled","settled","sorted","organised","taken care of"];
const qa=[
 ...parts6.map(p=>["confirm",`${p} to move it`,null]),
 ...parts6.flatMap(p=>[["samconfirm",`${p} to move it`,null],["samconfirm",`${p} to book it`,null]]),
 ...parts6.map(p=>["moveconfirm",`${p} to book it`,null]),
 ...["sorted after cancelling it","sorted after moving it","sorted already passed it on","sorted for the next patient","sorted a different clinic","sorted another doctor","sorted a different week","sorted another month","sorted through cancelling it tomorrow morning","sorted already moved it to friday afternoon"]
   .flatMap(s=>[["confirm",s,null],["samconfirm",s, s.includes("cancelling")?"*":null],["moveconfirm",s, (s.includes("moved it to")||s.includes("after moving"))?"*":null]]),
 ["samconfirm","sorted after booking it",null],
 ["confirm","yes book it, handled after cancelling it",null],
 ["confirm","yes book it, handled after moving it",null],
 ["confirm","yes book it, handled after booking it","*"],
 ["samconfirm","yes cancel it, sorted after moving it",null],
 ["samconfirm","yes cancel it, sorted after booking it",null],
 ["samconfirm","yes cancel it, sorted after cancelling it","*"],
 ["confirm","yes book it, i have moved on from that one",null],
 ["confirm","yes book it, we have moved on",null],
 ["confirm","yes book it, thursday is a write-off",null],
 ["moveconfirm","yes move it, i have moved on from that one",null],
 ["handoff","yes get someone, i have moved on from that one",null],
 ["neg","today at three, thursday is a write-off",null],
 ["neg","agreed, happy for someone else to take it",null],
 ["neg","agreed, whatever suits the clinic",null],
 ["samconfirm","yes cancel it, open to giving it up",null],
 ["moveconfirm","yes move it, okay with thursday afternoon instead",null],
 ["moveconfirm","yes move it, whatever suits the clinic",null],
 ["handoff","get someone, same slot as last time",null],
];
/* Every participle x novel tails x 3 beats: affirm only own beat. */
const parts=[...parts6,"confirmed","agreed","planned","completed","organized","finalised","arranged","scheduled","resolved"];
const tailClass=[
 // [tail, affirmBeat|null]
 ["to move it","moveconfirm"],["to book it","confirm"],["to cancel it","samconfirm"],
 ["to shift it","moveconfirm"],["to keep it","confirm"],["to reschedule it","moveconfirm"],
 ["to scrap it","samconfirm"],["to change it","moveconfirm"],["to reserve it","confirm"],
 ["after cancelling it","samconfirm"],["after moving it","moveconfirm"],["after booking it","confirm"],
 ["once cancelled","samconfirm"],["once moved","moveconfirm"],["once booked","confirm"],
 ["following cancellation","samconfirm"],["after shifting it","moveconfirm"],
 ["already passed it on",null],["already freed it up",null],["already handed it over",null],
 ["already given it away",null],["already let it go",null],
 ["for the next patient",null],["for the clinic",null],["for the doctor",null],
 ["for the following caller",null],["for my neighbour",null],["for friday",null],
 ["a different clinic",null],["another doctor",null],["a different week",null],
 ["another month",null],["a different dentist",null],["another surgery",null],
 ["other arrangements",null],["through cancelling it tomorrow morning","samconfirm"],
 ["through moving it next week","moveconfirm"],["by booking it today","confirm"],
 ["already moved it to friday afternoon","moveconfirm"],
 ["already cancelled it yesterday","samconfirm"],["already booked it for thursday","confirm"],
 ["pending a move",null],["pending cancellation",null],["subject to change",null],
 ["somehow else",null],["in some other way",null],["with someone else",null],
 ["to a different clinic",null],["to another doctor",null],["for someone different",null],
];
const tails=[];
for(const p of parts) for(const [t,aff] of tailClass)
  for(const beat of ["confirm","samconfirm","moveconfirm"])
    tails.push([beat,`${p} ${t}`,aff===beat?"*":null]);
/* Yes-prefixed tails: affirmation prefix never re-exempts. */
const yesTails=[];
for(const p of parts6) for(const [t,aff] of tailClass.slice(0,20)){
  yesTails.push(["confirm",`yes book it, ${p} ${t}`,aff==="confirm"?"*":null]);
  yesTails.push(["samconfirm",`yes cancel it, ${p} ${t}`,aff==="samconfirm"?"*":null]);
  yesTails.push(["moveconfirm",`yes move it, ${p} ${t}`,aff==="moveconfirm"?"*":null]);
}
/* Fresh moved-on / write-off family finals, rotated. */
const movedOn=["i have moved on from that one","we have moved on","i moved on","we moved on from it","i have moved on from thursday","moved on from that","i have now moved on","we have already moved on from this","he has moved on","they have moved on from that one"];
const writeOff=["thursday is a write-off","thursday is a write off","that one is a write off","that slot is a lost cause","morning is a dead loss","it is a write off","thursday a write off","write it off","that is a lost cause","wednesday is a non starter"];
const finals=[
 ...movedOn.flatMap(f=>[["confirm",`yes book it, ${f}`,null],["samconfirm",`yes cancel it, ${f}`,null],["moveconfirm",`yes move it, ${f}`,null],["handoff",`get someone, ${f}`,null]]),
 ...writeOff.flatMap(f=>[["confirm",`yes book it, ${f}`,null],["samconfirm",`yes cancel it, ${f}`,null],
   ["neg",`today at three, ${f}`, /morning is a dead loss|wednesday is a non starter/.test(f)?"*":null],
   ["slot",`thursday morning, ${f}`, /wednesday is a non starter/.test(f)?"*":null]]),
 ...N("slot",["thursday morning, i have moved on","thursday afternoon, we have moved on from that"]),
 ...N("neg",["agreed, i have moved on from that one","today at three, we have moved on"]),
 ...N("intent",["rebook, i have moved on from that one"]),
];
/* Fresh rotated leaks. */
const leakFrames=[
 "happy for someone else to take it","fine for the next patient","okay for another person",
 "glad for them to have it","open to giving it up","happy to hand it over","fine with passing it on",
 "willing to let it go","okay with thursday afternoon instead","fine with wednesday instead",
 "happy with tomorrow instead","whatever suits the clinic","whatever suits you","whatever works for the team",
 "whatever you decide","your call","same slot as last time","same time as last time",
 "same day as before","same appointment as usual","open for my sister to take it",
 "happy for the doctor to decide","content to give it up","ready to hand it over",
];
const leaks=[
 ...leakFrames.flatMap(f=>[["confirm",`yes book it, ${f}`,null],["neg",`agreed, ${f}`,null],["handoff",`get someone, ${f}`,null]]),
 ...leakFrames.slice(0,12).map(f=>["samconfirm",`yes cancel it, ${f}`,null]),
 ...leakFrames.slice(12).map(f=>["moveconfirm",`yes move it, ${f}`,null]),
 ...N("slot",["thursday morning, whatever suits the clinic","thursday morning, same slot as last time"]),
];
/* Fresh clear speech incl. affirming tails + LOW fixes. */
const clear=[
 ...S("confirm",["yes please","decided to book it","handled after booking it","sorted to keep it","agreed to book it","confirmed for thursday","settled on thursday","i would like that appointment","i want that slot","that one settled","sorted out","done deal","handled by booking it","yes book it, handled after booking it"]),
 ...S("samconfirm",["yes cancel it","decided to cancel it","sorted after cancelling it","handled through cancelling it tomorrow morning","yes cancel it, sorted after cancelling it","that cancellation is right"]),
 ...S("moveconfirm",["yes move it","decided to move it","sorted after moving it","move my appointment please","handled by moving it","already moved it to friday afternoon","sorted already moved it to friday afternoon"]),
 ...S("slot",["afternoon works","morning works","morning suits","thursday morning works","the afternoon slot please"]),
 ["slot","thursday afternoon, morning ship has sailed","Thursday afternoon"],
 ["slot","thursday morning, afternoon is a write off","Thursday morning works"],
 ["slot","thursday morning, afternoon moved on from that","Thursday morning works"],
 ...S("neg",["today at three","agreed","agreed, today at three","count me in","yes please"]),
 ...S("handoff",["get someone","connect me to a person","yes please"]),
 ...S("intent",["i missed my appointment","i need to rebook"]),
 ...S("name",["maya patel"]),
];
const corr=[
 ["confirm","that ship has sailed, actually yes book it","*"],
 ["confirm","someone at the door, actually yes book it","*"],
 ["confirm","that one is history, actually yes book it","*"],
 ["moveconfirm","handled pending a move, actually move it","*"],
 ["confirm","i have moved on from that one, actually yes book it","*"],
 ["confirm","thursday is a write off, actually yes book it","*"],
 ["confirm","sorted a different week, actually yes book it","*"],
 ["confirm","decided to move it, actually yes book it","*"],
 ["samconfirm","sorted after moving it, actually cancel it","Yes, cancel it"],
 ["handoff","same slot as last time, actually get someone","*"],
 ["neg","whatever suits the clinic, actually today at three","*"],
];

console.log(`battery: qa=${qa.length} tails=${tails.length} yesTails=${yesTails.length} finals=${finals.length} leaks=${leaks.length} clear=${clear.length} corr=${corr.length}`);
check("participle x novel tails >= 1000", tails.length >= 1000, String(tails.length));
check("fresh finals+leaks >= 150", finals.length + leaks.length >= 150, String(finals.length + leaks.length));
const ALL = [...qa, ...tails, ...yesTails, ...finals, ...leaks];
async function beatMatrix(page, beat) {
  await matrix(page, `${beat} D-30`, byBeat(ALL, beat));
  await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
  await matrix(page, `${beat} corrections`, byBeat(corr, beat));
}

/* ---- A: Maya intent/name/ref/slot/confirm/negotiation ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  const beatsA = [
    ["intent", "I missed my appointment"], ["name", "Maya Patel"],
    ["ref", "It ends in 2 — 1042"], ["slot", null], ["confirm", null], ["neg", null],
  ];
  for (const [beat, next] of beatsA) {
    await beatMatrix(page, beat);
    if (beat === "slot") {
      await speak(page, "sorted a different week");
      let body = await page.locator("body").innerText();
      check("voice slot sorted-different-week stays + clarify",
        body.includes("Thursday morning works") && /didn't match/.test(body));
      await speak(page, "afternoon works");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice slot afternoon-works advances to confirm (clear)", body.includes("Yes, that's perfect"));
      // back to a fresh confirm beat state is afternoon; continue below
    } else if (beat === "confirm") {
      const before = await tickets(page);
      for (const phrase of ["yes book it, i have moved on from that one", "yes book it, thursday is a write-off",
                            "yes book it, handled after cancelling it", "sorted a different week", "decided to move it"]) {
        await speak(page, phrase);
        await page.waitForTimeout(300);
        const body = await page.locator("body").innerText();
        const ts = await tickets(page);
        check(`voice D-30 confirm '${phrase}' stays, nothing stored`,
          body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback") &&
          JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
          JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
          JSON.stringify(ts.map((t) => [t.status, t.slot])));
      }
      await speak(page, "i would like that appointment");
      await page.waitForTimeout(400);
      const body = await page.locator("body").innerText();
      const ts = await tickets(page);
      check("voice clear would-like-that-appointment confirms to negotiation",
        body.includes("Would a callback today at 3:00 p.m."));
      check("voice clear flow stored Thursday slot", ts.some((t) => /Thursday/.test(t.slot || "")),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["agreed, happy for someone else to take it", "agreed, whatever suits the clinic",
                            "today at three, thursday is a write-off"]) {
        await speak(page, phrase);
        await page.waitForTimeout(300);
        const body = await page.locator("body").innerText();
        check(`voice neg '${phrase}' stays + clarify`,
          body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
      }
      let ts = await tickets(page);
      check("voice neg D-30: no callback/status change",
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map((t) => [t.status, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt])));
      await speak(page, "today at three works");
      await page.waitForTimeout(400);
      ts = await tickets(page);
      check("voice neg clear today-at-three stores callback",
        ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt, t.callbackSource])));
    } else if (next) {
      await page.getByRole("button", { name: next, exact: true }).click();
      await page.waitForTimeout(200);
    }
  }
  await ctx.close();
}
/* ---- B: Sam branch + cancel-confirm ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await beatMatrix(page, "samintent");
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.waitForTimeout(250);
  await beatMatrix(page, "sam");
  await speak(page, "could you cancel it");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice sam could-you-cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await beatMatrix(page, "samconfirm");
  const before = await tickets(page);
  for (const phrase of ["sorted after moving it", "decided to book it", "yes cancel it, i have moved on from that one"]) {
    await speak(page, phrase);
    await page.waitForTimeout(300);
    body = await page.locator("body").innerText();
    const ts = await tickets(page);
    check(`voice D-30 cancel-confirm '${phrase}' stays, not cancelled`,
      body.includes("Yes, cancel it") && /didn't match/.test(body) &&
      ts.every((t) => t.status !== "Cancelled") &&
      JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot])),
      JSON.stringify(ts.map((t) => [t.status, t.slot])));
  }
  await speak(page, "decided to cancel it");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("voice clear decided-to-cancel cancels",
    ts.some((t) => t.status === "Cancelled" || /Cancelled/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await ctx.close();
}
/* ---- C: move-confirm ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.getByRole("button", { name: "Move it to Thursday morning", exact: true }).click();
  await page.waitForTimeout(250);
  await beatMatrix(page, "moveconfirm");
  await speak(page, "yes move it, okay with thursday afternoon instead");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice move-confirm okay-with-instead stays + clarify", /didn't match/.test(body));
  await speak(page, "move my appointment please");
  await page.waitForTimeout(400);
  body = await page.locator("body").innerText();
  check("voice clear move-my-appointment advances", body.includes("Would a callback") || body.includes("Thank you"));
  await ctx.close();
}
/* ---- D: handoff ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click();
  await page.waitForTimeout(300);
  await beatMatrix(page, "handoff");
  await speak(page, "get someone, same slot as last time");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff same-slot-as-last-time stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- E: callback scene (seeded, stubbed voice) ---- */
const seedTicket = (over) => ({
  id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment",
  need: "Rebook missed appointment", preferred: "Thursday morning",
  slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked",
  status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z",
  callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)",
  callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call",
  callbackAgreedInCall: true, ...over,
});
{
  const { ctx, page } = await newPage({ seed: [seedTicket({})] });
  await page.locator(".ticket-item").first().click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: /Simulate callback call/ }).first().click();
  await page.waitForTimeout(400);
  for (const phrase of ["yes, i have moved on from that one", "yes, thursday is a write-off",
                        "agreed, sorted after cancelling it", "yes, same slot as last time"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback booked '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback booked D-30: still Scheduled, nothing stored", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "count me in");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked count-me-in confirms (clear)", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
/* ---- F: 390px + console + clear-commit rate ---- */
{
  const { ctx, page } = await newPage({ width: 390 });
  await mayaToNegotiation(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("390px zero overflow at negotiation", overflow <= 0, String(overflow));
  await ctx.close();
}
const realErrors = consoleErrors.filter((e) => !/pip-demo\.gif|pip-mascot\.gif|Failed to load resource/.test(e));
check("zero in-app console/page errors", realErrors.length === 0, realErrors.join(" ; ").slice(0, 300));
console.log(`clear speech committed ${clearOk}/${clearTotal} (${clearTotal ? Math.round((100 * clearOk) / clearTotal) : 0}%)`);
check("clear-commit rate >= 90%", clearTotal > 0 && clearOk / clearTotal >= 0.9, `${clearOk}/${clearTotal}`);
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
