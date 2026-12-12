// Phase 8 D-29 fix-round builder probe: beyond + any object,
// done-for-good / well-and-truly-done intensifier frames either
// order, value-noun subjects with over/through/done predicates,
// over/past/through + value + already, interruption subjects
// (next-patient-is-here, clinic-is-calling-me) must never commit
// the rejected value; benign-participle tails generalise by
// grammar (through/by/via/in-favour-of + any gerund, already +
// completed action, for + different person) and affirm only
// this beat's action, never the wrong one; negated connect/
// transfer/reserve frames clarify; time-qualified certainty,
// open/fine/happy change frames and keep-statives with day
// nouns leak no commit; clear part-slot/reserve-slot/
// cancellation-is-right speech commits. Every D-29 example from
// independent D-28 re-QA at confirm/cancel/move/other beats,
// several hundred fresh unseen phrasings, E2E (Maya beyond-me
// stores/advances nothing; Sam sorted-already-moved cancels
// nothing; callback beyond-me resolves nothing; clear speech
// completes), 390px, zero console errors. D-28/D-27/D-26/D-25
// probes run separately. Headless, stubbed SpeechRecognition —
// no mic, real audio never claimed. External images are
// route-aborted. No Vercel calls (upload 429).
// Run: node scripts/verify-phase8-d29-fixround.mjs [baseUrl]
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
const N = (beat, arr) => arr.map((s) => [beat, s, null]);
const S = (beat, arr) => arr.map((s) => [beat, s, "*"]);


/* Every D-29 example from independent D-28 re-QA. */
const d29Finals = ["that one beyond me","that one beyond us","that one beyond saving","that one done for good","that one well and truly done","thursday is over","that slot is through","over that slot already","past that slot already","my next patient is here","the clinic is calling me"];
const qa = [
 ...d29Finals.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...d29Finals.map((f) => ["samconfirm", `yes cancel it, ${f}`, null]),
 ...d29Finals.map((f) => ["moveconfirm", `yes move it, ${f}`, null]),
 ...N("slot",["thursday morning, that one beyond us","thursday morning, that one beyond saving","thursday morning, that one done for good","thursday morning, that slot is through"]),
 ...N("neg",["today at three, over that slot already","today at three, that one beyond me","agreed, the clinic is calling me"]),
 ...N("handoff",["yes get someone, that one beyond me","yes get someone, that one well and truly done","yes get someone, thursday is over","yes get someone, the clinic is calling me","do not connect me to a person"]),
];
/* Benign-participle tails: every participle x every QA tail,
   at confirm (all clarify), cancel-confirm (cancelling tails
   affirm, moving/third-party clarify), move-confirm
   (moving tails affirm, cancelling clarifies). */
const parts = ["decided","handled","settled","sorted","organised","taken care of"];
const qaTails = ["through cancelling","by shifting it","already moved it","already shifted it","for someone different"];
const tailQa = [
 ...parts.flatMap((p) => qaTails.map((t) => ["confirm", `yes book it, ${p} ${t}`, null])),
 ...parts.flatMap((p) => qaTails.map((t) => ["samconfirm", `yes cancel it, ${p} ${t}`, t === "through cancelling" ? "*" : null])),
 ...parts.flatMap((p) => qaTails.map((t) => ["moveconfirm", `yes move it, ${p} ${t}`, t === "through cancelling" || t === "for someone different" ? null : "*"])),
 ...parts.map((p) => ["confirm", `${p} through cancelling`, null]),
 ...parts.map((p) => ["samconfirm", `${p} by shifting it`, null]),
 ...parts.map((p) => ["moveconfirm", `${p} through cancelling`, null]),
];
/* Fresh beyond/done/through-over/interruption finals. */
const refs = ["that one","this slot","thursday","the booking","that option","ten thirty"];
const beyondFresh = refs.flatMap((r) => ["me","us","you","him","her","them","saving","help","repair","redemption","reach","scope","hope"].map((o) => `${r} beyond ${o}`));
const doneFresh = [
 ...refs.flatMap((r) => ["done for good","done forever","finished for good","gone for good","well and truly done","truly done","properly finished","done once and for all","really done"].map((d) => `${r} ${d}`)),
 ...["well and truly","truly","properly","really"].flatMap((i) => [`${i} done`,`${i} finished`,`that one ${i} done`]),
];
const subjectFresh = ["thursday","wednesday","morning","afternoon","that slot","this option","that one","it"].flatMap((r) =>
  ["is over","is through","is past","is done","is finished","over already","through already"].map((d) => `${r} ${d}`));
const overFresh = ["over","past","through"].flatMap((v) =>
  ["that slot","this option","the booking","thursday","that one"].flatMap((r) => [`${v} ${r} already`,`${v} ${r} now`]));
const interruptFresh = [
 ...["my","our","the"].flatMap((d) => ["next","other","following"].flatMap((n) =>
   ["patient","person","caller","visitor","client","customer"].flatMap((p) =>
     ["is here","has arrived","is waiting"].map((v) => `${d} ${n} ${p} ${v}`)))),
 ...["clinic","office","hospital","team","boss","manager","reception","work"].flatMap((o) =>
   [`the ${o} is calling me`,`the ${o} is ringing me`,`my ${o} is calling me`]),
 "no time to talk","no time to chat","next patient is here","other caller is waiting",
];
const doubt = [
 ...[...beyondFresh,...doneFresh,...subjectFresh,...overFresh,...interruptFresh].map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...interruptFresh.slice(0,24).map((f) => ["samconfirm", `yes cancel it, ${f}`, null]),
 ...beyondFresh.slice(0,18).map((f) => ["moveconfirm", `yes move it, ${f}`, null]),
 ...N("slot",["thursday morning, that one beyond help","thursday morning, my next client is here","thursday afternoon, the office is calling me","thursday morning, over that slot already"]),
 ...N("sam",["cancel it, that one beyond me","move it to thursday morning, the clinic is calling me","cancel it, my next patient is here"]),
 ...N("neg",["today at three, that one done for good","agreed, my other visitor has arrived"]),
 ...N("neg2",["tomorrow at three, that one beyond saving","tomorrow at three, thursday is over"]),
 ...N("handoff",["get someone, my next patient is here","get someone, that one done for good","yes get someone, over that slot already"]),
 ...N("intent",["i missed my appointment, that one beyond me","rebook, my next patient is here"]),
 ...N("name",["maya patel, the clinic is calling me"]),
 ...N("ref",["ends in two, that one beyond us"]),
 ...N("jintent",["first visit, that one done for good"]),
 ...N("jname",["jordan lee, my next caller is waiting"]),
 ...N("jslot",["thursday morning, that one beyond redemption","thursday morning, the team is calling me"]),
 ...N("samintent",["reschedule, my next patient is here","i need to change my appointment, that one beyond me"]),
 ...N("confirm",["yes book it, the doctor is here","yes book it, my taxi is waiting","yes book it, the clinic is calling","yes book it, that slot has gone","yes book it, good and done","yes book it, handled by quickly cancelling everything","yes book it, sorted already quickly moved it","yes book it, fine by me to cancel","yes book it, happy enough to move it","yes book it, my usual"]),
 ...N("samconfirm",["yes cancel it, handled by quickly booking it","yes cancel it, decided against moving it"]),
 ...N("handoff",["do not transfer my call to a person","never put me through to a person"]),
];
/* Fresh participle-tail attacks: prep + any gerund, already +
   completed action, for + different person — affirm only at
   the beat naming that action. */
const gerunds = ["cancelling","scrapping","moving","shifting","rescheduling","postponing","changing","pushing","booking","keeping"];
const affirmBeat = { cancelling:"samconfirm", scrapping:"samconfirm", moving:"moveconfirm", shifting:"moveconfirm",
  rescheduling:"moveconfirm", postponing:"moveconfirm", changing:"moveconfirm", pushing:"moveconfirm",
  booking:"confirm", keeping:"confirm" };
const tailFresh = [];
for (const p of parts) for (const prep of ["through","by","via","in favour of"]) for (const g of gerunds)
  for (const beat of ["confirm","samconfirm","moveconfirm"])
    tailFresh.push([beat, `${p} ${prep} ${g} it`, affirmBeat[g] === beat ? "*" : null]);
const alreadyParts = ["moved","shifted","cancelled","booked","kept","scrapped","postponed","rescheduled","changed"];
const alreadyBeat = { moved:"moveconfirm", shifted:"moveconfirm", cancelled:"samconfirm", booked:"confirm",
  kept:"confirm", scrapped:"samconfirm", postponed:"moveconfirm", rescheduled:"moveconfirm", changed:"moveconfirm" };
for (const p of parts) for (const a of alreadyParts)
  for (const beat of ["confirm","samconfirm","moveconfirm"])
    tailFresh.push([beat, `${p} already ${a} it`, alreadyBeat[a] === beat ? "*" : null]);
for (const p of parts) for (const t of ["for someone else","for someone other","for another person","for a different person","for him","for her","for them","for my sister","for my brother instead","against cancelling","instead","a different day","another time"])
  for (const beat of ["confirm","samconfirm","moveconfirm"])
    tailFresh.push([beat, `${p} ${t}`, null]);
/* Fresh leaks: time-qualified certainty, open/fine/happy
   change frames, keep-statives with day nouns. */
const leakFinals = [
 ...["sure","certain","confident","convinced"].flatMap((c) =>
   ["this week","this month","this year","right this second","right this moment","this second","this minute","that week","for this week","at this moment","for the moment","currently","today","right now"].map((t) => `${c} ${t}`)),
 ...["open","fine","okay","ok","happy","glad","willing","keen","ready"].flatMap((a) =>
   ["with cancelling","with moving it","to pushing it back","to a different day","with a different time","to another slot","about rescheduling","for another day","with shifting it","to cancel it","with postponing it"].map((t) => `${a} ${t}`)),
 "keep the regular","keep the usual","my routine slot","my usual thursday","the usual thursday","regular thursday please",
 "usual thursday","my regular thursday","the routine appointment","routine slot please","my customary slot","keep my routine",
 "the standard thursday","my normal thursday","regular morning please","usual afternoon",
];
const leaks = [
 ...leakFinals.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...leakFinals.slice(0,36).map((f) => ["slot", `thursday morning, ${f}`, null]),
 ...N("samconfirm",["yes cancel it, confident this week","yes cancel it, fine with moving it","yes cancel it, keep the regular"]),
 ...N("moveconfirm",["yes move it, sure right this second","yes move it, happy with a different time","yes move it, my routine slot"]),
 ...N("neg",["today at three, open to a different day","agreed, confident this week"]),
 ...N("handoff",["get someone, keep the regular","get someone, confident this week","regular thursday please"]),
 ...N("intent",["rebook, confident this week"]),...N("jintent",["first visit, sure this month"]),
];
/* Negated clear additions, every frame. */
const negated = [
 ...N("handoff",["do not connect me to a person","do not connect us to a human","never connect me to anyone","do not transfer me to someone","do not put me through","do not pass me to an agent","connect my sister to a person","connect her to a person","maybe connect me to a person","do not bring me a person"]),
 ...N("confirm",["do not reserve that slot for me","never reserve that for me","do not save that slot for me","i will not be there","not confident","not certain","that is not the one for me","thursday it is for my sister","reserve that for my sister"]),
 ...N("slot",["do not reserve the morning slot for me","morning for my sister please","the morning slot for her please"]),
 ...N("samconfirm",["do not cancel that appointment","never cancel it","that cancellation is not right"]),
 ...N("moveconfirm",["do not move it","never move that slot"]),
 ...N("neg",["do not add it today at three for my sister","today at three maybe"]),
];
/* Fresh clear speech. */
const clear = [
 ...S("confirm",["yes please","count me in","that one settled","handled by booking it","sorted through booking it","settled on thursday","yes book it beyond doubt","reserve that slot for me","reserve this appointment for me","that booking is right","confident","certain","thursday it is","that is the one for me","i will be there thursday"]),
 ...S("slot",["the morning slot please","morning slot please","morning for me please","thursday morning works","the afternoon slot please","afternoon for me please","morning please","the morning one please"]),
 ["slot","thursday morning, afternoon beyond me","Thursday morning works"],
  ["slot","thursday morning, afternoon done and dusted","Thursday morning works"],
  ["slot","thursday morning, afternoon is over","Thursday morning works"],
  ["slot","thursday afternoon, morning beyond saving","Thursday afternoon"],
  ["slot","not afternoon, morning","Thursday morning works"],
 ...S("samconfirm",["yes cancel it","yes that cancellation is right","that cancellation is right","please go ahead with the cancellation","handled by scrapping it","settled in favour of cancelling","handled through cancelling","sorted already cancelled it"]),
 ...S("moveconfirm",["yes move it","handled through rescheduling","settled in favour of moving","handled by postponing it","sorted already shifted it","that move is right","go ahead with the move"]),
 ...S("sam",["please cancel that appointment","handled by cancelling it","handled by moving it to thursday morning"]),
 ...S("neg",["today at three","count me in","yes please","lock it in"]),
 ...S("neg2",["tomorrow at three","count me in","yes please"]),
 ...S("handoff",["get someone","connect me to a person","put me through","speak to a person please","yes please"]),
 ...S("intent",["i missed my appointment","i need to rebook"]),
 ...S("name",["maya patel","its maya"]),
 ["ref","ends in two","It ends in 2 — 1042"],
 ...S("jintent",["new patient please","first visit please"]),
 ...S("jname",["jordan lee","its jordan"]),
 ...S("jslot",["thursday morning works","the morning slot please","morning for me please"]),
 ["thanks","thanks so much","Great, thanks so much"],["thanks","thank you","Thank you!"],
 ...S("samintent",["i need to change my appointment","reschedule please"]),
];
const corr = [
 ["confirm","that one in the bin, actually yes book it","*"],
 ["confirm","gotta fly, actually yes book it","*"],
 ["confirm","handled by scrapping it, actually yes book it","*"],
 ["confirm","eighty percent sure, actually yes book it","*"],
 ["confirm","that one beyond me, actually yes book it","*"],
 ["confirm","my next patient is here, actually yes book it","*"],
 ["confirm","confident this week, actually yes book it","*"],
 ["confirm","keep the regular, actually yes book it","*"],
 ["handoff","gotta dash, actually get someone","*"],
 ["handoff","that one beyond me, actually get someone","*"],
 ["samconfirm","sorted already moved it, actually cancel it","Yes, cancel it"],
 ["moveconfirm","handled through cancelling, actually move it","*"],
 ["slot","thursday morning no afternoon","Thursday afternoon"],
 ["sam","cancel it no move it to thursday morning","Move it to Thursday morning"],
 ["handoff","get someone no keep going","No, let's keep going"],
 ["neg","ten no three","~3:00"],
 ["ref","not 1042, 1043","It ends in 3 — 1043"],
];
console.log(`battery: qa=${qa.length} tailQa=${tailQa.length} doubt=${doubt.length} tailFresh=${tailFresh.length} leaks=${leaks.length} negated=${negated.length} clear=${clear.length} corr=${corr.length}`);
check("fresh doubt finals >= 300", doubt.length >= 300, String(doubt.length));
check("fresh participle tails >= 300", tailFresh.length >= 300, String(tailFresh.length));
check("fresh leaks >= 90", leaks.length >= 90, String(leaks.length));
check("fresh clear >= 60", clear.length >= 60, String(clear.length));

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
    await matrix(page, `${beat} D-29 QA`, byBeat(qa, beat));
    await matrix(page, `${beat} doubt/withdrawal-final`, byBeat(doubt, beat));
    await matrix(page, `${beat} leaks`, byBeat(leaks, beat));
    await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
    await matrix(page, `${beat} D-29 tails`, byBeat(tailQa, beat));
    await matrix(page, `${beat} fresh tails`, byBeat(tailFresh, beat));
    await matrix(page, `${beat} negated`, byBeat(negated, beat));
    await matrix(page, `${beat} corrections`, byBeat(corr, beat));
    if (beat === "slot") {
      for (const phrase of ["Thursday morning, that one beyond us", "Thursday morning, that one done for good", "Thursday morning, confident this week"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
      }
      await speak(page, "Thursday morning, afternoon beyond me");
      await page.waitForTimeout(300);
      const body = await page.locator("body").innerText();
      check("voice distinct-alternative slot advances to confirm", body.includes("Yes, that's perfect"));
    } else if (beat === "confirm") {
      const before = await tickets(page);
      await speak(page, "yes book it, that one beyond me");
      await page.waitForTimeout(300);
      let body = await page.locator("body").innerText();
      let ts = await tickets(page);
      check("voice D-29 beyond-me confirm stays on confirm beat",
        body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
      check("voice D-29 beyond-me confirm: nothing stored/advanced",
        JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
        JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
      await speak(page, "yes book it, my next patient is here");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice next-patient confirm stays", body.includes("Yes, that's perfect") && /didn't match/.test(body));
      await speak(page, "handled by booking it");
      await page.waitForTimeout(400);
      body = await page.locator("body").innerText();
      check("voice handled-by-booking confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
      ts = await tickets(page);
      check("voice clear flow stored Thursday 10:30 slot",
        ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["today at three, over that slot already", "agreed, the clinic is calling me", "agreed, fine with cancelling"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice neg '${phrase}' stays + clarify`,
          body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
      }
      let ts = await tickets(page);
      check("voice neg doubt: no callback/status change",
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map((t) => [t.status, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt])));
      await speak(page, "thumbs up");
      await page.waitForTimeout(400);
      ts = await tickets(page);
      check("voice neg clear thumbs-up stores today-3 callback",
        ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt, t.callbackSource])));
      await matrix(page, "thanks D-29 QA", byBeat(qa, "thanks"));
      await matrix(page, "thanks clear", byBeat(clear, "thanks"), { clear: true });
    } else if (next) {
      await page.getByRole("button", { name: next, exact: true }).click();
      await page.waitForTimeout(200);
    }
  }
  await ctx.close();
}
/* ---- B: negotiation, tomorrow offer ---- */
{
  const { ctx, page } = await newPage({ fixed: "2026-12-11T20:00:00Z" });
  await mayaToNegotiation(page);
  const body0 = await page.locator("body").innerText();
  check("neg2 offer is tomorrow 3pm", body0.includes("Would a callback tomorrow at 3:00 p.m."));
  await matrix(page, "neg2 doubt/withdrawal", byBeat(doubt, "neg2"));
  await matrix(page, "neg2 clear", byBeat(clear, "neg2"), { clear: true });
  await matrix(page, "neg2 D-29 tails", byBeat(tailQa, "neg2"));
  await matrix(page, "neg2 fresh tails", byBeat(tailFresh, "neg2"));
  await matrix(page, "neg2 negated", byBeat(negated, "neg2"));
  await speak(page, "tomorrow at three, that one beyond saving");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice neg2 beyond-saving stays + clarify", body.includes("Would a callback tomorrow at 3:00 p.m.") && /didn't match/.test(body));
  await speak(page, "sign me up");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("voice neg2 clear sign-me-up stores callback",
    ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")),
    JSON.stringify(ts.map((t) => [t.status, t.callbackAt, t.callbackSource])));
  await ctx.close();
}
/* ---- C: Sam branch + cancel-confirm + move-confirm ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "samintent doubt", byBeat(doubt, "samintent"));
  await matrix(page, "samintent clear", byBeat(clear, "samintent"), { clear: true });
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "sam D-29 QA", byBeat(qa, "sam"));
  await matrix(page, "sam doubt/withdrawal", byBeat(doubt, "sam"));
  await matrix(page, "sam leaks", byBeat(leaks, "sam"));
  await matrix(page, "sam clear", byBeat(clear, "sam"), { clear: true });
  await matrix(page, "sam negated", byBeat(negated, "sam"));
  await matrix(page, "sam corrections", byBeat(corr, "sam"));
  await speak(page, "handled by moving it");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam handled-by-moving-no-slot stays, not cancelled",
    /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "could you cancel it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice sam could-you-cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await matrix(page, "samconfirm D-29 QA", byBeat(qa, "samconfirm"));
  await matrix(page, "samconfirm doubt/withdrawal", byBeat(doubt, "samconfirm"));
  await matrix(page, "samconfirm leaks", byBeat(leaks, "samconfirm"));
  await matrix(page, "samconfirm clear", byBeat(clear, "samconfirm"), { clear: true });
  await matrix(page, "samconfirm D-29 tails", byBeat(tailQa, "samconfirm"));
  await matrix(page, "samconfirm fresh tails", byBeat(tailFresh, "samconfirm"));
  await matrix(page, "samconfirm negated", byBeat(negated, "samconfirm"));
  await matrix(page, "samconfirm corrections", byBeat(corr, "samconfirm"));
  const before = await tickets(page);
  await speak(page, "yes cancel it, sorted already moved it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice D-29 cancel-confirm sorted-already-moved stays, not cancelled",
    body.includes("Yes, cancel it") && /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled") &&
    JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot])),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "yes cancel it, handled by booking it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm handled-by-booking stays, not cancelled",
    body.includes("Yes, cancel it") && ts.every((t) => t.status !== "Cancelled"));
  await speak(page, "yes that cancellation is right");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("voice cancel-confirm cancellation-is-right cancels (clear)",
    ts.some((t) => t.status === "Cancelled" || /Cancelled/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await ctx.close();
}
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.getByRole("button", { name: "Move it to Thursday morning", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "moveconfirm D-29 QA", byBeat(qa, "moveconfirm"));
  await matrix(page, "moveconfirm doubt/withdrawal", byBeat(doubt, "moveconfirm"));
  await matrix(page, "moveconfirm leaks", byBeat(leaks, "moveconfirm"));
  await matrix(page, "moveconfirm clear", byBeat(clear, "moveconfirm"), { clear: true });
  await matrix(page, "moveconfirm D-29 tails", byBeat(tailQa, "moveconfirm"));
  await matrix(page, "moveconfirm fresh tails", byBeat(tailFresh, "moveconfirm"));
  await matrix(page, "moveconfirm negated", byBeat(negated, "moveconfirm"));
  await matrix(page, "moveconfirm corrections", byBeat(corr, "moveconfirm"));
  await speak(page, "yes move it, handled through cancelling");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice move-confirm through-cancelling stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- D: Jordan intent/name/slot ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jintent D-29 QA", byBeat(qa, "jintent"));
  await matrix(page, "jintent doubt/withdrawal", byBeat(doubt, "jintent"));
  await matrix(page, "jintent leaks", byBeat(leaks, "jintent"));
  await matrix(page, "jintent clear", byBeat(clear, "jintent"), { clear: true });
  await speak(page, "I am new here");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice jordan new-here advances to name (new-patient chip)", body.includes("Jordan Lee"));
  await matrix(page, "jname doubt", byBeat(doubt, "jname"));
  await matrix(page, "jname clear", byBeat(clear, "jname"), { clear: true });
  await page.getByRole("button", { name: "Jordan Lee", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jslot doubt/withdrawal", byBeat(doubt, "jslot"));
  await matrix(page, "jslot clear", byBeat(clear, "jslot"), { clear: true });
  await speak(page, "Thursday morning, that one beyond redemption");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan beyond-redemption stays + clarify", /didn't match/.test(body));
  await speak(page, "free up Thursday morning");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan free-up advances to confirm", body.includes("Yes, that's perfect"));
  await ctx.close();
}
/* ---- E: handoff ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click();
  await page.waitForTimeout(300);
  await matrix(page, "handoff D-29 QA", byBeat(qa, "handoff"));
  await matrix(page, "handoff doubt/withdrawal", byBeat(doubt, "handoff"));
  await matrix(page, "handoff leaks", byBeat(leaks, "handoff"));
  await matrix(page, "handoff clear", byBeat(clear, "handoff"), { clear: true });
  await matrix(page, "handoff D-29 tails", byBeat(tailQa, "handoff"));
  await matrix(page, "handoff fresh tails", byBeat(tailFresh, "handoff"));
  await matrix(page, "handoff negated", byBeat(negated, "handoff"));
  await matrix(page, "handoff corrections", byBeat(corr, "handoff"));
  await speak(page, "do not connect me to a person");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff do-not-connect stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- F: callback scenes (seeded, stubbed voice) ---- */
const seedTicket = (over) => ({
  id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment",
  need: "Rebook missed appointment", preferred: "Thursday morning",
  slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked",
  status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z",
  callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)",
  callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call",
  callbackAgreedInCall: true, ...over,
});
async function openCallback(page) {
  await page.locator(".ticket-item").first().click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: /Simulate callback call/ }).first().click();
  await page.waitForTimeout(400);
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({})] });
  await openCallback(page);
  for (const phrase of ["yes, that one beyond me", "yes, that one done for good", "agreed, sorted already moved it", "yes, confident this week"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback booked '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback booked doubt: still Scheduled", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "count me in");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked count-me-in confirms", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  for (const phrase of ["book Thursday, that one beyond me", "agreed book Thursday, that one done for good", "book Thursday, keep the regular"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback message '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback message doubt: still Scheduled, no booking", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "book me down for Thursday");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback message clear book-me-down commits", !!ts[0].callbackCompletedAt || ts[0].status !== "Scheduled" || /Thursday/.test(JSON.stringify(ts[0])),
    JSON.stringify([ts[0].status, ts[0].slot, ts[0].outcome]));
  await ctx.close();
}
/* ---- G: 390px + console + clear-commit rate ---- */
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
