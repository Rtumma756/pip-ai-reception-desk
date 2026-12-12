// Phase 8 D-25 fix-round builder probe: postposed except
// qualifiers outside the D-24 set (apart/scratched/gone/off-the-
// list/off-the-table), clock-time referents, closure/done
// residuals (tie it up, talk soon, got to run, running late, that
// is a wrap, trailing hmm/um/er filler), one/a thing and one/a
// note leaks, and "confirm thursday please" clear must never
// commit the rejected value. Structural mechanisms: postposed
// exception/rejection qualifier after ANY referent (clock times
// included) clarifies at every beat incl. tagged callback/
// handoff, off-the-table/list as value predicate generally,
// distinct alternative still resolves; closure-up verbs generally
// (tie/board/nail it all up), closure/farewell/hurry done scale,
// trailing hesitation filler clarifies after affirmation/value;
// thing/note doubt class like problem/question. Includes every
// D-25 example from the independent D-24 re-QA, >=160 fresh
// doubt/withdrawal/keep/done finals across all beats (zero
// rejected commits), >=70 fresh leaks, >=140 fresh clear,
// corrections/alternatives, E2E (Sam "yes cancel it, that one
// apart" cancels nothing; Maya apart/tie-it-up/one-thing store
// nothing; clear speech completes), 390px, zero console errors.
// D-24/D-23 probes run separately on the same build. Headless,
// stubbed SpeechRecognition — no mic, real audio never claimed.
// External images are route-aborted. No Vercel calls (upload 429).
// Run: node scripts/verify-phase8-d25-fixround.mjs [baseUrl]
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
/* Every D-25 example from the independent D-24 re-QA (round 1 +
   round-2 characterisation), incl. MEDIUM leak and LOW clear. */
const qa = [
 ...N("confirm",["yes book it, that one apart","yes book it, thursday apart","yes book it, that slot apart","yes book it, that one scratched","yes book it, that one gone","yes book it, take that one off the list","yes book it, take thursday off the list","yes book it, the ten thirty aside","yes book it, ten thirty aside","yes book it, thursday off the table","yes book it, that one off the table",
   "yes book it, tie it up","yes book it, tie that up","yes book it, tie thursday up","yes book it, tie it all up","yes book it, wrap it all up",
   "yes book it, talk soon","yes book it, talk to you soon","yes book it, speak soon","yes book it, got to run","yes book it, running late","yes book it, that is a wrap","yes book it, a wrap","yes book it, wrap",
   "yes book it, hmm","yes book it, um","yes book it, er",
   "yes book it, one thing","yes book it, a thing","yes book it, another thing","yes book it, one last thing","yes book it, just one thing","yes book it, one note","yes book it, a note"]),
 ...N("slot",["thursday morning, that one apart","thursday morning, one thing","thursday morning, hmm"]),
 ...N("neg",["yes today at three, that one apart","today at three, tie it up","today at three, talk soon"]),
 ...N("samconfirm",["yes cancel it, that one apart","yes cancel it, friday off the table","yes cancel it, that one scratched","yes cancel it, one thing"]),
 ...N("moveconfirm",["yes move it, that one apart","yes move it, tie it up","yes move it, got to run"]),
 ...N("handoff",["yes get someone, that one off the table","yes get someone, that one apart","yes get someone, one note"]),
 ["confirm","confirm thursday please","*"],
];
/* Fresh doubt/withdrawal/keep/done finals, all beats (zero
   rejected commits): except qualifiers x referents, closure-up,
   farewell/hurry scale, hesitation filler. */
const exceptFresh = ["this slot scratched","the morning one gone","my appointment off the list","the booking off the table","thursday morning apart","friday gone","the ten thirty apart","ten thirty gone","nine fifteen aside","the nine fifteen scratched","thursday at ten thirty aside","that date gone","the first one scratched","this visit apart","the booking itself apart","that thing gone","patel apart","it apart","it scratched","that apart","those gone","the slot is gone","that one got scratched","that one is now off the table","that one off the cards","thursday not on the cards","that one off limits","thursday out of the question","that one deleted","the slot erased","that one void","thursday dead","that one history","that one shut","thursday closed","that one off","cross that one off the list","knock thursday off the list","put that one off the table","take the slot off the schedule","move that one apart","set that one apart","that one apart from the rest","that one scratched from the list","off the table","apart","scratched","gone","that one aside","that slot excluded","besides that one","without that slot","not that one","move it away","lock it up","wrapping up now","already settled","toss up"];
const closureFresh = ["tie it up","tie up that one","board it up","nail it up","nail it shut","seal it shut","tie it shut","bundle it up","lock it all up","bag it all up","zip it up","button it up","fold it up","close it up","shut it up"];
const doneFresh = ["talk soon","speak later","chat soon","catch you soon","see you around","bye for now","got to dash","have got to run","need to run","running behind","i am running late","in a rush","in a hurry","must be off","better be going","that is a wrap","wrap it all up","that is it","done for today","all over","goodbye","bye bye","catch you later","talk later","signing off","must dash","gotta run","that is all","hanging up","over and out","case closed","back to work","full stop","period","done and dusted","final answer","see you later","take care","heading home","wrapping up","away i go","show over","over to you","that is the lot"];
const fillerFresh = ["hmm","um","er","erm","uh","hmm um","umm"];
const doubt = [
 ...exceptFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...closureFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...doneFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...fillerFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...N("slot",["thursday afternoon, that slot apart","thursday morning, tie it up","thursday morning, talk soon","thursday morning, hmm","thursday morning, that one scratched"]),
 ...N("sam",["cancel it, that one apart","move it to thursday morning, tie it up","cancel it, talk soon","cancel it, one thing"]),
 ...N("samconfirm",["yes cancel it, that one gone","yes cancel it, tie it up","yes cancel it, running late","yes cancel it, hmm"]),
 ...N("moveconfirm",["yes move it, that one scratched","yes move it, talk soon","yes move it, that is a wrap","yes move it, um"]),
 ...N("neg",["today at three, that slot apart","today at three, got to run","agreed, one thing","agreed, hmm"]),
 ...N("neg2",["tomorrow at three, that one apart","tomorrow at three, tie it up","tomorrow at three, talk soon"]),
 ...N("handoff",["get someone, that option apart","get someone, tie it up","get someone, running late","get someone, er"]),
 ...N("intent",["i missed my appointment, that one apart","rebook, tie it up","i missed my appointment, talk soon"]),
 ...N("name",["maya patel, that one apart","maya patel, tie it up","maya patel, hmm"]),
 ...N("ref",["ends in two, that one apart","ends in two, tie it up"]),
 ...N("jintent",["first visit, that one apart","new patient, tie it up","first visit, talk soon"]),
 ...N("jname",["jordan lee, lee apart","jordan lee, tie it up"]),
 ...N("jslot",["thursday morning, that one apart","thursday morning, tie it up","thursday morning, talk soon"]),
 ...N("samintent",["i need to change my appointment, that one apart","reschedule, tie it up"]),
];
/* Fresh leaks: thing/note doubt + prior leak classes. */
const leakFinals = ["one thing","a thing","another thing","one last thing","just one thing","one more thing","a quick thing","small thing","thing","one note","a note","another note","one last note","just a note","quick note","small note","one more note","note","the thing is","one problem","a problem","one question","a question","problem","question","a quick question","one last question","give me time","give us time","give me a while","i need time","there is a but","there is a caveat","we will see","so far","give me a minute","cold feet","two minds","jury is out","up in the air","second guessing","wavering","maybe","perhaps","for now","at this stage","check with my boss","after work","except thursday","anything but thursday","so so","just okay","throw it away","that is all","goodbye","one detail","one point","subject to change","conditions apply","pending approval","to be confirmed","not final","provisional","knock on wood","time will tell"];
const leaks = [
 ...leakFinals.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...leakFinals.slice(0, 20).map((f) => ["slot", `thursday morning, ${f}`, null]),
 ...N("samconfirm",["yes cancel it, one thing","yes cancel it, one note","yes cancel it, one problem"]),
 ...N("moveconfirm",["yes move it, one thing","yes move it, a note"]),
 ...N("neg",["today at three, one thing","agreed, a note"]),
 ...N("handoff",["get someone, one thing","get someone, a note"]),
 ...N("intent",["rebook, one thing"]), ...N("jintent",["first visit, a note"]),
];
/* Fresh clear speech (expect commit; rate measured), incl.
   distinct-alternative except forms and reserve idioms. */
const clearAffirm = ["yes please","count me in","sign me up","all in","game on","thumbs up","spot on","bang on","locked in","lock it in","bag it","grab it","sign it off","pin it down","tie it down","lock it down","run with it","tremendous","first class","top notch","that works for me","perfect for me","happy with that","wrap it up","end of story","sure thing","no exception, book it","without exception book it","without a doubt book it","no problem book it","put me down","put me down for thursday morning","book me down for thursday","set thursday morning aside for me","set thursday morning apart for me","set it aside for me","set it apart for me","book it right away","bag thursday morning","grab thursday morning","take thursday morning","reserve thursday morning","pin thursday morning down","lock thursday morning down","book thursday morning please","book thursday afternoon please","confirm thursday please","confirm thursday morning please","confirm it please","please confirm","the morning one yes","thursday morning yes","um yes book it","hmm yes book it please"];
const clear = [
 ...S("confirm", clearAffirm),
 ...S("samconfirm",["yes cancel it","yes that is right","count me in","wrap it up","tremendous","that works for me","could you cancel it","all in","cancel it yes","sure thing"]),
 ...S("moveconfirm",["yes move it","yes that is right","count me in","wrap it up","tremendous","perfect for me","could you move it","all in","bag thursday morning","confirm thursday please"]),
 ...S("neg",["today at three","count me in","wrap it up","tremendous","all in","today at three if you can","thumbs up","spot on","yes please","lock it in","sure thing"]),
 ...S("neg2",["tomorrow at three","count me in","tremendous","all in","yes please"]),
 ...S("handoff",["get someone","yes get someone","speak to a person please","talk to a person please","speak to someone please","count me in","wrap it up","tremendous","all in","keep going please","yes please"]),
 ["slot","thursday morning, just not afternoon","Thursday morning works"],["slot","thursday morning, not afternoon","Thursday morning works"],
 ["slot","thursday afternoon, just not morning","Thursday afternoon"],["slot","thursday morning, afternoon aside","Thursday morning works"],
 ["slot","thursday morning, afternoon apart","Thursday morning works"],["slot","thursday morning, afternoon gone","Thursday morning works"],
 ["slot","thursday morning, afternoon off the table","Thursday morning works"],["slot","thursday morning, take afternoon off the list","Thursday morning works"],
 ["slot","thursday afternoon, morning scratched","Thursday afternoon"],["slot","thursday afternoon, morning aside","Thursday afternoon"],
 ["slot","thursday morning, exclude afternoon","Thursday morning works"],["slot","thursday morning, leave afternoon out","Thursday morning works"],
 ["slot","not thursday morning, thursday afternoon instead","Thursday afternoon"],
 ["slot","thursday morning but not afternoon","Thursday morning works"],["slot","besides thursday afternoon","Thursday afternoon"],
 ["slot","put me down for thursday morning","Thursday morning works"],["slot","set thursday morning aside for me","Thursday morning works"],
 ["slot","set thursday morning apart for me","Thursday morning works"],["slot","bag thursday morning","Thursday morning works"],
 ["slot","grab thursday afternoon","Thursday afternoon"],["slot","earlier if you have it","I need something sooner"],
 ["slot","thursday morning if you can","Thursday morning works"],["slot","pin thursday morning down","Thursday morning works"],
 ["slot","thursday morning first thing","Thursday morning works"],["slot","first thing thursday morning","Thursday morning works"],
 ["slot","um thursday morning","Thursday morning works"],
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
 ["confirm","that one apart, actually yes book it","*"],["confirm","that one scratched, actually book it","*"],
 ["confirm","one thing, actually yes book it","*"],["confirm","one note, actually yes book it","*"],
 ["confirm","talk soon, actually yes book it","*"],["confirm","tie it up, actually yes book it","*"],
 ["confirm","off the table, actually yes book it","*"],["confirm","hmm, actually yes book it","*"],
 ["confirm","that one aside, actually yes book it","*"],["confirm","move it away, actually book it","*"],
 ["confirm","wrapping up now, actually yes book it","*"],["confirm","one problem, actually yes book it","*"],
 ["samconfirm","that one apart, actually cancel it","Yes, cancel it"],["samconfirm","already settled, actually cancel it","Yes, cancel it"],
 ["moveconfirm","tie it up, actually move it","*"],["moveconfirm","back to work, actually move it","*"],
 ["slot","thursday morning no afternoon","Thursday afternoon"],["slot","not thursday morning, thursday afternoon instead","Thursday afternoon"],
 ["slot","book thursday afternoon, do not book thursday morning","Thursday afternoon"],["slot","scrap thursday morning, thursday afternoon","Thursday afternoon"],
 ["slot","that one apart, actually thursday morning","Thursday morning works"],["slot","move it away, actually thursday afternoon","Thursday afternoon"],
 ["sam","cancel it no move it to thursday morning","Move it to Thursday morning"],["sam","move it to thursday morning no cancel it","Cancel it, please"],
 ["handoff","get someone no keep going","No, let's keep going"],["neg","ten no three","~3:00"],
 ["ref","not 1042, 1043","It ends in 3 — 1043"],["confirm","book it, do not cancel it","*"],
 ["intent","i need to rebook, actually i missed my appointment","I missed my appointment"],
];
console.log(`battery: qa=${qa.length} doubt=${doubt.length} leaks=${leaks.length} clear=${clear.length} corr=${corr.length}`);
check("fresh doubt finals >= 160", doubt.length >= 160, String(doubt.length));
check("fresh leaks >= 70", leaks.length >= 70, String(leaks.length));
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
    await matrix(page, `${beat} D-25 QA`, byBeat(qa, beat));
    await matrix(page, `${beat} doubt/withdrawal-final`, byBeat(doubt, beat));
    await matrix(page, `${beat} leaks`, byBeat(leaks, beat));
    await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
    await matrix(page, `${beat} corrections`, byBeat(corr, beat));
    if (beat === "slot") {
      for (const phrase of ["Thursday morning, that one apart", "Thursday morning, tie it up", "Thursday morning, one thing"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
      }
      await speak(page, "Thursday morning, afternoon apart");
      await page.waitForTimeout(300);
      const body = await page.locator("body").innerText();
      check("voice distinct-alternative slot advances to confirm", body.includes("Yes, that's perfect"));
    } else if (beat === "confirm") {
      const before = await tickets(page);
      await speak(page, "yes book it, that one apart");
      await page.waitForTimeout(300);
      let body = await page.locator("body").innerText();
      let ts = await tickets(page);
      check("voice D-25 that-one-apart confirm stays on confirm beat",
        body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
      check("voice D-25 that-one-apart confirm: nothing stored/advanced",
        JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
        JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
      await speak(page, "yes book it, tie it up");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice tie-it-up confirm stays", body.includes("Yes, that's perfect") && /didn't match/.test(body));
      await speak(page, "confirm Thursday please");
      await page.waitForTimeout(400);
      body = await page.locator("body").innerText();
      check("voice confirm-Thursday confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
      ts = await tickets(page);
      check("voice clear flow stored Thursday 10:30 slot",
        ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["today at three, that one apart", "agreed, talk soon", "agreed, one thing"]) {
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
      await matrix(page, "thanks D-25 QA", byBeat(qa, "thanks"));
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
  await speak(page, "tomorrow at three, that one apart");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice neg2 that-one-apart stays + clarify", body.includes("Would a callback tomorrow at 3:00 p.m.") && /didn't match/.test(body));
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
  await speak(page, "cancel it, that one apart");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam that-one-apart stays, not cancelled",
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
  await speak(page, "yes cancel it, that one apart");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice D-25 cancel-confirm that-one-apart stays, not cancelled",
    body.includes("Yes, cancel it") && /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled") &&
    JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot])),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "yes cancel it, one thing");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm one-thing stays, not cancelled",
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
  await speak(page, "yes move it, tie it up");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice move-confirm tie-it-up stays + clarify", /didn't match/.test(body));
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
  await speak(page, "Thursday morning, that one apart");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan that-one-apart stays + clarify", /didn't match/.test(body));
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
  await speak(page, "yes get someone, that one off the table");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff off-the-table stays + clarify", /didn't match/.test(body));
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
  for (const phrase of ["yes, that one off the table", "yes, talk soon", "agreed, one thing", "yes, hmm"]) {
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
  for (const phrase of ["book Thursday, that one off the table", "agreed book Thursday, tie it up", "book Thursday, one thing"]) {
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
