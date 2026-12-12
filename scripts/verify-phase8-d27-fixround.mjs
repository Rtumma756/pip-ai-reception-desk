// Phase 8 D-27 fix-round builder probe: possessive out/off frames
// (out of my diary, off your calendar), intensified gone/done
// (gone for good/completely, done with/for, over and done with),
// beyond/absent-from frames, bare put aside, hurry have-to-run/go
// must never commit the rejected value; quite-sure / open-to-
// change leaks clarify; clear participles (settled/included/
// listed/approved/decided/finalised/organised/planned/handled/
// completed) after a referent commit. Mechanisms by class:
// determiner-general out/off/not-on/beyond/absent-from frames,
// intensified gone/done predicates, have-to-<hurry verb> done
// scale, qualified-certainty/open-to-change hedge class, expanded
// clear-participle exemptions + benign lexicon. Every D-27
// example from independent D-26 re-QA, >=220 fresh doubt/
// withdrawal/keep/done finals all beats (zero rejected commits),
// >=90 fresh leaks, >=170 fresh clear, corrections/alternatives,
// E2E (Maya "yes book it, that one gone for good" stores/advances
// nothing; Sam off-my-calendar cancels nothing; clear speech
// completes), 390px, zero console errors. D-26/D-25 probes run
// separately. Headless,
// stubbed SpeechRecognition — no mic, real audio never claimed.
// External images are route-aborted. No Vercel calls (upload 429).
// Run: node scripts/verify-phase8-d27-fixround.mjs [baseUrl]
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

/* Every D-27 example from the independent D-26 re-QA. */
const d27Finals = ["that one out of my diary","that one off my calendar","that one out of your book","that one off your diary","that one out of my calendar","that one out of our diary","that one absent from my calendar","that one gone for good","that one gone completely","that one done with","that one done for","that one over and done with","i am done with that one","that one beyond the calendar","that one beyond my calendar","that one absent from the list","that one put aside","have to run","have to go","quite sure","open to change","as before please"];
const qa = [
 ...d27Finals.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...d27Finals.map((f) => ["samconfirm", `yes cancel it, ${f}`, null]),
 ...N("slot",["thursday morning, that one out of my diary","thursday morning, that one gone for good","thursday morning, have to run","thursday morning, quite sure","thursday morning, open to change"]),
 ...N("neg",["yes today at three, that one gone for good","today at three, have to go","today at three, quite sure"]),
 ...N("moveconfirm",["yes move it, that one off your diary","yes move it, done with","yes move it, open to change"]),
 ...N("handoff",["yes get someone, that one beyond the calendar","yes get someone, have to run","yes get someone, quite sure"]),
 ["confirm","yes book it, that one settled","*"],["confirm","yes book it, that one included","*"],
 ["confirm","that one decided","*"],["slot","the morning one please","Thursday morning works"],
];
/* Fresh doubt/withdrawal/keep/done finals, all beats. */
const dets = ["my","your","our","the","a","an","this","that"];
const nouns = ["diary","calendar","book","list","roster","schedule","agenda","board"];
const refs = ["that one","this slot","thursday","the booking","that option","ten thirty"];
const frameFresh = [
 ...dets.flatMap((d,i) => nouns.map((n,j) => `${refs[(i+j)%refs.length]} ${(i+j)%2 ? "off" : "out of"} ${d} ${n}`)),
 ...dets.flatMap((d) => [`that one beyond ${d} calendar`,`that one absent from ${d} list`,`that one missing from ${d} diary`,`that one not on ${d} roster`]),
 ...["my","your","our","the"].flatMap((d) => [`thursday not in ${d} diary`,`that slot no longer on ${d} schedule`,`that one outside ${d} calendar`,`that one gone from ${d} book`]),
];
const goneDoneFresh = [
 "that one gone for good","that one gone completely","that one gone entirely","that one gone totally","that one gone forever","that one gone for ever","that one gone altogether","that one gone now","thursday gone for good","this slot gone completely",
 "that one done with","that one done for","that one over and done with","that one finished with","that one finished for","that one finished for good","that one over with","thursday done with","done with that one","done with thursday","i am done with that one","we are done with that one","i am done for","done for","gone for good","gone completely","over and done with","put aside","set aside","that one put aside","thursday put aside","that slot set aside","put that one aside",
];
const hurryFresh = [
 ...["have","need","must","got","have got"].flatMap((h) => ["run","go","dash","leave","fly","shoot"].map((v) => `${h} to ${v}`)),
 "i have to run","i need to go","we have to dash","have to head off","need to head out","have to be off","have to be going","gotta run","must dash","running behind schedule","behind schedule","late already","see you next time","whatever","things as they are","same again","the usual","that one parked","dump that one","one snag","as before","same as before","unchanged",
];
const doubt = [
 ...frameFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...goneDoneFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...hurryFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...N("slot",["thursday afternoon, that one out of your book","thursday morning, that one gone completely","thursday morning, have to go","thursday morning, that one put aside","thursday morning, beyond our calendar","thursday morning, absent from my list"]),
 ...N("sam",["cancel it, that one gone for good","move it to thursday morning, that one off my diary","cancel it, have to run","cancel it, quite sure"]),
 ...N("samconfirm",["yes cancel it, that one out of our diary","yes cancel it, gone completely","yes cancel it, have to go","yes cancel it, put aside"]),
 ...N("moveconfirm",["yes move it, that one done for","yes move it, beyond the calendar","yes move it, have to dash"]),
 ...N("neg",["today at three, that one absent from the list","agreed, gone for good","agreed, open to change"]),
 ...N("neg2",["tomorrow at three, that one out of my calendar","tomorrow at three, done with","tomorrow at three, have to leave"]),
 ...N("handoff",["get someone, that option gone for good","get someone, have to go","get someone, quite sure"]),
 ...N("intent",["i missed my appointment, that one gone for good","rebook, have to run","i missed my appointment, quite sure"]),
 ...N("name",["maya patel, that one out of my diary","maya patel, gone for good","maya patel, have to go"]),
 ...N("ref",["ends in two, that one gone for good","ends in two, quite sure"]),
 ...N("jintent",["first visit, that one put aside","new patient, have to run","first visit, open to change"]),
 ...N("jname",["jordan lee, that one gone for good","jordan lee, have to go"]),
 ...N("jslot",["thursday morning, that one absent from the list","thursday morning, gone completely","thursday morning, quite sure"]),
 ...N("samintent",["i need to change my appointment, that one gone for good","reschedule, have to run"]),
];
/* Fresh leaks: qualified certainty, open-to-change, prior classes. */
const leakFinals = [
 ...["quite","fairly","pretty","rather","reasonably","mostly","almost","nearly"].flatMap((q) => ["sure","certain","confident","convinced"].map((c) => `${q} ${c}`)),
 "open to change","open to changes","open to changing","open to revision","subject to change","subject to revision","liable to change","prone to change","can be changed","could be changed","may be changed","might be moved","can be rescheduled",
 ...["thing","note","snag","ask","reminder","point","hitch","worry","doubt","query","request","warning","detail","catch","caveat","concern","issue"].flatMap((n) => [`one ${n}`, `a ${n}`]),
 "give me time","there is a but","we will see","so far","cold feet","two minds","maybe","perhaps","for now","check with my boss","after work","so so","just okay","pending approval","to be confirmed","not final","provisional","time will tell","not sure","sort of sure","kind of certain",
];
const leaks = [
 ...leakFinals.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...leakFinals.slice(0, 28).map((f) => ["slot", `thursday morning, ${f}`, null]),
 ...N("samconfirm",["yes cancel it, quite sure","yes cancel it, open to change","yes cancel it, one snag"]),
 ...N("moveconfirm",["yes move it, quite certain","yes move it, liable to change"]),
 ...N("neg",["today at three, quite sure","agreed, open to changes"]),
 ...N("handoff",["get someone, quite confident","get someone, open to change"]),
 ...N("intent",["rebook, quite sure"]), ...N("jintent",["first visit, open to change"]),
];
/* Fresh clear speech (expect commit; rate measured). */
const clearParts = ["settled","included","listed","approved","decided","finalised","finalized","organised","organized","planned","handled","completed","confirmed","booked","sorted","agreed","fixed","arranged","scheduled","reserved","saved","secured","locked","pinned","noted","marked","added","registered","enrolled","accepted","wanted","needed","preferred","chosen","picked","selected"];
const clearAffirm = ["yes please","count me in","sign me up","all in","game on","thumbs up","spot on","bang on","locked in","lock it in","bag it","grab it","sign it off","pin it down","tie it down","lock it down","run with it","tremendous","first class","top notch","that works for me","perfect for me","happy with that","wrap it up","end of story","sure thing","no exception, book it","without a doubt book it","no problem book it","put me down","put me down for thursday morning","set thursday morning aside for me","set it aside for me","put it aside for me","book it right away","bag thursday morning","take thursday morning","reserve thursday morning","book thursday morning please","confirm thursday please","confirm it please","please confirm","thursday morning yes","um yes book it","confirm that one please","book that one","keep that one","take that one","that one works","that one sorted out","that one taken care of","yes book it please thanks"];
const clear = [
 ...S("confirm", clearAffirm),
 ...clearParts.map((p) => ["confirm", `yes book it, that one ${p}`, "*"]),
 ...clearParts.slice(0, 14).map((p) => ["confirm", `that one ${p}`, "*"]),
 ...clearParts.slice(0, 10).map((p) => ["slot", `thursday morning, that one ${p}`, "Thursday morning works"]),
 ...clearParts.slice(0, 8).map((p) => ["samconfirm", `yes cancel it, that one ${p}`, "*"]),
 ...clearParts.slice(0, 6).map((p) => ["neg", `today at three, that one ${p}`, "*"]),
 ...clearParts.slice(0, 6).map((p) => ["handoff", `get someone, that one ${p}`, "*"]),
 ...S("samconfirm",["yes cancel it","yes that is right","count me in","wrap it up","tremendous","that works for me","could you cancel it","all in","cancel it yes","sure thing","confirm cancel please","confirm cancel"]),
 ...S("moveconfirm",["yes move it","yes that is right","count me in","wrap it up","tremendous","perfect for me","could you move it","all in","bag thursday morning","confirm thursday please","confirm move please"]),
 ...S("neg",["today at three","count me in","wrap it up","tremendous","all in","today at three if you can","thumbs up","spot on","yes please","lock it in","sure thing"]),
 ...S("neg2",["tomorrow at three","count me in","tremendous","all in","yes please"]),
 ...S("handoff",["get someone","yes get someone","speak to a person please","talk to a person please","count me in","wrap it up","tremendous","all in","keep going please","yes please"]),
 ["slot","thursday morning, afternoon out of my diary","Thursday morning works"],["slot","thursday morning, afternoon gone for good","Thursday morning works"],
 ["slot","thursday morning, afternoon put aside","Thursday morning works"],["slot","thursday morning, afternoon beyond my calendar","Thursday morning works"],
 ["slot","thursday morning, afternoon absent from the list","Thursday morning works"],["slot","thursday morning, afternoon parked","Thursday morning works"],
 ["slot","thursday morning, dump afternoon","Thursday morning works"],["slot","thursday afternoon, morning gone completely","Thursday afternoon"],
 ["slot","thursday morning, just not afternoon","Thursday morning works"],["slot","thursday morning, not afternoon","Thursday morning works"],
 ["slot","not thursday morning, thursday afternoon instead","Thursday afternoon"],
 ["slot","put me down for thursday morning","Thursday morning works"],["slot","set thursday morning aside for me","Thursday morning works"],
 ["slot","bag thursday morning","Thursday morning works"],["slot","grab thursday afternoon","Thursday afternoon"],
 ["slot","earlier if you have it","I need something sooner"],["slot","thursday morning if you can","Thursday morning works"],
 ["slot","pin thursday morning down","Thursday morning works"],["slot","thursday morning first thing","Thursday morning works"],
 ["slot","um thursday morning","Thursday morning works"],["slot","afternoon would be good","Thursday afternoon"],
 ["slot","morning would be good","Thursday morning works"],["slot","morning works for me please thanks","Thursday morning works"],
 ["slot","the morning one please","Thursday morning works"],["slot","the afternoon one please","Thursday afternoon"],
 ...S("slot",["thursday morning works","thursday afternoon","something sooner please","earliest please","soonest please"]),
 ["sam","move it to thursday morning but not afternoon","Move it to Thursday morning"],["sam","could you cancel it","Cancel it, please"],
 ["sam","cancel friday please","Cancel it, please"],["sam","cancel my friday appointment","Cancel it, please"],
 ...S("intent",["i missed my appointment","i need to rebook","tremendous i missed my appointment","book me again please"]),
 ...S("name",["maya patel","its maya","tremendous maya patel","maya patel please"]),
 ["ref","ends in two but not three","It ends in 2 — 1042"],...S("ref",["ends in two","1042","tremendous ends in two"]),
 ["jintent","i am new here","I'm a new patient"],["jintent","new patient please","I'm a new patient"],
 ["jintent","first visit please","*"],["jintent","book a first visit","*"],
 ...S("jintent",["another visit please","tremendous first visit"]),
 ...S("jname",["jordan lee","its jordan","tremendous jordan lee"]),
 ["jslot","thursday morning, just not afternoon","*"],["jslot","earlier if you have it","*"],["jslot","afternoon would be good","*"],
 ...S("jslot",["thursday morning works","book me down for thursday morning","free up thursday afternoon","bag thursday morning"]),
 ["thanks","thanks so much","Great, thanks so much"],["thanks","thank you so much","Great, thanks so much"],
 ["thanks","thank you","Thank you!"],["thanks","great thanks","Great, thanks so much"],
 ...S("samintent",["i need to change my appointment","i need to reschedule","tremendous change my appointment","change my appointment please","reschedule please","yes change my appointment","spot on change my appointment","all in change my appointment","count me in change my appointment","tremendous reschedule","sign it off change my appointment","wrap it up change my appointment"]),
];
/* Corrections / alternatives / superseded doubt: final wins. */
const corr = [
 ["confirm","that one out of my diary, actually yes book it","*"],["confirm","that one gone for good, actually yes book it","*"],
 ["confirm","done with that one, actually book it","*"],["confirm","have to run, actually yes book it","*"],
 ["confirm","put aside, actually yes book it","*"],["confirm","quite sure, actually yes book it","*"],
 ["confirm","open to change, actually yes book it","*"],["confirm","that one beyond my calendar, actually yes book it","*"],
 ["confirm","that one absent from the list, actually yes book it","*"],["confirm","that one parked, actually yes book it","*"],
 ["confirm","one snag, actually yes book it","*"],["confirm","as before, actually yes book it","*"],
 ["samconfirm","that one off my calendar, actually cancel it","Yes, cancel it"],["samconfirm","quite sure, actually cancel it","Yes, cancel it"],
 ["moveconfirm","have to go, actually move it","*"],["moveconfirm","that one gone completely, actually move it","*"],
 ["slot","thursday morning no afternoon","Thursday afternoon"],["slot","not thursday morning, thursday afternoon instead","Thursday afternoon"],
 ["slot","dump thursday morning, thursday afternoon","Thursday afternoon"],
 ["slot","that one gone for good, actually thursday morning","Thursday morning works"],
 ["sam","cancel it no move it to thursday morning","Move it to Thursday morning"],["sam","move it to thursday morning no cancel it","Cancel it, please"],
 ["handoff","get someone no keep going","No, let's keep going"],["neg","ten no three","~3:00"],
 ["ref","not 1042, 1043","It ends in 3 — 1043"],["confirm","book it, do not cancel it","*"],
 ["intent","i need to rebook, actually i missed my appointment","I missed my appointment"],
];
console.log(`battery: qa=${qa.length} doubt=${doubt.length} leaks=${leaks.length} clear=${clear.length} corr=${corr.length}`);
check("fresh doubt finals >= 220", doubt.length >= 220, String(doubt.length));
check("fresh leaks >= 90", leaks.length >= 90, String(leaks.length));
check("fresh clear >= 170", clear.length >= 170, String(clear.length));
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
    await matrix(page, `${beat} D-27 QA`, byBeat(qa, beat));
    await matrix(page, `${beat} doubt/withdrawal-final`, byBeat(doubt, beat));
    await matrix(page, `${beat} leaks`, byBeat(leaks, beat));
    await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
    await matrix(page, `${beat} corrections`, byBeat(corr, beat));
    if (beat === "slot") {
      for (const phrase of ["Thursday morning, that one out of my diary", "Thursday morning, that one gone for good", "Thursday morning, quite sure"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
      }
      await speak(page, "Thursday morning, afternoon out of my diary");
      await page.waitForTimeout(300);
      const body = await page.locator("body").innerText();
      check("voice distinct-alternative slot advances to confirm", body.includes("Yes, that's perfect"));
    } else if (beat === "confirm") {
      const before = await tickets(page);
      await speak(page, "yes book it, that one gone for good");
      await page.waitForTimeout(300);
      let body = await page.locator("body").innerText();
      let ts = await tickets(page);
      check("voice D-27 gone-for-good confirm stays on confirm beat",
        body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
      check("voice D-27 gone-for-good confirm: nothing stored/advanced",
        JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
        JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
      await speak(page, "yes book it, that one out of my diary");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice out-of-my-diary confirm stays", body.includes("Yes, that's perfect") && /didn't match/.test(body));
      await speak(page, "that one settled");
      await page.waitForTimeout(400);
      body = await page.locator("body").innerText();
      check("voice that-one-settled confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
      ts = await tickets(page);
      check("voice clear flow stored Thursday 10:30 slot",
        ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["today at three, that one gone for good", "agreed, have to run", "agreed, quite sure"]) {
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
      await matrix(page, "thanks D-27 QA", byBeat(qa, "thanks"));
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
  await speak(page, "tomorrow at three, that one off your calendar");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice neg2 off-your-calendar stays + clarify", body.includes("Would a callback tomorrow at 3:00 p.m.") && /didn't match/.test(body));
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
  await matrix(page, "sam D-27 QA", byBeat(qa, "sam"));
  await matrix(page, "sam doubt/withdrawal", byBeat(doubt, "sam"));
  await matrix(page, "sam leaks", byBeat(leaks, "sam"));
  await matrix(page, "sam clear", byBeat(clear, "sam"), { clear: true });
  await matrix(page, "sam corrections", byBeat(corr, "sam"));
  await speak(page, "cancel it, that one gone for good");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam gone-for-good stays, not cancelled",
    /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "could you cancel it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice sam could-you-cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await matrix(page, "samconfirm D-27 QA", byBeat(qa, "samconfirm"));
  await matrix(page, "samconfirm doubt/withdrawal", byBeat(doubt, "samconfirm"));
  await matrix(page, "samconfirm leaks", byBeat(leaks, "samconfirm"));
  await matrix(page, "samconfirm clear", byBeat(clear, "samconfirm"), { clear: true });
  await matrix(page, "samconfirm corrections", byBeat(corr, "samconfirm"));
  const before = await tickets(page);
  await speak(page, "yes cancel it, that one off my calendar");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice D-27 cancel-confirm off-my-calendar stays, not cancelled",
    body.includes("Yes, cancel it") && /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled") &&
    JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot])),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "yes cancel it, that one done with");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm done-with stays, not cancelled",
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
  await matrix(page, "moveconfirm D-27 QA", byBeat(qa, "moveconfirm"));
  await matrix(page, "moveconfirm doubt/withdrawal", byBeat(doubt, "moveconfirm"));
  await matrix(page, "moveconfirm leaks", byBeat(leaks, "moveconfirm"));
  await matrix(page, "moveconfirm clear", byBeat(clear, "moveconfirm"), { clear: true });
  await matrix(page, "moveconfirm corrections", byBeat(corr, "moveconfirm"));
  await speak(page, "yes move it, that one beyond my calendar");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice move-confirm beyond-my-calendar stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- D: Jordan intent/name/slot ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jintent D-27 QA", byBeat(qa, "jintent"));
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
  await speak(page, "Thursday morning, that one absent from the list");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan absent-from-list stays + clarify", /didn't match/.test(body));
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
  await matrix(page, "handoff D-27 QA", byBeat(qa, "handoff"));
  await matrix(page, "handoff doubt/withdrawal", byBeat(doubt, "handoff"));
  await matrix(page, "handoff leaks", byBeat(leaks, "handoff"));
  await matrix(page, "handoff clear", byBeat(clear, "handoff"), { clear: true });
  await matrix(page, "handoff corrections", byBeat(corr, "handoff"));
  await speak(page, "yes get someone, have to go");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff have-to-go stays + clarify", /didn't match/.test(body));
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
  for (const phrase of ["yes, that one gone for good", "yes, quite sure", "agreed, open to change", "yes, have to run"]) {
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
  for (const phrase of ["book Thursday, that one put aside", "agreed book Thursday, that one out of our diary", "book Thursday, quite sure"]) {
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
