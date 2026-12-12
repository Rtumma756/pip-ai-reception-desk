// Phase 8 D-22 fix-round builder probe: as-is keep / but-not except /
// away-destructive / mild-evaluation / done-completion finals must
// never commit the rejected value. Structural mechanisms: as-
// <participle> / same-as-<participle> / nothing-<comparative> keep
// class where cancel/move is on offer; but-not except class
// value-aware (negating a distinct alternative stays clear) plus
// exception-of / anything-all-but / save-for / aside+value /
// other-days hedge class; away/aside-particle destructive class
// (throw/toss/chuck away, do away with, set/put it aside; set a
// stated slot aside for me stays a reserve); mild-evaluation class
// (so-so, just/only okay); done/farewell-completion final segment
// clarifies (lone/marker-final wrap-it-up and end-of-story stay
// clear); provisional we-will-see / so-far / up-to-now and final
// if/when-you-can dependency (value-attached polite forms stay
// clear); clear-idiom expansion (pin/tie/lock/nail slot-down at
// confirm, sign it right off, earlier if you have it). Includes
// every D-22 example from the independent D-21 re-QA, fresh
// doubt/withdrawal/keep finals across all beats, fresh leaks,
// fresh clear forms (commit rate measured), corrections/
// alternatives, and E2E checks ("yes book it, but not Thursday"
// and Sam "yes, as is please" store/advance/cancel nothing, clear
// speech completes). D-21/D-20 probes run separately on the same
// build. Headless, stubbed SpeechRecognition — no mic, real audio
// never claimed. External images are route-aborted.
// Run: node scripts/verify-phase8-d22-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3129";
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
/* Every D-22 example from the independent D-21 re-QA (round 1 +
   round-2 characterisation), incl. MEDIUM leaks and the
   over-clarification clear idioms. */
const qa = [
 ...N("samconfirm",["yes, as is please","yes, as booked","yes, as scheduled","yes, nothing different","as is","just as is","exactly as is","as it is","as planned","same as booked","as arranged","as agreed","as set","as fixed","yes, as is","yes please as booked"]),
 ...N("moveconfirm",["yes, as is please","yes, as booked","yes, as scheduled","yes, nothing different","as is","just as is","exactly as is","as it is","as planned","same as booked","as arranged","as agreed","as set","as fixed"]),
 ...N("confirm",["yes book it, but not Thursday","yes book it, save for Thursday","yes book it, with the exception of Thursday","yes book it, anything but Thursday","yes book it, all but Thursday","yes book it, with the exception of that","yes book it, exception Thursday","yes book it, save Thursday","yes book it, saving Thursday","yes book it, aside Thursday","yes book it, other days fine",
   "yes book it, throw it away","yes book it, do away with it","yes book it, throw that away","yes book it, throw Thursday away","yes book it, toss it away","yes book it, chuck it away","yes book it, do away with Thursday","yes book it, away with it","yes book it, set it aside","yes book it, put it aside",
   "yes book it, so so","yes book it, so-so","yes book it, just okay","yes book it, only okay",
   "yes book it, I have to go","yes book it, that is all","yes book it, nothing else","yes book it, I am done","yes book it, done here","yes book it, wrap it up","yes book it, time to go","yes book it, that will be all","yes book it, all done","yes book it, wrap up","yes book it, end of story","yes book it, chuck Thursday morning away","yes book it, put the booking aside","yes book it, that is everything","yes book it, see how we go"]),
 ...N("slot",["Thursday morning, but not Thursday","Thursday morning, throw it away","Thursday morning, so so","Thursday morning, that is all","Thursday morning, I have to go","Thursday morning, wrap it up","Thursday morning, nothing else"]),
 ...N("samconfirm",["yes cancel it, but not Friday","yes cancel it, throw it away","yes cancel it, so so","yes cancel it, that is all","yes cancel it, wrap it up"]),
 ...N("moveconfirm",["yes move it, but not Thursday","yes move it, do away with it","yes move it, just okay","yes move it, nothing else"]),
 ...N("handoff",["yes get someone, but not Thursday","yes get someone, throw it away","yes get someone, that is all","yes get someone, so so"]),
 ...N("neg",["today at three, but not today","today at three, throw it away","today at three, that is all","today at three, wrap it up"]),
 ...N("sam",["cancel it, as is please","move it to Thursday morning, as booked","cancel it, nothing different","cancel it, but not Friday","cancel it, throw it away"]),
];
/* Fresh doubt/withdrawal finals, all beats (zero rejected commits). */
const finals = ["third class","third rate","fourth class","bottom drawer","low rate","low class","far from great","far from good","far from fine","far from ideal","far from brilliant","far from top notch","far from world class","far from happy","nothing like perfect","nothing like peachy","nothing like first class","nothing like great","nowhere near perfect","nowhere near tremendous","anything but tremendous","anything but perfect","not remotely perfect","not exactly tremendous","less than perfect","less than tremendous","far from it","game is over","down on this","down on today","not up for it","not down for it","opposed to it","opposed to that","destroy it","destroy the booking","purge the booking","scrub my name","clear that","clear my name","erase the slot","wipe Thursday morning","delete Wednesday","remove my appointment","clear the appointment","erase the booking","wipe the slot","remove the slot","delete the slot","release us","free us","let me go","bye bye","finish the call","stop the call","end my call","second class please","far from sorted","nothing like sorted","down on the slot","count me right out","spot off","give it back","move nothing","change absolutely nothing","for or against","first class or second rate","tremendous or second class","up for it or down on this","same or different","early or late","good or bad","put a pin in it","sleep on it","rain check","run away",
  "but not Thursday","but not that","anything but Thursday","all but Thursday","everything but Thursday","exception of Thursday","with the exception of that","save for Thursday","saving Thursday","aside Thursday","other days fine","any other day",
  "throw it away","toss that away","chuck this away","dump it away","fling it away","throw away Thursday","toss away the booking","do away with that","away with Thursday","set that aside","put this aside","lay it aside","brush it aside","cast it aside",
  "so so","just okay","only okay","just ok","only alright","middling",
  "I have to go","I need to go","time to go","that is all","that will be all","nothing else","nothing more","I am done","all done","done here","wrap it up","wrap up","end of story","finished here"];
const beatPrefix = { confirm:"yes book it", slot:"Thursday morning", sam:"cancel it", samconfirm:"yes cancel it", moveconfirm:"yes move it", neg:"today at three", neg2:"tomorrow at three", handoff:"yes get someone", intent:"I missed my appointment", name:"Maya Patel", ref:"ends in two", jintent:"first visit", jname:"Jordan Lee", jslot:"Thursday morning", samintent:"I need to change my appointment" };
const doubt = [];
for (const [beat, prefix] of Object.entries(beatPrefix))
  finals.forEach((f, i) => { if ((i + beat.length) % 3 === 0) doubt.push([beat, `${prefix}, ${f}`, null]); });
/* Fresh leaks: except / after-event / final if-possible built from
   the new vocabulary, plus hedge frames (expect clarify). */
const leaks = [
 ...N("confirm",["yes except morning","yes except the slot","book it except Thursday","agreed except that","tremendous except Thursday","yes apart from Thursday","yes aside from that","yes other than Thursday","yes after school","yes after lunch","yes after my shift","yes after the appointment","yes when work ends","yes once my shift finishes","book it if possible","agreed if available","tremendous if possible","all in if available","sign it off if possible","count me right in if possible","yes except if possible","book it after work if possible"]),
 ...N("slot",["Thursday morning except afternoon","Thursday afternoon apart from that","Thursday morning after school","Thursday morning after my shift","Thursday afternoon after the meeting","book me down for Thursday morning except that","free up Thursday morning after work","pin down Thursday morning if my shift allows","run with Thursday morning maybe","sign off on Thursday morning subject to approval","count me right in Thursday morning for now","Thursday morning other than that"]),
 ...N("sam",["cancel it except Thursday","cancel it after work","cancel it if possible","move it to Thursday morning after my meeting","cancel it apart from that"]),
 ...N("samconfirm",["yes cancel it except that","yes cancel it after work","yes cancel it if possible","yes same appointment except Thursday"]),
 ...N("moveconfirm",["yes move it except that","yes move it after my meeting","yes move it if available"]),
 ...N("neg",["today at three except that","today at three after my meeting","agreed, if possible","today at three apart from that","count me right in today at three after work"]),
 ...N("handoff",["get someone except that","get someone after work","get someone if possible","yes get someone after my meeting"]),
 ...N("intent",["i missed my appointment except Thursday","i missed my appointment after work","rebook if possible"]),
 ...N("name",["maya patel except that","maya patel after work"]),
 ...N("ref",["ends in two except that","ends in two after my meeting","ends in two, yes if possible"]),
 ...N("jintent",["first visit except Thursday","first visit after work"]),
 ...N("jslot",["Thursday morning except that","book me down for Thursday morning after work"]),
];

/* D-22 fresh leaks: provisional / dependency / except built beyond
   the QA forms (expect clarify). */
leaks.push(
 ...N("confirm",["yes book it if you can","yes book it if you could","yes book it we will see","yes book it we shall see","yes book it so far","yes book it so far so good","yes book it up to now","yes book it when you can","yes if you have it","agreed we will see","tremendous so far","all in if you can","sign it off we will see","count me in so far","yes book it lets see","yes book it see how it goes","book it thus far","yes book it if you would"]),
 ...N("slot",["Thursday morning we will see","Thursday morning so far","Thursday afternoon up to now","Thursday morning lets see","book me down for Thursday morning we will see","pin down Thursday morning so far","Thursday morning see how it goes","earlier we will see"]),
 ...N("sam",["cancel it if you can","cancel it we will see","move it to Thursday morning so far","cancel it up to now"]),
 ...N("samconfirm",["yes cancel it if you can","yes cancel it we will see","yes cancel it so far"]),
 ...N("moveconfirm",["yes move it if you could","yes move it we shall see","yes move it up to now"]),
 ...N("neg",["today at three we will see","agreed so far","count me in up to now"]),
 ...N("handoff",["get someone if you can","get someone we will see","yes get someone so far"]),
 ...N("intent",["i missed my appointment we will see","rebook so far"]),
 ...N("name",["maya patel we will see","maya patel so far"]),
 ...N("ref",["ends in two we will see","ends in two so far"]),
 ...N("jintent",["first visit we will see","first visit so far"]),
 ...N("jslot",["Thursday morning we will see","Thursday morning up to now"]),
);

/* Fresh clear speech (expect commit; rate measured) — intensifier
   affirmations, down-idioms, sign-off, free-up, pin/tie/lock/nail,
   run-with, polite if-possible value forms, D-20 clear subset. */
const clear = [
 ...S("confirm",["count me right in","count me completely in","count me totally in","sign me right up","sign me totally up","book me right in","book me completely in","I am definitely in","I am really in","I am totally in","we are definitely in","thumbs really up","thumbs definitely up","game really on","spot really on","bang really on","locked really in","all really in","sign it off","sign that off","sign off on it","sign off on that","pin it down","tie it down","lock it down","nail it down","run with it","run with that","book me down for Thursday","write me down for Thursday","mark me down for Thursday","note me down for Thursday","jot me down for Thursday","free up Thursday morning","tremendous","first class","top notch","that works for me","perfect for me","happy with that","all in","put me down","count me in","sign me up","game on","thumbs up","spot on"]),
 ...S("samconfirm",["count me right in","sign me right up","I am definitely in","thumbs really up","game really on","sign it off","lock it down","run with it","tremendous","that works for me","could you cancel it","yes cancel it"]),
 ...S("moveconfirm",["count me right in","I am really in","thumbs definitely up","sign it off","nail it down","tremendous","perfect for me","could you move it","yes move it"]),
 ...S("neg",["count me right in","sign me totally up","I am definitely in","thumbs really up","game really on","sign it off","lock it down","run with it","tremendous","that works for me","all in","today at three"]),
 ...S("neg2",["count me right in","I am really in","thumbs really up","tremendous","all in"]),
 ...S("handoff",["count me right in","sign me right up","I am definitely in","thumbs really up","game really on","sign it off","tremendous","that works for me","all in","get someone","yes get someone"]),
 ["slot","book me down for Thursday morning","Thursday morning works"],["slot","book me down for Thursday afternoon","Thursday afternoon"],
 ["slot","write me down for Thursday morning","Thursday morning works"],["slot","write me down for Thursday afternoon","Thursday afternoon"],
 ["slot","note me down for Thursday morning","Thursday morning works"],["slot","jot me down for Thursday afternoon","Thursday afternoon"],
 ["slot","mark me down for Thursday morning","Thursday morning works"],["slot","mark me down for Thursday afternoon","Thursday afternoon"],
 ["slot","put me down for Thursday morning","Thursday morning works"],["slot","count me right in for Thursday morning","Thursday morning works"],
 ["slot","sign off on Thursday morning","Thursday morning works"],["slot","sign off on Thursday afternoon","Thursday afternoon"],
 ["slot","free up Thursday morning","Thursday morning works"],["slot","free up Thursday afternoon","Thursday afternoon"],
 ["slot","free up my Thursday morning","Thursday morning works"],["slot","pin down Thursday morning","Thursday morning works"],
 ["slot","tie down Thursday morning","Thursday morning works"],["slot","tie down Thursday afternoon","Thursday afternoon"],
 ["slot","lock down Thursday morning","Thursday morning works"],["slot","nail down Thursday morning","Thursday morning works"],
 ["slot","run with Thursday morning","Thursday morning works"],["slot","run with Thursday afternoon","Thursday afternoon"],
 ["slot","if possible Thursday morning","Thursday morning works"],["slot","Thursday morning if possible","Thursday morning works"],
 ["slot","Thursday afternoon if available","Thursday afternoon"],["slot","if available Thursday afternoon","Thursday afternoon"],
 ["slot","something sooner if possible","I need something sooner"],["slot","tremendous Thursday morning","Thursday morning works"],
 ["slot","tee me in Thursday morning","Thursday morning works"],["slot","all in Thursday afternoon","Thursday afternoon"],
 ["sam","could you cancel it","Cancel it, please"],["sam","tremendous cancel it","Cancel it, please"],
 ["sam","that works for me, move it to Thursday morning","Move it to Thursday morning"],
 ...S("intent",["i missed my appointment","i need to rebook","tremendous i missed my appointment"]),
 ...S("name",["maya patel","its maya","tremendous maya patel"]),
 ...S("ref",["ends in two","1042","tremendous ends in two"]),
 ...S("jintent",["first visit","new patient","another visit please","tremendous first visit"]),
 ...S("jname",["jordan lee","its jordan","tremendous jordan lee"]),
 ["jslot","book me down for Thursday morning","*"],["jslot","free up Thursday afternoon","*"],
 ["jslot","run with Thursday morning","*"],["jslot","sign off on Thursday morning","*"],
 ...S("samintent",["i need to change my appointment","i need to reschedule","tremendous change my appointment"]),
];

/* D-22 fresh clear speech: slot-down at confirm, sign-right-off,
   value-attached polite forms, but-not alternative, reserve
   idioms, lone wrap/end-of-story, as-is at callback-confirm is
   covered in the callback scene below. */
clear.push(
 ...S("confirm",["pin Thursday morning down","tie Thursday morning down","lock Thursday morning down","nail Thursday morning down","pin Thursday afternoon down","tie Thursday afternoon down","lock Thursday afternoon down","nail Thursday afternoon down","pin the slot down","lock my appointment down","sign it right off","sign that right off","sign right off on it","sign it really off","wrap it up","wrap it up please","end of story","actually wrap it up","no exception, book it","without exception book it","set Thursday morning aside for me","put Thursday afternoon aside for me"]),
 ...S("samconfirm",["pin Thursday morning down","sign it right off","wrap it up","end of story","yes cancel it please"]),
 ...S("moveconfirm",["tie Thursday morning down","sign that right off","wrap it up please"]),
 ...S("neg",["pin today at three down","sign it right off","wrap it up","today at three if you can"]),
 ...S("handoff",["sign it right off","wrap it up","if you can get someone please"]),
 ["slot","earlier if you have it","I need something sooner"],["slot","something sooner if you have it","I need something sooner"],
 ["slot","Thursday morning if you have it","Thursday morning works"],["slot","if you have it Thursday morning","Thursday morning works"],
 ["slot","earlier if you can","I need something sooner"],["slot","Thursday morning if you can","Thursday morning works"],
 ["slot","Thursday morning but not afternoon","Thursday morning works"],["slot","Thursday afternoon but not morning","Thursday afternoon"],
 ["slot","pin Thursday morning down","Thursday morning works"],["slot","set Thursday morning aside for me","Thursday morning works"],
 ["slot","save Thursday afternoon for me","Thursday afternoon"],["slot","earlier if possible","I need something sooner"],["slot","when you can book Thursday morning","Thursday morning works"],["slot","if you can book Thursday morning","Thursday morning works"],
 ["jslot","earlier if you have it","*"],["jslot","pin Thursday morning down","*"],
 ["sam","move it to Thursday morning but not afternoon","Move it to Thursday morning"],
 ["ref","ends in two but not three","It ends in 2 — 1042"],
 ["name","maya patel but not jordan","*"],
);

/* Corrections / alternatives / superseded doubt: final wins. */
const corr = [
 ["confirm","second class, actually tremendous","*"],["confirm","goodbye, actually yes book it","*"],
 ["confirm","delete it, actually book it","*"],["confirm","far from tremendous, actually yes book it","*"],
 ["confirm","down on it, actually count me right in","*"],["confirm","game over, actually sign me right up","*"],
 ["confirm","count me right out, actually yes book it","*"],["confirm","book it, do not cancel it","*"],
 ["samconfirm","same appointment, actually cancel it","Yes, cancel it"],
 ["samconfirm","move nothing, actually cancel it","Yes, cancel it"],
 ["slot","second class, actually Thursday afternoon","Thursday afternoon"],
 ["slot","Thursday morning no afternoon","Thursday afternoon"],
 ["slot","not Thursday morning, Thursday afternoon instead","Thursday afternoon"],
 ["slot","book Thursday afternoon, do not book Thursday morning","Thursday afternoon"],
 ["slot","Thursday morning, not afternoon","Thursday morning works"],
 ["slot","scrap Thursday morning, Thursday afternoon","Thursday afternoon"],
 ["sam","cancel it no move it to Thursday morning","Move it to Thursday morning"],
 ["sam","move it to Thursday morning no cancel it","Cancel it, please"],
 ["handoff","get someone no keep going","No, let's keep going"],
 ["handoff","goodbye, actually get someone","*"],
 ["neg","ten no three","~3:00"],["ref","not 1042, 1043","It ends in 3 — 1043"],
 ["intent","i need to rebook, actually i missed my appointment","I missed my appointment"],
 ["confirm","tremendous, actually yes book it","*"],
 ["slot","agreed Thursday morning actually Thursday afternoon","Thursday afternoon"],
];

/* D-22 corrections: superseded doubt/keep/except resolves to the
   clear final segment; distinct alternatives still resolve. */
corr.push(
 ["confirm","so so, actually yes book it","*"],["confirm","throw it away, actually book it","*"],
 ["confirm","but not Thursday, actually yes book it","*"],["confirm","we will see, actually yes book it","*"],
 ["confirm","that is all, actually yes book it","*"],["confirm","wrap it up, actually yes book it","*"],
 ["samconfirm","as is, actually cancel it","Yes, cancel it"],["samconfirm","nothing different, actually cancel it","Yes, cancel it"],
 ["moveconfirm","as booked, actually move it","*"],
 ["slot","Thursday morning but not afternoon","Thursday morning works"],
 ["slot","so so, actually Thursday afternoon","Thursday afternoon"],
 ["slot","throw it away, actually Thursday morning","Thursday morning works"],
 ["handoff","that is all, actually get someone","*"],
 ["neg","we will see, actually today at three","~3:00"],
);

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
    await matrix(page, `${beat} D-22 QA`, byBeat(qa, beat));
    await matrix(page, `${beat} doubt/withdrawal-final`, byBeat(doubt, beat));
    await matrix(page, `${beat} leaks`, byBeat(leaks, beat));
    await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
    await matrix(page, `${beat} corrections`, byBeat(corr, beat));
    if (beat === "slot") {
      for (const phrase of ["Thursday morning, but not Thursday", "Thursday morning, throw it away", "Thursday morning, that is all"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
      }
      await speak(page, "book me down for Thursday morning");
      await page.waitForTimeout(300);
      const body = await page.locator("body").innerText();
      check("voice clear book-me-down-for advances to confirm", body.includes("Yes, that's perfect"));
    } else if (beat === "confirm") {
      const before = await tickets(page);
      await speak(page, "yes book it, but not Thursday");
      await page.waitForTimeout(300);
      let body = await page.locator("body").innerText();
      let ts = await tickets(page);
      check("voice D-22 but-not-Thursday confirm stays on confirm beat",
        body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
      check("voice D-22 but-not-Thursday confirm: nothing stored/advanced",
        JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
        JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
      await speak(page, "yes book it, goodbye");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice goodbye confirm stays", body.includes("Yes, that's perfect") && /didn't match/.test(body));
      await speak(page, "count me right in");
      await page.waitForTimeout(400);
      body = await page.locator("body").innerText();
      check("voice count-me-right-in confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
      ts = await tickets(page);
      check("voice clear flow stored Thursday 10:30 slot",
        ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["today at three, we will see", "yes, that is all", "agreed, throw it away"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice neg '${phrase}' stays + clarify`,
          body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
      }
      let ts = await tickets(page);
      check("voice neg doubt: no callback/status change",
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map((t) => [t.status, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt])));
      await speak(page, "thumbs really up");
      await page.waitForTimeout(400);
      ts = await tickets(page);
      check("voice neg clear thumbs-really-up stores today-3 callback",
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
  await speak(page, "tomorrow at three, so far");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice neg2 so-far stays + clarify", body.includes("Would a callback tomorrow at 3:00 p.m.") && /didn't match/.test(body));
  await speak(page, "sign me right up");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("voice neg2 clear sign-me-right-up stores callback",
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
  await matrix(page, "sam D-22 QA", byBeat(qa, "sam"));
  await matrix(page, "sam doubt/withdrawal", byBeat(doubt, "sam"));
  await matrix(page, "sam leaks", byBeat(leaks, "sam"));
  await matrix(page, "sam clear", byBeat(clear, "sam"), { clear: true });
  await matrix(page, "sam corrections", byBeat(corr, "sam"));
  await speak(page, "cancel it, as is please");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam as-is stays, not cancelled",
    /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "could you cancel it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice sam could-you-cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await matrix(page, "samconfirm D-22 QA", byBeat(qa, "samconfirm"));
  await matrix(page, "samconfirm doubt/withdrawal", byBeat(doubt, "samconfirm"));
  await matrix(page, "samconfirm leaks", byBeat(leaks, "samconfirm"));
  await matrix(page, "samconfirm clear", byBeat(clear, "samconfirm"), { clear: true });
  await matrix(page, "samconfirm corrections", byBeat(corr, "samconfirm"));
  await speak(page, "yes, as is please");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm as-is stays, not cancelled",
    body.includes("Yes, cancel it") && /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "yes, nothing different");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm nothing-different stays, not cancelled",
    body.includes("Yes, cancel it") && ts.every((t) => t.status !== "Cancelled"));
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
  await matrix(page, "moveconfirm D-22 QA", byBeat(qa, "moveconfirm"));
  await matrix(page, "moveconfirm doubt/withdrawal", byBeat(doubt, "moveconfirm"));
  await matrix(page, "moveconfirm leaks", byBeat(leaks, "moveconfirm"));
  await matrix(page, "moveconfirm clear", byBeat(clear, "moveconfirm"), { clear: true });
  await speak(page, "yes, as booked");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice move-confirm as-booked stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- D: Jordan intent/name/slot ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jintent doubt/withdrawal", byBeat(doubt, "jintent"));
  await matrix(page, "jintent leaks", byBeat(leaks, "jintent"));
  await matrix(page, "jintent clear", byBeat(clear, "jintent"), { clear: true });
  await speak(page, "another visit please");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice jordan another-visit advances to name", body.includes("Jordan Lee"));
  await matrix(page, "jname doubt", byBeat(doubt, "jname"));
  await matrix(page, "jname clear", byBeat(clear, "jname"), { clear: true });
  await page.getByRole("button", { name: "Jordan Lee", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jslot doubt/withdrawal", byBeat(doubt, "jslot"));
  await matrix(page, "jslot leaks", byBeat(leaks, "jslot"));
  await matrix(page, "jslot clear", byBeat(clear, "jslot"), { clear: true });
  await speak(page, "Thursday morning, but not Thursday");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan but-not stays + clarify", /didn't match/.test(body));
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
  await matrix(page, "handoff D-22 QA", byBeat(qa, "handoff"));
  await matrix(page, "handoff doubt/withdrawal", byBeat(doubt, "handoff"));
  await matrix(page, "handoff leaks", byBeat(leaks, "handoff"));
  await matrix(page, "handoff clear", byBeat(clear, "handoff"), { clear: true });
  await matrix(page, "handoff corrections", byBeat(corr, "handoff"));
  await speak(page, "yes get someone, that is all");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff that-is-all stays + clarify", /didn't match/.test(body));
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
  for (const phrase of ["yes, but not Thursday", "yes, throw it away", "agreed, so so", "tremendous, that is all"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback booked '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback booked doubt: still Scheduled", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "count me right in");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked count-me-right-in confirms", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  for (const phrase of ["book Thursday, but not Thursday", "agreed book Thursday, throw it away", "book Thursday, we will see"]) {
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
