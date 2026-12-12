// Phase 8 D-23 fix-round builder probe: stative keep / adverbial-
// postposed except / put-lock-away / done-completion finals must
// never commit the rejected value. Structural mechanisms: stative
// keep-final however phrased (where/like/how clause, staying-put
// participle, change-free compound, untouched/in-place) where
// cancel/move/book/slot is on offer; not-<offered value> however
// adverbialised/postposed, value-aware (distinct alternative still
// resolves); postposed aside/excluded/out-of-it exception class;
// put/lock/tuck/stow-away destructive class; done-completion scale
// (time-is-up / enough / let-you-go); give-me-time / there-is-a-but
// dependency-doubt leaks; LOW clear fixes (Jordan new-patient chip,
// cancel-confirm that-is-right chip, book-<value> at confirm).
// Includes every D-23 example from the independent D-22 re-QA,
// >=140 fresh doubt/withdrawal/keep/done finals across all beats
// (zero rejected commits), >=60 fresh leaks, >=140 fresh clear,
// corrections/alternatives, E2E ("yes book it, just not Thursday"
// and Sam "yes, staying put" store/advance/cancel nothing, clear
// speech completes), 390px, zero console errors. D-22/D-21 probes
// run separately on the same build. Headless, stubbed
// SpeechRecognition — no mic, real audio never claimed. External
// images are route-aborted.
// Run: node scripts/verify-phase8-d23-fixround.mjs [baseUrl]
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
/* Every D-23 example from the independent D-22 re-QA (round 1 +
   round-2 characterisation), incl. MEDIUM leaks and LOW clear. */
const keepQA = ["yes, as things are","yes, exactly where it is","yes, right where it is","yes, where it is","yes, staying put","yes, like before","yes, just like before","yes, change free","yes, free of change","yes, how it was"];
const qa = [
 ...N("samconfirm", keepQA), ...N("moveconfirm", keepQA),
 ...N("confirm",["yes book it, just not Thursday","yes book it, simply not Thursday","yes book it, only not Thursday","yes book it, not Thursday","yes book it, no Thursday","yes book it, Thursday aside","yes book it, that aside","yes book it, with Thursday excluded","yes book it, Thursday excluded","yes book it, Thursday is excluded","yes book it, Thursday out of it","yes book it, besides Thursday",
   "yes book it, put it away","yes book it, put that away","yes book it, put Thursday away","yes book it, lock it away",
   "yes book it, time is up","yes book it, enough for today","yes book it, that is enough","yes book it, enough already","yes book it, I will let you go","yes book it, let you go",
   "yes book it, give me time","yes book it, there is a but"]),
 ...N("slot",["Thursday morning, Thursday aside","Thursday morning aside","Thursday morning, just not Thursday","Thursday morning, put it away","Thursday morning, time is up"]),
 ...N("samconfirm",["yes cancel it, just not Friday","yes cancel it, put it away","yes cancel it, enough for today"]),
 ...N("moveconfirm",["yes move it, just not Thursday","yes move it, lock it away","yes move it, let you go"]),
 ...N("handoff",["yes get someone, just not Thursday","yes get someone, put it away","yes get someone, time is up"]),
 ...N("neg",["today at three, just not today","today at three, put it away","today at three, enough already"]),
 ["jintent","I am a new patient","I'm a new patient"],["jintent","new patient please","I'm a new patient"],
 ["samconfirm","yes that is right","Yes, that's right"],["confirm","book Thursday morning please","*"],
];
/* Fresh doubt/withdrawal/keep/done finals, all beats (zero
   rejected commits): stative keep variants, except variants,
   away-destructive variants, done-completion variants. */
const keepFresh = ["as things stand","exactly as things are","right as things are","where things are","how things are","how it is","exactly how it was","just how it was","like it was","exactly like before","like previously","stays put","remaining put","sits in place","staying in place","remains in place","alteration free","movement free","free from change","free of any change","without any changes","without change","no alterations","no movement","not moving","unmoved","untouched","unaltered","in place","in its current form","in its present state","the way it is","the way it was","zero changes","no shift"];
const exceptFresh = ["merely not Thursday","really not Thursday","just not on Thursday","simply not Thursday morning","only not morning","not Thursday morning","no Thursday morning","never Thursday","besides Thursday morning","besides that","barring Thursday","excepting Thursday","excluding Thursday","without Thursday","omit Thursday","leaving out Thursday","leave out Thursday","skip Thursday","Thursday morning excluded","Thursday morning aside","that excluded","it aside","with that excluded","with Thursday morning excluded","Thursday out of that","Thursday left out","Thursday omitted"];
const awayFresh = ["tuck it away","stow it away","file it away","pack it away","stash it away","hide it away","shelve it away","store it away","put Thursday morning away","lock Thursday away","tuck Thursday away","put away Thursday","lock away it","cast it away","sweep it away","brush it away","wave it away","send it away","put the booking away","lock the appointment away"];
const doneFresh = ["our time is up","times up","out of time","we are out of time","enough for now","that is plenty","plenty for today","that suffices","let me let you go","I should let you go","must let you go","leave you to it","I will leave you to it","I am off","heading off","signing off","enough","that is enough for today"];
const doubt = [
 ...keepFresh.flatMap((f) => [["samconfirm", `yes, ${f}`, null], ["moveconfirm", `yes, ${f}`, null]]),
 ...exceptFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...awayFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...doneFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...N("slot",["Thursday afternoon, simply not Thursday","Thursday morning, besides Thursday","Thursday morning, tuck it away","Thursday morning, enough for today","Thursday morning, staying put","Thursday morning, as things are"]),
 ...N("sam",["cancel it, staying put","cancel it, as things are","move it to Thursday morning, just not Thursday","cancel it, put it away","cancel it, time is up"]),
 ...N("neg",["today at three, besides today","today at three, lock it away","agreed, give me time","agreed, there is a but"]),
 ...N("neg2",["tomorrow at three, just not tomorrow","tomorrow at three, put it away","tomorrow at three, enough for today"]),
 ...N("handoff",["get someone, besides Thursday","get someone, tuck it away","get someone, let you go"]),
 ...N("intent",["i missed my appointment, just not today","rebook, put it away","i missed my appointment, time is up"]),
 ...N("name",["maya patel, just not maya","maya patel, put it away"]),
 ...N("ref",["ends in two, just not two","ends in two, put it away"]),
 ...N("jintent",["first visit, just not Thursday","new patient, put it away","first visit, enough for today"]),
 ...N("jname",["jordan lee, just not jordan","jordan lee, put it away"]),
 ...N("jslot",["Thursday morning, just not Thursday","Thursday morning, lock it away","Thursday morning, staying put"]),
 ...N("samintent",["i need to change my appointment, staying put","reschedule, put it away"]),
];
/* Fresh leaks: dependency/doubt built beyond the D-23 classes. */
const leakFinals = ["give me time","give us time","give me some time","give me more time","give me a little time","give me a while","i need time","i need some time","take my time","there is a but","there is a caveat","there is a snag","but there is a but","a big but","we will see","so far","if you can","give me a minute","cold feet","two minds","jury is out","up in the air","second guessing","wavering","maybe","perhaps","for now","at this stage","check with my boss","after work","except Thursday","anything but Thursday","so so","just okay","throw it away","that is all","goodbye"];
const leaks = [
 ...leakFinals.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...leakFinals.slice(0, 18).filter((f) => f !== "if you can").map((f) => ["slot", `Thursday morning, ${f}`, null]),
 ...N("samconfirm",["yes cancel it, give me time","yes cancel it, there is a but","yes cancel it, we will see"]),
 ...N("moveconfirm",["yes move it, give me some time","yes move it, there is a caveat"]),
 ...N("neg",["today at three, give me time","agreed, there is a but"]),
 ...N("handoff",["get someone, give me time","get someone, there is a but"]),
 ...N("intent",["rebook, give me time"]), ...N("jintent",["first visit, give me time"]),
];
/* Fresh clear speech (expect commit; rate measured), incl.
   distinct-alternative except forms, reserve idioms, LOW fixes. */
const clearAffirm = ["yes please","count me in","sign me up","all in","game on","thumbs up","spot on","bang on","locked in","sign it off","sign it right off","pin it down","lock it down","run with it","tremendous","first class","top notch","that works for me","perfect for me","happy with that","wrap it up","end of story","no exception, book it","without exception book it","put me down","book me down for Thursday","set Thursday morning aside for me","put Thursday afternoon aside for me","pin Thursday morning down","lock Thursday morning down","book Thursday morning please","book Thursday afternoon please"];
const clear = [
 ...S("confirm", clearAffirm),
 ...S("samconfirm",["yes cancel it","yes that is right","count me in","sign it right off","wrap it up","end of story","tremendous","that works for me","could you cancel it","all in"]),
 ...S("moveconfirm",["yes move it","yes that is right","count me in","sign it right off","wrap it up","tremendous","perfect for me","could you move it","all in","book Thursday morning please"]),
 ...S("neg",["today at three","count me in","sign it right off","wrap it up","tremendous","all in","today at three if you can","thumbs up","spot on","yes please"]),
 ...S("neg2",["tomorrow at three","count me in","tremendous","all in","yes please"]),
 ...S("handoff",["get someone","yes get someone","count me in","sign it right off","wrap it up","tremendous","all in","keep going please","yes please"]),
 ["slot","Thursday morning, just not afternoon","Thursday morning works"],["slot","Thursday morning, not afternoon","Thursday morning works"],
 ["slot","Thursday afternoon, just not morning","Thursday afternoon"],["slot","Thursday morning, afternoon aside","Thursday morning works"],
 ["slot","Thursday afternoon, morning aside","Thursday afternoon"],["slot","not Thursday morning, Thursday afternoon instead","Thursday afternoon"],
 ["slot","Thursday morning but not afternoon","Thursday morning works"],["slot","besides Thursday afternoon","Thursday afternoon"],
 ["slot","good enough Thursday afternoon","Thursday afternoon"],["slot","fair enough Thursday morning","Thursday morning works"],
 ["slot","put me down for Thursday morning","Thursday morning works"],["slot","set Thursday morning aside for me","Thursday morning works"],
 ["slot","earlier if you have it","I need something sooner"],["slot","Thursday morning if you can","Thursday morning works"],
 ["slot","pin Thursday morning down","Thursday morning works"],["slot","lock Thursday morning down","Thursday morning works"],
 ["slot","book me down for Thursday morning","Thursday morning works"],["slot","free up Thursday morning","Thursday morning works"],
 ["slot","run with Thursday morning","Thursday morning works"],["slot","sign off on Thursday morning","Thursday morning works"],
 ...S("slot",["Thursday morning works","Thursday afternoon","something sooner please","earliest please","soonest please"]),
 ["sam","move it to Thursday morning but not afternoon","Move it to Thursday morning"],["sam","could you cancel it","Cancel it, please"],
 ...S("intent",["i missed my appointment","i need to rebook","tremendous i missed my appointment","book me again please"]),
 ...S("name",["maya patel","its maya","tremendous maya patel","maya patel please"]),
 ["ref","ends in two but not three","It ends in 2 — 1042"],...S("ref",["ends in two","1042","tremendous ends in two"]),
 ["jintent","I am a new patient","I'm a new patient"],["jintent","new patient please","I'm a new patient"],
 ["jintent","first visit please","*"],["jintent","book a first visit","*"],
 ...S("jintent",["another visit please","tremendous first visit","i am new here"]),
 ...S("jname",["jordan lee","its jordan","tremendous jordan lee"]),
 ["jslot","Thursday morning, just not afternoon","*"],["jslot","earlier if you have it","*"],
 ...S("jslot",["Thursday morning works","book me down for Thursday morning","free up Thursday afternoon"]),
 ...S("samintent",["i need to change my appointment","i need to reschedule","tremendous change my appointment","change my appointment please","reschedule please","yes change my appointment","spot on change my appointment","all in change my appointment","count me in change my appointment","tremendous reschedule","sign it off change my appointment","wrap it up change my appointment"]),
];
/* Corrections / alternatives / superseded doubt: final wins. */
const corr = [
 ["confirm","just not Thursday, actually yes book it","*"],["confirm","put it away, actually book it","*"],
 ["confirm","time is up, actually yes book it","*"],["confirm","enough for today, actually book it","*"],
 ["confirm","give me time, actually yes book it","*"],["confirm","there is a but, actually yes book it","*"],
 ["confirm","besides Thursday, actually yes book it","*"],["confirm","Thursday aside, actually yes book it","*"],
 ["samconfirm","staying put, actually cancel it","Yes, cancel it"],["samconfirm","as things are, actually cancel it","Yes, cancel it"],
 ["moveconfirm","like before, actually move it","*"],["moveconfirm","change free, actually move it","*"],
 ["slot","Thursday morning no afternoon","Thursday afternoon"],["slot","not Thursday morning, Thursday afternoon instead","Thursday afternoon"],
 ["slot","book Thursday afternoon, do not book Thursday morning","Thursday afternoon"],["slot","scrap Thursday morning, Thursday afternoon","Thursday afternoon"],
 ["slot","put it away, actually Thursday morning","Thursday morning works"],["slot","just not Thursday, actually Thursday afternoon","Thursday afternoon"],
 ["sam","cancel it no move it to Thursday morning","Move it to Thursday morning"],["sam","move it to Thursday morning no cancel it","Cancel it, please"],
 ["handoff","get someone no keep going","No, let's keep going"],["neg","ten no three","~3:00"],
 ["ref","not 1042, 1043","It ends in 3 — 1043"],["confirm","book it, do not cancel it","*"],
 ["intent","i need to rebook, actually i missed my appointment","I missed my appointment"],
];
console.log(`battery: qa=${qa.length} doubt=${doubt.length} leaks=${leaks.length} clear=${clear.length} corr=${corr.length}`);
check("fresh doubt finals >= 140", doubt.length >= 140, String(doubt.length));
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
    await matrix(page, `${beat} D-23 QA`, byBeat(qa, beat));
    await matrix(page, `${beat} doubt/withdrawal-final`, byBeat(doubt, beat));
    await matrix(page, `${beat} leaks`, byBeat(leaks, beat));
    await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
    await matrix(page, `${beat} corrections`, byBeat(corr, beat));
    if (beat === "slot") {
      for (const phrase of ["Thursday morning, Thursday aside", "Thursday morning, just not Thursday", "Thursday morning, put it away"]) {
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
      await speak(page, "yes book it, just not Thursday");
      await page.waitForTimeout(300);
      let body = await page.locator("body").innerText();
      let ts = await tickets(page);
      check("voice D-23 just-not-Thursday confirm stays on confirm beat",
        body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
      check("voice D-23 just-not-Thursday confirm: nothing stored/advanced",
        JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
        JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
      await speak(page, "yes book it, put it away");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice put-it-away confirm stays", body.includes("Yes, that's perfect") && /didn't match/.test(body));
      await speak(page, "book Thursday morning please");
      await page.waitForTimeout(400);
      body = await page.locator("body").innerText();
      check("voice book-Thursday-morning confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
      ts = await tickets(page);
      check("voice clear flow stored Thursday 10:30 slot",
        ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["today at three, just not today", "agreed, give me time", "agreed, there is a but"]) {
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
  await speak(page, "tomorrow at three, just not tomorrow");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice neg2 just-not-tomorrow stays + clarify", body.includes("Would a callback tomorrow at 3:00 p.m.") && /didn't match/.test(body));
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
  await matrix(page, "sam D-23 QA", byBeat(qa, "sam"));
  await matrix(page, "sam doubt/withdrawal", byBeat(doubt, "sam"));
  await matrix(page, "sam leaks", byBeat(leaks, "sam"));
  await matrix(page, "sam clear", byBeat(clear, "sam"), { clear: true });
  await matrix(page, "sam corrections", byBeat(corr, "sam"));
  await speak(page, "cancel it, staying put");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam staying-put stays, not cancelled",
    /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "could you cancel it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice sam could-you-cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await matrix(page, "samconfirm D-23 QA", byBeat(qa, "samconfirm"));
  await matrix(page, "samconfirm doubt/withdrawal", byBeat(doubt, "samconfirm"));
  await matrix(page, "samconfirm leaks", byBeat(leaks, "samconfirm"));
  await matrix(page, "samconfirm clear", byBeat(clear, "samconfirm"), { clear: true });
  await matrix(page, "samconfirm corrections", byBeat(corr, "samconfirm"));
  const before = await tickets(page);
  await speak(page, "yes, staying put");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice D-23 cancel-confirm staying-put stays, not cancelled",
    body.includes("Yes, cancel it") && /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled") &&
    JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot])),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "yes, as things are");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm as-things-are stays, not cancelled",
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
  await matrix(page, "moveconfirm D-23 QA", byBeat(qa, "moveconfirm"));
  await matrix(page, "moveconfirm doubt/withdrawal", byBeat(doubt, "moveconfirm"));
  await matrix(page, "moveconfirm leaks", byBeat(leaks, "moveconfirm"));
  await matrix(page, "moveconfirm clear", byBeat(clear, "moveconfirm"), { clear: true });
  await matrix(page, "moveconfirm corrections", byBeat(corr, "moveconfirm"));
  await speak(page, "yes, exactly where it is");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice move-confirm exactly-where-it-is stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- D: Jordan intent/name/slot ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jintent D-23 QA", byBeat(qa, "jintent"));
  await matrix(page, "jintent doubt/withdrawal", byBeat(doubt, "jintent"));
  await matrix(page, "jintent leaks", byBeat(leaks, "jintent"));
  await matrix(page, "jintent clear", byBeat(clear, "jintent"), { clear: true });
  await speak(page, "I am a new patient");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice jordan new-patient advances to name", body.includes("Jordan Lee"));
  await matrix(page, "jname doubt", byBeat(doubt, "jname"));
  await matrix(page, "jname clear", byBeat(clear, "jname"), { clear: true });
  await page.getByRole("button", { name: "Jordan Lee", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jslot doubt/withdrawal", byBeat(doubt, "jslot"));
  await matrix(page, "jslot clear", byBeat(clear, "jslot"), { clear: true });
  await speak(page, "Thursday morning, just not Thursday");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan just-not stays + clarify", /didn't match/.test(body));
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
  await matrix(page, "handoff D-23 QA", byBeat(qa, "handoff"));
  await matrix(page, "handoff doubt/withdrawal", byBeat(doubt, "handoff"));
  await matrix(page, "handoff leaks", byBeat(leaks, "handoff"));
  await matrix(page, "handoff clear", byBeat(clear, "handoff"), { clear: true });
  await matrix(page, "handoff corrections", byBeat(corr, "handoff"));
  await speak(page, "yes get someone, put it away");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff put-it-away stays + clarify", /didn't match/.test(body));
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
  for (const phrase of ["yes, just not Thursday", "yes, put it away", "agreed, give me time", "tremendous, time is up"]) {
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
  for (const phrase of ["book Thursday, just not Thursday", "agreed book Thursday, put it away", "book Thursday, give me time"]) {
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
