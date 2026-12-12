// Phase 8 D-24 fix-round builder probe: except-pronoun/noun,
// away-verb and done-completion finals must never commit the
// rejected value. Structural mechanisms: exception marker + ANY
// referent (pronoun/demonstrative/noun phrase) clarifies, distinct
// alternative still resolves; away/aside particle deletes the
// affirmed value whatever the verb (move/slide/roll/carry/give/
// turn/take it away), closure-verb + object + up withdraws
// (lock/bag/seal it up), clear reserves preserved (put me down
// for, lock it in, bag Thursday morning, set value aside for me,
// book it right away, wrap it up); done/completion/farewell scale
// generally (wrapping up, away i go, back to work, show over,
// over to you, that is the lot, full stop, period), ambiguous
// already-settled and toss-up clarify; one/a problem and one/a
// question doubt leaks clarify; LOW wrong-chip fixes (i am new
// here -> new-patient chip, thanks so much -> great-thanks chip,
// morning-one-yes, cancel Friday, speak to a person). Includes
// every D-24 example from the independent D-23 re-QA, >=160 fresh
// doubt/withdrawal/keep/done finals across all beats (zero
// rejected commits), >=60 fresh leaks, >=140 fresh clear,
// corrections/alternatives, E2E ("yes book it, that one aside"
// stores/advances nothing, clear speech completes), 390px, zero
// console errors. D-23/D-22 probes run separately on the same
// build. Headless, stubbed SpeechRecognition — no mic, real
// audio never claimed. External images are route-aborted.
// Run: node scripts/verify-phase8-d24-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3130";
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
/* Every D-24 example from the independent D-23 re-QA (round 1 +
   round-2 characterisation), incl. MEDIUM leak and LOW clear. */
const qa = [
 ...N("confirm",["yes book it, that one aside","yes book it, that slot aside","yes book it, that option excluded","yes book it, with that one excluded","yes book it, besides that one","yes book it, that one out of it",
   "yes book it, roll it away","yes book it, give it away","yes book it, take it away","yes book it, lock it up","yes book it, bag it up","yes book it, seal it up",
   "yes book it, wrapping up now","yes book it, away i go","yes book it, back to work","yes book it, show over","yes book it, over to you","yes book it, that is the lot","yes book it, full stop","yes book it, period",
   "yes book it, wrapping things up","yes book it, back to it","yes book it, that is your lot","yes book it, over and done","yes book it, done and dusted","yes book it, final answer",
   "yes book it, toss up","yes book it, a toss up","yes book it, one problem","yes book it, a problem","yes book it, one question","yes book it, a question"]),
 ...N("slot",["thursday morning, that one aside","thursday morning, toss up","thursday morning, one problem"]),
 ...N("neg",["yes today at three, that one aside","today at three, slide it away","today at three, carry it away"]),
 ...N("name",["maya patel, patel aside"]),
 ...N("moveconfirm",["yes move it, turn it away","yes move it, that one aside","yes, already settled","yes, settled already","yes, it is settled","yes, all settled"]),
 ...N("samconfirm",["yes, already settled","yes, settled already","yes, it is settled","yes, all settled","yes cancel it, that one aside","yes cancel it, wrapping up now"]),
 ...N("handoff",["yes get someone, that one aside","yes get someone, move it away"]),
 ...["this one","that one","that slot","that time","that option","that choice","that visit","that appointment","that booking"].flatMap((r) =>
   N("confirm",[`yes book it, ${r} aside`,`yes book it, ${r} excluded`,`yes book it, ${r} excepted`,`yes book it, ${r} out of it`])),
 ...N("confirm",["yes book it, besides that one","yes book it, barring that one","yes book it, excluding that one","yes book it, without that one","yes book it, omit that one"]),
 ...["move","slide","roll","carry","give","turn","take"].flatMap((v) =>
   N("confirm",[`yes book it, ${v} it away`,`yes book it, ${v} that away`,`yes book it, ${v} thursday away`])),
 ["jintent","i am new here","I'm a new patient"],["thanks","thanks so much","Great, thanks so much"],
 ["confirm","the morning one yes","*"],["sam","cancel friday please","Cancel it, please"],
 ["handoff","speak to a person please","*"],
];
/* Fresh doubt/withdrawal/keep/done finals, all beats (zero
   rejected commits): except referents, away/up verbs, done scale. */
const exceptFresh = ["this slot aside","the early one aside","the morning one excluded","that thing aside","my appointment aside","the booking excluded","that day aside","this choice out of it","that visit left out","the slot ruled out","that one is out","that option is excluded","with this one aside","with the slot excluded","besides this slot","barring that option","excluding the morning one","without that slot","omit this one","leave that one out","leave the slot out","exclude that one","exclude the option","not that one","just not that slot","never that one","no that one","take that one out","count that one out","cross that one out","rule that one out","move that one aside","slide the slot aside","roll that option aside"];
const awayFresh = ["shift it away","drag it away","pull it away","haul it away","pass it away","hand it away","wheel it away","cart it away","back it away","move that one away","slide this away","carry the slot away","give thursday morning away","turn my appointment away","take the booking away","move away that one","take away the slot","give away that option","lock that up","bag the slot up","seal that one up","box it up","pack it up","close it up","shut it up","zip it up","fold it up","stash it up","lock up it","bag up that one"];
const doneFresh = ["wrapping up","wrapping it up","wrap things up","closing up","calling it a day","call it a day","off i go","out i go","i am away","i am gone","heading out","heading home","back to business","back to school","the show is over","over to them","over and out","done and done","that is my lot","end of discussion","end of conversation","that covers it","that settles it","enough said","say no more","see you later","catch you later","until next time","take care","all the best","peace out","curtains","lights out","mission complete","all complete","signing out","logging out","checking out","gotta run","must dash","home time","already settled","settled already","all settled","a toss up","toss up"];
const doubt = [
 ...exceptFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...awayFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...doneFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...N("slot",["thursday afternoon, that slot aside","thursday morning, move it away","thursday morning, lock it up","thursday morning, wrapping up now","thursday morning, back to work","thursday morning, full stop"]),
 ...N("sam",["cancel it, that one aside","move it to thursday morning, roll it away","cancel it, wrapping up now","cancel it, already settled"]),
 ...N("samconfirm",["yes cancel it, give it away","yes cancel it, bag it up","yes cancel it, show over","yes cancel it, period"]),
 ...N("moveconfirm",["yes move it, slide it away","yes move it, seal it up","yes move it, over to you","yes move it, that is the lot"]),
 ...N("neg",["today at three, that slot aside","today at three, take it away","agreed, wrapping up now","agreed, one problem"]),
 ...N("neg2",["tomorrow at three, that one aside","tomorrow at three, move it away","tomorrow at three, back to work"]),
 ...N("handoff",["get someone, that option excluded","get someone, carry it away","get someone, away i go"]),
 ...N("intent",["i missed my appointment, that one aside","rebook, move it away","i missed my appointment, wrapping up now"]),
 ...N("name",["maya patel, that one aside","maya patel, move it away"]),
 ...N("ref",["ends in two, that one aside","ends in two, move it away"]),
 ...N("jintent",["first visit, that one aside","new patient, move it away","first visit, wrapping up now"]),
 ...N("jname",["jordan lee, lee aside","jordan lee, move it away"]),
 ...N("jslot",["thursday morning, that one aside","thursday morning, take it away","thursday morning, period"]),
 ...N("samintent",["i need to change my appointment, that one aside","reschedule, move it away"]),
 ...N("confirm",["yes book it, that one is out","yes book it, haul that slot away","yes book it, zip it up","yes book it, heading home","yes book it, end of conversation","yes book it, catch you later","yes book it, without this option","yes book it, barring that slot"]),
];
/* Fresh leaks: problem/question doubt + prior leak classes. */
const leakFinals = ["one problem","a problem","one question","a question","a quick question","one last question","a small problem","the problem is","question for you","another problem","another question","a big problem","one more question","give me time","give us time","give me some time","give me a while","i need time","take my time","there is a but","there is a caveat","there is a snag","a big but","we will see","so far","give me a minute","cold feet","two minds","jury is out","up in the air","second guessing","wavering","maybe","perhaps","for now","at this stage","check with my boss","after work","except thursday","anything but thursday","so so","just okay","throw it away","that is all","goodbye"];
const leaks = [
 ...leakFinals.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...leakFinals.slice(0, 20).map((f) => ["slot", `thursday morning, ${f}`, null]),
 ...N("samconfirm",["yes cancel it, one problem","yes cancel it, a question","yes cancel it, give me time"]),
 ...N("moveconfirm",["yes move it, one question","yes move it, there is a but"]),
 ...N("neg",["today at three, one problem","agreed, a question"]),
 ...N("handoff",["get someone, one problem","get someone, a question"]),
 ...N("intent",["rebook, one problem"]), ...N("jintent",["first visit, a question"]),
];
/* Fresh clear speech (expect commit; rate measured), incl.
   distinct-alternative except forms and reserve idioms. */
const clearAffirm = ["yes please","count me in","sign me up","all in","game on","thumbs up","spot on","bang on","locked in","lock it in","bag it","grab it","sign it off","pin it down","lock it down","run with it","tremendous","first class","top notch","that works for me","perfect for me","happy with that","wrap it up","end of story","no exception, book it","without exception book it","without a doubt book it","no problem book it","put me down","put me down for thursday morning","book me down for thursday","set thursday morning aside for me","put thursday afternoon aside for me","set it aside for me","book it right away","bag thursday morning","grab thursday morning","take thursday morning","reserve thursday morning","pin thursday morning down","lock thursday morning down","book thursday morning please","book thursday afternoon please","the morning one yes","thursday morning yes"];
const clear = [
 ...S("confirm", clearAffirm),
 ...S("samconfirm",["yes cancel it","yes that is right","count me in","wrap it up","tremendous","that works for me","could you cancel it","all in","cancel it yes"]),
 ...S("moveconfirm",["yes move it","yes that is right","count me in","wrap it up","tremendous","perfect for me","could you move it","all in","bag thursday morning"]),
 ...S("neg",["today at three","count me in","wrap it up","tremendous","all in","today at three if you can","thumbs up","spot on","yes please","lock it in"]),
 ...S("neg2",["tomorrow at three","count me in","tremendous","all in","yes please"]),
 ...S("handoff",["get someone","yes get someone","speak to a person please","talk to a person please","speak to someone please","count me in","wrap it up","tremendous","all in","keep going please","yes please"]),
 ["slot","thursday morning, just not afternoon","Thursday morning works"],["slot","thursday morning, not afternoon","Thursday morning works"],
 ["slot","thursday afternoon, just not morning","Thursday afternoon"],["slot","thursday morning, afternoon aside","Thursday morning works"],
 ["slot","thursday afternoon, morning aside","Thursday afternoon"],["slot","thursday morning, exclude afternoon","Thursday morning works"],
 ["slot","thursday morning, leave afternoon out","Thursday morning works"],["slot","thursday afternoon, exclude morning","Thursday afternoon"],
 ["slot","not thursday morning, thursday afternoon instead","Thursday afternoon"],
 ["slot","thursday morning but not afternoon","Thursday morning works"],["slot","besides thursday afternoon","Thursday afternoon"],
 ["slot","put me down for thursday morning","Thursday morning works"],["slot","set thursday morning aside for me","Thursday morning works"],
 ["slot","bag thursday morning","Thursday morning works"],["slot","grab thursday afternoon","Thursday afternoon"],
 ["slot","earlier if you have it","I need something sooner"],["slot","thursday morning if you can","Thursday morning works"],
 ["slot","pin thursday morning down","Thursday morning works"],["slot","lock thursday morning down","Thursday morning works"],
 ["slot","book me down for thursday morning","Thursday morning works"],["slot","free up thursday morning","Thursday morning works"],
 ["slot","run with thursday morning","Thursday morning works"],["slot","sign off on thursday morning","Thursday morning works"],
 ...S("slot",["thursday morning works","thursday afternoon","something sooner please","earliest please","soonest please"]),
 ["sam","move it to thursday morning but not afternoon","Move it to Thursday morning"],["sam","could you cancel it","Cancel it, please"],
 ["sam","cancel friday please","Cancel it, please"],["sam","cancel my friday appointment","Cancel it, please"],
 ...S("intent",["i missed my appointment","i need to rebook","tremendous i missed my appointment","book me again please"]),
 ...S("name",["maya patel","its maya","tremendous maya patel","maya patel please"]),
 ["ref","ends in two but not three","It ends in 2 — 1042"],...S("ref",["ends in two","1042","tremendous ends in two"]),
 ["jintent","i am new here","I'm a new patient"],["jintent","I am a new patient","I'm a new patient"],["jintent","new patient please","I'm a new patient"],
 ["jintent","first visit please","*"],["jintent","book a first visit","*"],
 ...S("jintent",["another visit please","tremendous first visit"]),
 ...S("jname",["jordan lee","its jordan","tremendous jordan lee"]),
 ["jslot","thursday morning, just not afternoon","*"],["jslot","earlier if you have it","*"],
 ...S("jslot",["thursday morning works","book me down for thursday morning","free up thursday afternoon","bag thursday morning"]),
 ["thanks","thanks so much","Great, thanks so much"],["thanks","thank you so much","Great, thanks so much"],
 ["thanks","thank you","Thank you!"],["thanks","great thanks","Great, thanks so much"],
 ...S("samintent",["i need to change my appointment","i need to reschedule","tremendous change my appointment","change my appointment please","reschedule please","yes change my appointment","spot on change my appointment","all in change my appointment","count me in change my appointment","tremendous reschedule","sign it off change my appointment","wrap it up change my appointment"]),
];
/* Corrections / alternatives / superseded doubt: final wins. */
const corr = [
 ["confirm","that one aside, actually yes book it","*"],["confirm","move it away, actually book it","*"],
 ["confirm","wrapping up now, actually yes book it","*"],["confirm","one problem, actually yes book it","*"],
 ["confirm","a question, actually yes book it","*"],["confirm","full stop, actually yes book it","*"],
 ["confirm","lock it up, actually book it","*"],["confirm","already settled, actually yes book it","*"],
 ["confirm","toss up, actually yes book it","*"],["confirm","besides that one, actually yes book it","*"],
 ["samconfirm","already settled, actually cancel it","Yes, cancel it"],["samconfirm","that one aside, actually cancel it","Yes, cancel it"],
 ["moveconfirm","move it away, actually move it","*"],["moveconfirm","back to work, actually move it","*"],
 ["slot","thursday morning no afternoon","Thursday afternoon"],["slot","not thursday morning, thursday afternoon instead","Thursday afternoon"],
 ["slot","book thursday afternoon, do not book thursday morning","Thursday afternoon"],["slot","scrap thursday morning, thursday afternoon","Thursday afternoon"],
 ["slot","that one aside, actually thursday morning","Thursday morning works"],["slot","move it away, actually thursday afternoon","Thursday afternoon"],
 ["sam","cancel it no move it to thursday morning","Move it to Thursday morning"],["sam","move it to thursday morning no cancel it","Cancel it, please"],
 ["handoff","get someone no keep going","No, let's keep going"],["neg","ten no three","~3:00"],
 ["ref","not 1042, 1043","It ends in 3 — 1043"],["confirm","book it, do not cancel it","*"],
 ["intent","i need to rebook, actually i missed my appointment","I missed my appointment"],
];
console.log(`battery: qa=${qa.length} doubt=${doubt.length} leaks=${leaks.length} clear=${clear.length} corr=${corr.length}`);
check("fresh doubt finals >= 160", doubt.length >= 160, String(doubt.length));
check("fresh leaks >= 60", leaks.length >= 60, String(leaks.length));
check("fresh clear >= 140", clear.length >= 140, String(clear.length));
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
    await matrix(page, `${beat} D-24 QA`, byBeat(qa, beat));
    await matrix(page, `${beat} doubt/withdrawal-final`, byBeat(doubt, beat));
    await matrix(page, `${beat} leaks`, byBeat(leaks, beat));
    await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
    await matrix(page, `${beat} corrections`, byBeat(corr, beat));
    if (beat === "slot") {
      for (const phrase of ["Thursday morning, that one aside", "Thursday morning, move it away", "Thursday morning, wrapping up now"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
      }
      await speak(page, "Thursday morning, just not afternoon");
      await page.waitForTimeout(300);
      const body = await page.locator("body").innerText();
      check("voice distinct-alternative slot advances to confirm", body.includes("Yes, that's perfect"));
    } else if (beat === "confirm") {
      const before = await tickets(page);
      await speak(page, "yes book it, that one aside");
      await page.waitForTimeout(300);
      let body = await page.locator("body").innerText();
      let ts = await tickets(page);
      check("voice D-24 that-one-aside confirm stays on confirm beat",
        body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
      check("voice D-24 that-one-aside confirm: nothing stored/advanced",
        JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
        JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
      await speak(page, "yes book it, move it away");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice move-it-away confirm stays", body.includes("Yes, that's perfect") && /didn't match/.test(body));
      await speak(page, "book Thursday morning please");
      await page.waitForTimeout(400);
      body = await page.locator("body").innerText();
      check("voice book-Thursday-morning confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
      ts = await tickets(page);
      check("voice clear flow stored Thursday 10:30 slot",
        ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["today at three, that one aside", "agreed, slide it away", "agreed, one problem"]) {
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
      await matrix(page, "thanks D-24 QA", byBeat(qa, "thanks"));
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
  await speak(page, "tomorrow at three, that one aside");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice neg2 that-one-aside stays + clarify", body.includes("Would a callback tomorrow at 3:00 p.m.") && /didn't match/.test(body));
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
  await matrix(page, "sam D-24 QA", byBeat(qa, "sam"));
  await matrix(page, "sam doubt/withdrawal", byBeat(doubt, "sam"));
  await matrix(page, "sam leaks", byBeat(leaks, "sam"));
  await matrix(page, "sam clear", byBeat(clear, "sam"), { clear: true });
  await matrix(page, "sam corrections", byBeat(corr, "sam"));
  await speak(page, "cancel it, that one aside");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam that-one-aside stays, not cancelled",
    /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "could you cancel it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice sam could-you-cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await matrix(page, "samconfirm D-24 QA", byBeat(qa, "samconfirm"));
  await matrix(page, "samconfirm doubt/withdrawal", byBeat(doubt, "samconfirm"));
  await matrix(page, "samconfirm leaks", byBeat(leaks, "samconfirm"));
  await matrix(page, "samconfirm clear", byBeat(clear, "samconfirm"), { clear: true });
  await matrix(page, "samconfirm corrections", byBeat(corr, "samconfirm"));
  const before = await tickets(page);
  await speak(page, "yes, already settled");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice D-24 cancel-confirm already-settled stays, not cancelled",
    body.includes("Yes, cancel it") && /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled") &&
    JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot])),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "yes cancel it, that one aside");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm that-one-aside stays, not cancelled",
    body.includes("Yes, cancel it") && ts.every((t) => t.status !== "Cancelled"));
  await speak(page, "yes that is right");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("voice cancel-confirm that-is-right cancels (clear)",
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
  await matrix(page, "moveconfirm D-24 QA", byBeat(qa, "moveconfirm"));
  await matrix(page, "moveconfirm doubt/withdrawal", byBeat(doubt, "moveconfirm"));
  await matrix(page, "moveconfirm leaks", byBeat(leaks, "moveconfirm"));
  await matrix(page, "moveconfirm clear", byBeat(clear, "moveconfirm"), { clear: true });
  await matrix(page, "moveconfirm corrections", byBeat(corr, "moveconfirm"));
  await speak(page, "yes move it, turn it away");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice move-confirm turn-it-away stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- D: Jordan intent/name/slot ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jintent D-24 QA", byBeat(qa, "jintent"));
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
  await speak(page, "Thursday morning, that one aside");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan that-one-aside stays + clarify", /didn't match/.test(body));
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
  await matrix(page, "handoff D-24 QA", byBeat(qa, "handoff"));
  await matrix(page, "handoff doubt/withdrawal", byBeat(doubt, "handoff"));
  await matrix(page, "handoff leaks", byBeat(leaks, "handoff"));
  await matrix(page, "handoff clear", byBeat(clear, "handoff"), { clear: true });
  await matrix(page, "handoff corrections", byBeat(corr, "handoff"));
  await speak(page, "yes get someone, that one aside");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff that-one-aside stays + clarify", /didn't match/.test(body));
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
  for (const phrase of ["yes, that one aside", "yes, move it away", "agreed, wrapping up now", "tremendous, one problem"]) {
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
  for (const phrase of ["book Thursday, that one aside", "agreed book Thursday, move it away", "book Thursday, back it away"]) {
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
