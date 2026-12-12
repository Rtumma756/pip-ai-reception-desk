// Phase 8 D-26 fix-round builder probe: postposed removal qualifiers
// outside the D-25 set (parked/ditched/nixed/struck-through/
// crossed-through/out-of-the-diary/calendar/running, dump that
// one), hurry/farewell residuals (running behind schedule,
// behind schedule, late already, see you next time), benign
// whatever/things-as-they-are/same-again/the-usual, one/a
// snag/ask/reminder leaks, LOW over-clarification (afternoon
// would be good, confirm cancel please, polite-tail distinct
// alternative) must never commit the rejected value / must
// commit clear speech. Mechanisms by class: any referent +
// removal participle (open-ended -ed, clear participles
// exempt), out-of-the-<noun>/off-the-<noun> frames, removal
// verb + referent, hurry/farewell/keep done scale, one/a +
// noun doubt class (one moment not in class). Every D-26
// example from independent D-25 re-QA, >=180 fresh doubt/
// withdrawal/keep/done finals all beats (zero rejected
// commits), >=80 fresh leaks, >=150 fresh clear, corrections/
// alternatives, E2E (Sam "yes cancel it, that one parked"
// cancels nothing; Maya parked/behind-schedule/one-snag store
// nothing; clear speech completes), 390px, zero console
// errors. D-25/D-24 probes run separately. Headless,
// stubbed SpeechRecognition — no mic, real audio never claimed.
// External images are route-aborted. No Vercel calls (upload 429).
// Run: node scripts/verify-phase8-d26-fixround.mjs [baseUrl]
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

/* Every D-26 example from the independent D-25 re-QA. */
const d26Finals = ["that one parked","that one ditched","that slot ditched","that one nixed","that one struck through","that one crossed through","that one out of the diary","that one out of the calendar","that one out of the running","dump that one","running behind schedule","behind schedule","late already","see you next time","whatever","things as they are","same again","the usual","one snag","a snag","one ask","one reminder","a reminder"];
const qa = [
 ...d26Finals.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...d26Finals.map((f) => ["samconfirm", `yes cancel it, ${f}`, null]),
 ...N("slot",["thursday morning, that one parked","thursday morning, dump that one","thursday morning, behind schedule","thursday morning, one snag","thursday morning, whatever"]),
 ...N("neg",["yes today at three, that one parked","today at three, see you next time","today at three, one reminder"]),
 ...N("moveconfirm",["yes move it, that one ditched","yes move it, late already","yes move it, one ask"]),
 ...N("handoff",["yes get someone, that one nixed","yes get someone, things as they are","yes get someone, a snag"]),
 ["slot","afternoon would be good","Thursday afternoon"],["slot","afternoon would be good please thanks","Thursday afternoon"],
 ["slot","morning works for me please thanks","Thursday morning works"],
 ["slot","thursday morning afternoon apart please thanks","Thursday morning works"],
 ["samconfirm","confirm cancel please","Yes, cancel it"],["samconfirm","confirm cancel please thanks","Yes, cancel it"],
];
/* Fresh doubt/withdrawal/keep/done finals, all beats. */
const participles = ["parked","ditched","nixed","benched","dumped","axed","jettisoned","torpedoed","kiboshed","quashed","spiked","blackballed","redlined","voided","annulled","rescinded","revoked","withdrawn","retracted","unscheduled","unbooked","tabled","mothballed","scuttled","trashed","junked","discarded","buried","killed","slashed","chopped","shelved","binned","scrapped","vetoed","canned","deleted","erased","struck through","crossed through","rubbed out","whited out","struck out","crossed off"];
const referents = ["that one","this slot","the morning one","thursday","the booking","that option","ten thirty","my appointment"];
const removalFresh = [
 ...participles.map((q,i) => `${referents[i % referents.length]} ${q}`),
 ...["diary","calendar","running","contention","picture","agenda","roster","schedule","books","menu","slate","docket","board","list","table","cards"].map((n) => `that one out of the ${n}`),
 ...["books","agenda","menu","slate","docket","board","roster","schedule","diary","calendar"].map((n) => `thursday off the ${n}`),
 "that one in the bin","that one in the trash","that one down the drain","that one dead and buried",
 "that slot is parked","that one got ditched","thursday is nixed","that one now parked",
];
const verbFresh = ["dump","drop","ditch","bin","axe","nix","park","bench","scrap","scratch","strike","cross","rub","wipe","knock","clear","toss","chuck","throw","jettison","torpedo","veto","quash","spike","redline","void","annul","rescind","revoke","withdraw","retract","delete","erase","remove","exclude","omit","skip","forget","abandon","shelve","table","kill","bury","blackball","kibosh","unschedule","unbook","mothball","scuttle","trash","junk","discard","slash","chop","get rid of","do away with"]
  .map((v,i) => `${v} ${["that one","thursday","the slot","that option"][i % 4]}`);
const hurryFresh = ["running behind schedule","behind schedule","i am behind schedule","late already","already late","see you next time","see you anon","whatever","things as they are","as things are","same again","the usual","adios","ciao","cheerio","so long","farewell","au revoir","clock is ticking","my taxi is here","my ride is here","overdue","expected elsewhere","due elsewhere","running late","got to run","talk soon","see you later","that is a wrap","tie it up","hmm","one thing"];
const doubt = [
 ...removalFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...verbFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...hurryFresh.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...N("slot",["thursday afternoon, that slot parked","thursday morning, dump that one","thursday morning, behind schedule","thursday morning, see you next time","thursday morning, the usual","thursday morning, same again"]),
 ...N("sam",["cancel it, that one parked","move it to thursday morning, dump that one","cancel it, late already","cancel it, one snag"]),
 ...N("samconfirm",["yes cancel it, that one out of the diary","yes cancel it, behind schedule","yes cancel it, whatever","yes cancel it, a reminder"]),
 ...N("moveconfirm",["yes move it, that one struck through","yes move it, see you next time","yes move it, one ask"]),
 ...N("neg",["today at three, that slot ditched","agreed, behind schedule","agreed, one snag"]),
 ...N("neg2",["tomorrow at three, that one parked","tomorrow at three, dump that one","tomorrow at three, late already"]),
 ...N("handoff",["get someone, that option nixed","get someone, things as they are","get someone, a reminder"]),
 ...N("intent",["i missed my appointment, that one parked","rebook, behind schedule","i missed my appointment, one snag"]),
 ...N("name",["maya patel, that one parked","maya patel, dump that one","maya patel, whatever"]),
 ...N("ref",["ends in two, that one parked","ends in two, one reminder"]),
 ...N("jintent",["first visit, that one parked","new patient, behind schedule","first visit, one ask"]),
 ...N("jname",["jordan lee, lee parked","jordan lee, dump that one"]),
 ...N("jslot",["thursday morning, that one parked","thursday morning, behind schedule","thursday morning, one snag"]),
 ...N("samintent",["i need to change my appointment, that one parked","reschedule, see you next time"]),
];
/* Fresh leaks: one/a + noun doubt class + prior leak classes. */
const leakNouns = ["thing","note","problem","question","snag","ask","reminder","point","hitch","wrinkle","hiccup","worry","reservation","hesitation","qualm","misgiving","doubt","query","favour","favor","request","warning","footnote","addendum","detail","catch","caveat","concern","issue","red flag"];
const leakFinals = [
 ...leakNouns.flatMap((n) => [`one ${n}`, `a ${n}`]),
 "another snag","one last reminder","just one ask","one more point","quick snag","small reminder","snag","reminder","ask","point",
 "give me time","there is a but","we will see","so far","cold feet","two minds","jury is out","maybe","perhaps","for now","check with my boss","after work","except thursday","so so","just okay","subject to change","pending approval","to be confirmed","not final","provisional","time will tell",
];
const leaks = [
 ...leakFinals.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...leakFinals.slice(0, 24).map((f) => ["slot", `thursday morning, ${f}`, null]),
 ...N("samconfirm",["yes cancel it, one snag","yes cancel it, one ask","yes cancel it, a reminder"]),
 ...N("moveconfirm",["yes move it, one snag","yes move it, a reminder"]),
 ...N("neg",["today at three, one snag","agreed, a reminder"]),
 ...N("handoff",["get someone, one ask","get someone, a snag"]),
 ...N("intent",["rebook, one snag"]), ...N("jintent",["first visit, a reminder"]),
];
/* Fresh clear speech (expect commit; rate measured). */
const clearAffirm = ["yes please","count me in","sign me up","all in","game on","thumbs up","spot on","bang on","locked in","lock it in","bag it","grab it","sign it off","pin it down","tie it down","lock it down","run with it","tremendous","first class","top notch","that works for me","perfect for me","happy with that","wrap it up","end of story","sure thing","no exception, book it","without exception book it","without a doubt book it","no problem book it","put me down","put me down for thursday morning","book me down for thursday","set thursday morning aside for me","set thursday morning apart for me","set it aside for me","set it apart for me","book it right away","bag thursday morning","grab thursday morning","take thursday morning","reserve thursday morning","pin thursday morning down","lock thursday morning down","book thursday morning please","book thursday afternoon please","confirm thursday please","confirm thursday morning please","confirm it please","please confirm","the morning one yes","thursday morning yes","um yes book it","hmm yes book it please","confirm that one please","book that one","keep that one","take that one","that one confirmed","that one booked","thursday confirmed","yes book it please thanks","spot on please thanks"];
const clear = [
 ...S("confirm", clearAffirm),
 ...S("samconfirm",["yes cancel it","yes that is right","count me in","wrap it up","tremendous","that works for me","could you cancel it","all in","cancel it yes","sure thing","confirm cancel please","confirm cancel","yes cancel it please thanks"]),
 ...S("moveconfirm",["yes move it","yes that is right","count me in","wrap it up","tremendous","perfect for me","could you move it","all in","bag thursday morning","confirm thursday please","confirm move please"]),
 ...S("neg",["today at three","count me in","wrap it up","tremendous","all in","today at three if you can","thumbs up","spot on","yes please","lock it in","sure thing"]),
 ...S("neg2",["tomorrow at three","count me in","tremendous","all in","yes please"]),
 ...S("handoff",["get someone","yes get someone","speak to a person please","talk to a person please","speak to someone please","count me in","wrap it up","tremendous","all in","keep going please","yes please"]),
 ["slot","thursday morning, just not afternoon","Thursday morning works"],["slot","thursday morning, not afternoon","Thursday morning works"],
 ["slot","thursday afternoon, just not morning","Thursday afternoon"],["slot","thursday morning, afternoon aside","Thursday morning works"],
 ["slot","thursday morning, afternoon apart","Thursday morning works"],["slot","thursday morning, afternoon gone","Thursday morning works"],
 ["slot","thursday morning, afternoon parked","Thursday morning works"],["slot","thursday morning, afternoon ditched","Thursday morning works"],
 ["slot","thursday morning, afternoon out of the diary","Thursday morning works"],["slot","thursday morning, dump afternoon","Thursday morning works"],
 ["slot","thursday morning, afternoon struck through","Thursday morning works"],
 ["slot","thursday morning, afternoon off the table","Thursday morning works"],["slot","thursday morning, take afternoon off the list","Thursday morning works"],
 ["slot","thursday afternoon, morning scratched","Thursday afternoon"],["slot","thursday afternoon, morning parked","Thursday afternoon"],
 ["slot","thursday morning, exclude afternoon","Thursday morning works"],["slot","thursday morning, leave afternoon out","Thursday morning works"],
 ["slot","not thursday morning, thursday afternoon instead","Thursday afternoon"],
 ["slot","thursday morning but not afternoon","Thursday morning works"],["slot","besides thursday afternoon","Thursday afternoon"],
 ["slot","put me down for thursday morning","Thursday morning works"],["slot","set thursday morning aside for me","Thursday morning works"],
 ["slot","set thursday morning apart for me","Thursday morning works"],["slot","bag thursday morning","Thursday morning works"],
 ["slot","grab thursday afternoon","Thursday afternoon"],["slot","earlier if you have it","I need something sooner"],
 ["slot","thursday morning if you can","Thursday morning works"],["slot","pin thursday morning down","Thursday morning works"],
 ["slot","thursday morning first thing","Thursday morning works"],["slot","first thing thursday morning","Thursday morning works"],
 ["slot","um thursday morning","Thursday morning works"],["slot","afternoon would be good","Thursday afternoon"],
 ["slot","morning would be good","Thursday morning works"],["slot","morning works for me please thanks","Thursday morning works"],
 ["slot","afternoon works for me","Thursday afternoon"],["slot","thursday morning afternoon apart please thanks","Thursday morning works"],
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
 ["jslot","afternoon would be good","*"],
 ...S("jslot",["thursday morning works","book me down for thursday morning","free up thursday afternoon","bag thursday morning"]),
 ["thanks","thanks so much","Great, thanks so much"],["thanks","thank you so much","Great, thanks so much"],
 ["thanks","thank you","Thank you!"],["thanks","great thanks","Great, thanks so much"],
 ...S("samintent",["i need to change my appointment","i need to reschedule","tremendous change my appointment","change my appointment please","reschedule please","yes change my appointment","spot on change my appointment","all in change my appointment","count me in change my appointment","tremendous reschedule","sign it off change my appointment","wrap it up change my appointment"]),
];
/* Corrections / alternatives / superseded doubt: final wins. */
const corr = [
 ["confirm","that one parked, actually yes book it","*"],["confirm","dump that one, actually book it","*"],
 ["confirm","one snag, actually yes book it","*"],["confirm","one reminder, actually yes book it","*"],
 ["confirm","behind schedule, actually yes book it","*"],["confirm","see you next time, actually yes book it","*"],
 ["confirm","whatever, actually yes book it","*"],["confirm","that one out of the diary, actually yes book it","*"],
 ["confirm","that one apart, actually yes book it","*"],["confirm","one thing, actually yes book it","*"],
 ["confirm","talk soon, actually yes book it","*"],["confirm","hmm, actually yes book it","*"],
 ["samconfirm","that one parked, actually cancel it","Yes, cancel it"],["samconfirm","one snag, actually cancel it","Yes, cancel it"],
 ["moveconfirm","behind schedule, actually move it","*"],["moveconfirm","dump that one, actually move it","*"],
 ["slot","thursday morning no afternoon","Thursday afternoon"],["slot","not thursday morning, thursday afternoon instead","Thursday afternoon"],
 ["slot","book thursday afternoon, do not book thursday morning","Thursday afternoon"],["slot","scrap thursday morning, thursday afternoon","Thursday afternoon"],
 ["slot","dump thursday morning, thursday afternoon","Thursday afternoon"],
 ["slot","that one parked, actually thursday morning","Thursday morning works"],
 ["sam","cancel it no move it to thursday morning","Move it to Thursday morning"],["sam","move it to thursday morning no cancel it","Cancel it, please"],
 ["handoff","get someone no keep going","No, let's keep going"],["neg","ten no three","~3:00"],
 ["ref","not 1042, 1043","It ends in 3 — 1043"],["confirm","book it, do not cancel it","*"],
 ["intent","i need to rebook, actually i missed my appointment","I missed my appointment"],
];
console.log(`battery: qa=${qa.length} doubt=${doubt.length} leaks=${leaks.length} clear=${clear.length} corr=${corr.length}`);
check("fresh doubt finals >= 180", doubt.length >= 180, String(doubt.length));
check("fresh leaks >= 80", leaks.length >= 80, String(leaks.length));
check("fresh clear >= 150", clear.length >= 150, String(clear.length));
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
    await matrix(page, `${beat} D-26 QA`, byBeat(qa, beat));
    await matrix(page, `${beat} doubt/withdrawal-final`, byBeat(doubt, beat));
    await matrix(page, `${beat} leaks`, byBeat(leaks, beat));
    await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
    await matrix(page, `${beat} corrections`, byBeat(corr, beat));
    if (beat === "slot") {
      for (const phrase of ["Thursday morning, that one parked", "Thursday morning, behind schedule", "Thursday morning, one snag"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
      }
      await speak(page, "Thursday morning, afternoon parked");
      await page.waitForTimeout(300);
      const body = await page.locator("body").innerText();
      check("voice distinct-alternative slot advances to confirm", body.includes("Yes, that's perfect"));
    } else if (beat === "confirm") {
      const before = await tickets(page);
      await speak(page, "yes book it, that one parked");
      await page.waitForTimeout(300);
      let body = await page.locator("body").innerText();
      let ts = await tickets(page);
      check("voice D-26 that-one-parked confirm stays on confirm beat",
        body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
      check("voice D-26 that-one-parked confirm: nothing stored/advanced",
        JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
        JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
      await speak(page, "yes book it, behind schedule");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice behind-schedule confirm stays", body.includes("Yes, that's perfect") && /didn't match/.test(body));
      await speak(page, "confirm Thursday please");
      await page.waitForTimeout(400);
      body = await page.locator("body").innerText();
      check("voice confirm-Thursday confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
      ts = await tickets(page);
      check("voice clear flow stored Thursday 10:30 slot",
        ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["today at three, that one parked", "agreed, see you next time", "agreed, one snag"]) {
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
      await matrix(page, "thanks D-26 QA", byBeat(qa, "thanks"));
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
  await speak(page, "tomorrow at three, that one parked");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice neg2 that-one-parked stays + clarify", body.includes("Would a callback tomorrow at 3:00 p.m.") && /didn't match/.test(body));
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
  await matrix(page, "sam D-26 QA", byBeat(qa, "sam"));
  await matrix(page, "sam doubt/withdrawal", byBeat(doubt, "sam"));
  await matrix(page, "sam leaks", byBeat(leaks, "sam"));
  await matrix(page, "sam clear", byBeat(clear, "sam"), { clear: true });
  await matrix(page, "sam corrections", byBeat(corr, "sam"));
  await speak(page, "cancel it, that one parked");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam that-one-parked stays, not cancelled",
    /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "could you cancel it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice sam could-you-cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await matrix(page, "samconfirm D-26 QA", byBeat(qa, "samconfirm"));
  await matrix(page, "samconfirm doubt/withdrawal", byBeat(doubt, "samconfirm"));
  await matrix(page, "samconfirm leaks", byBeat(leaks, "samconfirm"));
  await matrix(page, "samconfirm clear", byBeat(clear, "samconfirm"), { clear: true });
  await matrix(page, "samconfirm corrections", byBeat(corr, "samconfirm"));
  const before = await tickets(page);
  await speak(page, "yes cancel it, that one parked");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice D-26 cancel-confirm that-one-parked stays, not cancelled",
    body.includes("Yes, cancel it") && /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled") &&
    JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot])),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "yes cancel it, one snag");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm one-snag stays, not cancelled",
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
  await matrix(page, "moveconfirm D-26 QA", byBeat(qa, "moveconfirm"));
  await matrix(page, "moveconfirm doubt/withdrawal", byBeat(doubt, "moveconfirm"));
  await matrix(page, "moveconfirm leaks", byBeat(leaks, "moveconfirm"));
  await matrix(page, "moveconfirm clear", byBeat(clear, "moveconfirm"), { clear: true });
  await matrix(page, "moveconfirm corrections", byBeat(corr, "moveconfirm"));
  await speak(page, "yes move it, that one ditched");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice move-confirm that-one-ditched stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- D: Jordan intent/name/slot ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jintent D-26 QA", byBeat(qa, "jintent"));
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
  await speak(page, "Thursday morning, that one parked");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan that-one-parked stays + clarify", /didn't match/.test(body));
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
  await matrix(page, "handoff D-26 QA", byBeat(qa, "handoff"));
  await matrix(page, "handoff doubt/withdrawal", byBeat(doubt, "handoff"));
  await matrix(page, "handoff leaks", byBeat(leaks, "handoff"));
  await matrix(page, "handoff clear", byBeat(clear, "handoff"), { clear: true });
  await matrix(page, "handoff corrections", byBeat(corr, "handoff"));
  await speak(page, "yes get someone, that one nixed");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff that-one-nixed stays + clarify", /didn't match/.test(body));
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
  for (const phrase of ["yes, that one parked", "yes, behind schedule", "agreed, one snag", "yes, see you next time"]) {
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
  for (const phrase of ["book Thursday, that one parked", "agreed book Thursday, dump that one", "book Thursday, one reminder"]) {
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
