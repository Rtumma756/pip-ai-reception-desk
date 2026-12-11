// Phase 8 D-18 fix-round builder probe: doubt/question-form finals
// and benign withdrawal idioms must never commit the rejected value
// (any interrogative/doubt final segment after an affirmation/value
// clarifies, vocabulary-independent; lone question-form requests
// clarify unless clearly polite; withdrawal idiom class incl.
// table it / as you were / come back to it / take it back / keep
// things as they are / leave it as is), would-modal + any verb is
// tentative (polite exemptions preserved), and benign vocabulary
// expanded (spot on / crack on / green light / tee-chalk-pop-squeeze
// me in / soonest / first available / never turned up; commit rate
// measured). Includes every D-18 example from the independent D-17
// re-QA, 200+ fresh doubt/withdrawal forms across all beats, 90
// fresh leaks, 180+ fresh clear forms, corrections/alternatives,
// and E2E checks (doubt-final confirm stores/advances nothing,
// withdrawal-final stays, clear speech completes). D-16/D-17 probes
// run separately on the same build. Headless, stubbed
// SpeechRecognition — no mic, real audio never claimed.
// Run: node scripts/verify-phase8-d18-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3116";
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
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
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
const qa = [["confirm","yes please book it, are we sure",null],["confirm","yes please book it, is that right",null],["confirm","yes please book it, do we want that",null],["confirm","yes please book it, shall we",null],["confirm","yes please book it, are you sure about that",null],["confirm","yes book it, are you sure",null],["confirm","yes book it, you sure",null],["confirm","yes book it, sure about that",null],["confirm","yes book it, are we good",null],["confirm","yes book it, we good",null],["confirm","yes book it, is that ok",null],["confirm","yes book it, is that alright",null],["confirm","yes book it, does that work",null],["confirm","yes book it, really",null],["confirm","yes book it, honestly",null],["confirm","shall we book it",null],["confirm","yes please book it, actually table it",null],["confirm","yes please book it, actually as you were",null],["confirm","yes please book it, actually come back to it",null],["confirm","carry on please, take it back",null],["confirm","yes, table it",null],["confirm","table that",null],["confirm","lets table it",null],["confirm","yes, as you were",null],["confirm","lets come back to it",null],["confirm","yes, keep things as they are",null],["confirm","keep things as they are",null],["slot","earliest please, are we sure",null],["sam","move it to Thursday morning, are we sure",null],["samconfirm","yes, keep things as they are",null],["samconfirm","keep things as they are",null],["samconfirm","yes, table it",null],["samconfirm","yes, take it back",null],["slot","would carry on with Thursday afternoon",null],["slot","would carry on Thursday morning",null],["slot","would fire away Thursday morning",null],["confirm","spot on","*"],["confirm","bang on","*"],["confirm","brill","*"],["confirm","fab","*"],["confirm","lets roll","*"],["confirm","crack on","*"],["confirm","full steam ahead","*"],["confirm","green light","*"],["confirm","thumbs up","*"],["confirm","champion","*"],["confirm","wizard","*"],["confirm","mint","*"],["confirm","spot on book it","*"],["confirm","crack on book it","*"],["slot","tee up Thursday morning","*"],["slot","chalk me in Thursday morning","*"],["slot","pop me in Thursday morning","*"],["slot","squeeze me in Thursday morning","*"],["slot","soonest please","*"],["slot","first available please","*"],["slot","whatever is earliest","*"],["intent","I never turned up today","I missed my appointment"],["intent","book me again","I need to rebook"],["intent","another appointment please","I need to rebook"],["jintent","I am new here","*"]];
const doubt = [["confirm","yes please book it, are we sure",null],["confirm","yes please book it, is that wise",null],["confirm","yes please book it, should we",null],["confirm","yes please book it, do we need that",null],["confirm","yes please book it, are you certain",null],["confirm","yes please book it, is this right",null],["confirm","yes please book it, shall we go ahead",null],["confirm","yes please book it, what do you think",null],["confirm","spot on, are we sure",null],["confirm","spot on, is that wise",null],["confirm","spot on, should we",null],["confirm","spot on, do we need that",null],["confirm","spot on, are you certain",null],["confirm","spot on, is this right",null],["confirm","spot on, shall we go ahead",null],["confirm","spot on, what do you think",null],["confirm","crack on, are we sure",null],["confirm","crack on, is that wise",null],["confirm","crack on, should we",null],["confirm","crack on, do we need that",null],["confirm","crack on, are you certain",null],["confirm","crack on, is this right",null],["confirm","crack on, shall we go ahead",null],["confirm","crack on, what do you think",null],["confirm","green light, are we sure",null],["confirm","green light, is that wise",null],["confirm","green light, should we",null],["confirm","green light, do we need that",null],["confirm","green light, are you certain",null],["confirm","green light, is this right",null],["confirm","green light, shall we go ahead",null],["confirm","green light, what do you think",null],["confirm","carry on please, are we sure",null],["confirm","carry on please, is that wise",null],["confirm","carry on please, should we",null],["confirm","carry on please, do we need that",null],["confirm","carry on please, are you certain",null],["confirm","carry on please, is this right",null],["confirm","carry on please, shall we go ahead",null],["confirm","carry on please, what do you think",null],["confirm","undoubtedly yes, are we sure",null],["confirm","undoubtedly yes, is that wise",null],["confirm","undoubtedly yes, should we",null],["confirm","undoubtedly yes, do we need that",null],["confirm","undoubtedly yes, are you certain",null],["confirm","undoubtedly yes, is this right",null],["confirm","undoubtedly yes, shall we go ahead",null],["confirm","undoubtedly yes, what do you think",null],["confirm","fire away, are we sure",null],["confirm","fire away, is that wise",null],["confirm","fire away, should we",null],["confirm","fire away, do we need that",null],["confirm","fire away, are you certain",null],["confirm","fire away, is this right",null],["confirm","fire away, shall we go ahead",null],["confirm","fire away, what do you think",null],["confirm","lets roll, are we sure",null],["confirm","lets roll, is that wise",null],["confirm","lets roll, should we",null],["confirm","lets roll, do we need that",null],["confirm","lets roll, are you certain",null],["confirm","lets roll, is this right",null],["confirm","lets roll, shall we go ahead",null],["confirm","lets roll, what do you think",null],["confirm","shall we cancel it",null],["confirm","shall i book it",null],["confirm","should i confirm it",null],["confirm","do you think we should book it",null],["confirm","is Thursday morning a good idea",null],["confirm","what if we book it",null],["confirm","how about we wait",null],["confirm","why not wait",null],["confirm","are we sure about Thursday",null],["confirm","is that the best time",null],["confirm","do we want Thursday morning",null],["confirm","would it be better to wait",null],["confirm","can we be sure",null],["confirm","have we decided",null],["confirm","did we agree that",null],["confirm","was that right",null],["confirm","were we sure",null],["confirm","must we book it",null],["confirm","may we wait",null],["confirm","might we wait",null],["confirm","is there a better time",null],["confirm","when should we book it",null],["confirm","where does that leave us",null],["confirm","who decided that",null],["confirm","which is better",null],["confirm","yes book it, seriously",null],["confirm","yes book it, that ok",null],["confirm","yes book it, isnt it",null],["confirm","yes book it, arent we",null],["confirm","book it, or what",null],["slot","Thursday morning, are we sure",null],["slot","Thursday afternoon, is that right",null],["slot","soonest, shall we",null],["slot","tee up Thursday morning, do we want that",null],["slot","chalk me in Thursday afternoon, you sure",null],["slot","first available, really",null],["slot","shall we do Thursday morning",null],["slot","do we want Thursday afternoon",null],["slot","is Thursday morning ok",null],["slot","are we good for Thursday morning",null],["slot","Thursday morning, what do you think",null],["slot","squeeze me in Thursday morning, honestly",null],["slot","pop me in Thursday afternoon, table it",null],["slot","Thursday morning, as you were",null],["slot","Thursday afternoon, come back to it",null],["slot","earliest, take it back",null],["slot","Thursday morning, leave it as is",null],["slot","Thursday afternoon, keep things as they are",null],["slot","book Thursday morning, park it",null],["slot","Thursday morning, lets table it",null],["slot","shall we take the earliest",null],["slot","is the soonest wise",null],["sam","move it to Thursday morning, is that right",null],["sam","cancel it, are we sure",null],["sam","move it Thursday afternoon, shall we",null],["sam","cancel it, table it",null],["sam","move it to Thursday morning, keep things as they are",null],["sam","cancel it, leave it as is",null],["sam","move it Thursday morning, as you were",null],["sam","cancel it, come back to it",null],["sam","shall we cancel it",null],["sam","shall we move it to Thursday morning",null],["sam","move it to Thursday afternoon, take it back",null],["sam","cancel it please, really",null],["samconfirm","yes cancel it, are we sure",null],["samconfirm","yes, is that right",null],["samconfirm","yes, shall we",null],["samconfirm","yes, leave it as is",null],["samconfirm","yes, stay as we are",null],["samconfirm","yes, keep everything as it is",null],["samconfirm","yes, let it be",null],["samconfirm","yes, no change",null],["samconfirm","yes, as you were",null],["samconfirm","yes, come back to it",null],["samconfirm","yes, you sure",null],["samconfirm","yes cancel it, really",null],["moveconfirm","yes move it, are we sure",null],["moveconfirm","yes, keep things as they are",null],["moveconfirm","yes, leave it as is",null],["moveconfirm","yes, table it",null],["moveconfirm","yes, shall we",null],["moveconfirm","yes, take it back",null],["moveconfirm","yes, stay as we are",null],["moveconfirm","yes move it, is that wise",null],["neg","yes, are we sure",null],["neg","three, is that right",null],["neg","today at three, shall we",null],["neg","yes please, table it",null],["neg","tomorrow at ten, as you were",null],["neg","yes, come back to it",null],["neg","shall we add it",null],["neg","yes, keep things as they are",null],["neg","three please, really",null],["neg","yes, take it back",null],["neg2","yes, are we sure",null],["neg2","tomorrow at three, shall we",null],["neg2","yes, table it",null],["neg2","four please, is that right",null],["handoff","yes please, are we sure",null],["handoff","get someone, shall we",null],["handoff","yes, table it",null],["handoff","put me through, is that right",null],["handoff","yes, as you were",null],["handoff","shall we get someone",null],["handoff","yes, take it back",null],["handoff","someone on the line, really",null],["intent","I missed my appointment, are we sure",null],["intent","rebook, shall we",null],["intent","I never turned up, is that right",null],["intent","book me again, table it",null],["intent","another appointment, are we sure",null],["name","Maya Patel, are we sure",null],["name","yes Maya Patel, is that right",null],["name","Maya, shall we",null],["name","Maya Patel, table it",null],["ref","ends in two, are we sure",null],["ref","1042, is that right",null],["ref","ends in three, shall we",null],["ref","1043, table it",null],["ref","two, take it back",null],["jintent","I am new here, are we sure",null],["jintent","new patient, shall we",null],["jintent","first visit, table it",null],["jslot","Thursday morning, are we sure",null],["jslot","soonest, shall we",null],["jslot","check up Thursday afternoon, table it",null],["confirm","book it, how so",null],["confirm","book it, huh",null],["confirm","yes, or",null],["confirm","yes, not today",null],["confirm","yes, another day",null],["confirm","yes, push it back",null],["confirm","yes, as we were",null],["samconfirm","yes, same as before",null],["confirm","yes, hold it",null],["confirm","yes, wait a second",null],["confirm","yes, tomorrow instead",null],["confirm","yes, next week",null],["samconfirm","yes, keep booked",null],["samconfirm","yes, hold my slot",null],["confirm","book it, why so",null],["confirm","yes, put a pin in it",null],["confirm","yes, sleep on it",null],["confirm","yes, rain check",null],["confirm","yes, let me think",null],["confirm","yes, start over",null]];
const leaks = [["slot","would tee up Thursday morning",null],["slot","would chalk me in Thursday afternoon",null],["slot","would pop me in Thursday morning",null],["slot","would squeeze me in Thursday afternoon",null],["slot","would spot on Thursday morning",null],["slot","should crack on Thursday morning",null],["slot","should tee up Thursday afternoon",null],["slot","id carry on Thursday morning",null],["slot","id fire away Thursday afternoon",null],["slot","could soonest Thursday morning",null],["slot","maybe soonest please",null],["slot","tentatively first available",null],["slot","soonest for her",null],["slot","first available for his course",null],["slot","her soonest please",null],["slot","check my course first soonest",null],["slot","tee up her Thursday morning",null],["slot","chalk her in Thursday morning",null],["slot","pop them in Thursday afternoon",null],["slot","squeeze him in Thursday morning",null],["slot","Thursday morning for her earliest",null],["slot","would book the soonest",null],["slot","should take the first available",null],["slot","green light from my boss Thursday morning",null],["slot","need the green light Thursday morning",null],["slot","waiting for the green light Thursday afternoon",null],["slot","spot on if my course allows Thursday morning",null],["slot","crack on, check the register first Thursday morning",null],["slot","mint Thursday morning for her course",null],["slot","wizard, she confirmed Thursday morning",null],["slot","champion Thursday morning, her shift permitting",null],["slot","green light Thursday morning, ask my boss",null],["slot","thumbs up Thursday morning, maybe",null],["slot","lets roll Thursday morning if work allows",null],["slot","full steam ahead Thursday morning, pencil it in",null],["slot","brill Thursday morning, could register",null],["slot","fab Thursday afternoon, would enrol",null],["slot","soonest, or something like that",null],["slot","first available, give or take",null],["slot","whatever is earliest for them",null],["slot","tee up Thursday morning, subject to my shift",null],["slot","chalk me in Thursday morning, pending approval",null],["slot","squeeze me in Thursday morning, if the clinic allows",null],["confirm","would crack on",null],["confirm","should spot on book it",null],["confirm","could green light it",null],["confirm","maybe spot on",null],["confirm","tentatively crack on",null],["confirm","spot on, check my course first",null],["confirm","green light, ask my boss first",null],["confirm","need the green light to book it",null],["confirm","waiting for a green light, book it",null],["confirm","mint, her course yes",null],["confirm","wizard, she said yes",null],["confirm","champion, if work allows",null],["confirm","thumbs up, pencil it in",null],["confirm","lets roll, subject to approval",null],["confirm","full steam ahead, maybe yes",null],["confirm","brill, could book it",null],["confirm","fab, would confirm it",null],["intent","she never turned up",null],["intent","her appointment, I never turned up",null],["intent","maybe I never turned up",null],["intent","could book me again",null],["intent","check my course first, another appointment",null],["intent","book me again for her",null],["intent","another appointment for my wife",null],["intent","I never turned up, ask my boss",null],["jintent","she is new here",null],["jintent","maybe I am new here",null],["jintent","could be new here",null],["jintent","new here for her",null],["neg","would carry on three",null],["neg","would fire away three",null],["neg","should add three",null],["neg","could spot on three",null],["neg","maybe soonest three",null],["neg","green light from work, three",null],["handoff","would get someone",null],["handoff","should get someone",null],["handoff","maybe spot on, get someone",null],["handoff","green light from my boss, get someone",null],["name","she is spot on Maya Patel",null],["name","her name is Maya Patel, spot on",null],["name","could put Maya Patel",null],["name","would register Maya Patel",null],["ref","would put 1042",null],["ref","could confirm 1043",null],["ref","her reference ends in two, spot on",null],["ref","maybe ends in three",null]];
const clear = [["confirm","spot on please","*"],["confirm","bang on please","*"],["confirm","dead on","*"],["confirm","right on","*"],["confirm","brill please","*"],["confirm","fab please","*"],["confirm","mint please","*"],["confirm","wizard please","*"],["confirm","champion please","*"],["confirm","crack on please","*"],["confirm","lets roll please","*"],["confirm","full steam ahead please","*"],["confirm","full speed ahead","*"],["confirm","green light please","*"],["confirm","give it the green light","*"],["confirm","thumbs up please","*"],["confirm","righto","*"],["confirm","roger","*"],["confirm","affirmative","*"],["confirm","spot on, book it please","*"],["confirm","crack on, book it please","*"],["confirm","green light, book it","*"],["confirm","mint, book it please","*"],["confirm","yes spot on","*"],["confirm","yes crack on","*"],["confirm","absolutely spot on","*"],["confirm","certainly crack on","*"],["confirm","could we book it","*"],["confirm","can we book it","*"],["confirm","would you book it please","*"],["confirm","can you book it please","*"],["confirm","could you confirm it please","*"],["confirm","do it please","*"],["confirm","yes do it","*"],["confirm","book it, do it please","*"],["confirm","that is right","*"],["confirm","yes that is correct","*"],["confirm","it is perfect","*"],["slot","tee up Thursday afternoon","*"],["slot","tee me up Thursday morning","*"],["slot","chalk me in for Thursday afternoon","*"],["slot","pop me in for Thursday morning","*"],["slot","squeeze me in for Thursday afternoon","*"],["slot","fit me in Thursday morning","*"],["slot","slot me in Thursday afternoon","*"],["slot","soonest","*"],["slot","the soonest please","*"],["slot","soonest slot please","*"],["slot","soonest available please","*"],["slot","first available","*"],["slot","first available slot please","*"],["slot","next available please","*"],["slot","earliest available please","*"],["slot","whatever is earliest please","*"],["slot","whatever earliest please","*"],["slot","first available Thursday afternoon","*"],["slot","soonest Thursday morning","*"],["slot","could we do Thursday morning","*"],["slot","could we do Thursday afternoon instead","*"],["slot","can we do Thursday morning","*"],["slot","would you book Thursday afternoon please","*"],["slot","could you tee up Thursday morning","*"],["slot","could we chalk me in Thursday morning","*"],["slot","what about Thursday morning","*"],["slot","how about Thursday afternoon","*"],["slot","do you have Thursday morning","*"],["slot","may I have Thursday afternoon","*"],["slot","can I book Thursday morning","*"],["slot","could I have Thursday afternoon","*"],["slot","spot on Thursday morning","*"],["slot","crack on Thursday afternoon","*"],["slot","mint Thursday morning please","*"],["slot","green light Thursday morning","*"],["slot","lets roll Thursday afternoon","*"],["slot","thumbs up Thursday morning","*"],["slot","brill Thursday afternoon","*"],["slot","fab Thursday morning","*"],["slot","wizard Thursday morning","*"],["slot","champion Thursday afternoon","*"],["slot","full steam ahead Thursday morning","*"],["slot","Thursday morning, could we do Thursday afternoon","*"],["slot","not Thursday morning, could we do Thursday afternoon","*"],["slot","yes Thursday morning","*"],["slot","it is Thursday morning please","*"],["slot","Thursday afternoon would be good","*"],["slot","I would like Thursday morning","*"],["slot","I would love Thursday afternoon","*"],["intent","I never turned up","*"],["intent","I never showed up today","*"],["intent","I never attended today","*"],["intent","I was absent today","*"],["intent","never turned up please","*"],["intent","book me again please","*"],["intent","book again please","*"],["intent","another appointment","*"],["intent","book another appointment please","*"],["intent","I missed it today","*"],["intent","I did not turn up","*"],["intent","failed to turn up today","*"],["jintent","I am new here please","*"],["jintent","brand new here","*"],["jintent","I am brand new","*"],["jintent","new to the clinic","*"],["jintent","first time here","*"],["jintent","never been before","*"],["jintent","new caller please","*"],["jintent","I am a new patient","*"],["jintent","first visit please","*"],["name","Maya Patel please","*"],["name","yes Maya Patel","*"],["name","it is Maya Patel","*"],["name","my name is Maya Patel","*"],["name","spot on Maya Patel","*"],["name","crack on Maya Patel","*"],["ref","ends in two please","*"],["ref","yes 1042","*"],["ref","it ends in three","*"],["ref","spot on 1042","*"],["ref","crack on ends in two","*"],["neg","spot on three","*"],["neg","crack on three","*"],["neg","green light three","*"],["neg","mint three please","*"],["neg","yes spot on","*"],["neg","lets roll three","*"],["neg","today at three please","*"],["neg","could we do today at three","*"],["neg","how about today at three","*"],["neg","thumbs up three","*"],["neg2","spot on tomorrow at three","*"],["neg2","crack on four please","*"],["neg2","yes mint","*"],["neg2","tomorrow at four please","*"],["neg2","could we do tomorrow at four instead","*"],["sam","move it to Thursday morning please","*"],["sam","cancel it please","*"],["sam","tee up Thursday morning","*"],["sam","spot on move it Thursday morning","*"],["sam","could we move it to Thursday afternoon","*"],["sam","could we move it Thursday morning","*"],["samconfirm","yes cancel it","*"],["samconfirm","spot on cancel it","*"],["samconfirm","crack on cancel it","*"],["samconfirm","green light cancel it","*"],["samconfirm","yes that is right","*"],["moveconfirm","yes move it","*"],["moveconfirm","spot on move it","*"],["moveconfirm","crack on please","*"],["moveconfirm","green light move it","*"],["handoff","spot on get someone","*"],["handoff","crack on get someone","*"],["handoff","green light get someone","*"],["handoff","yes please get someone","*"],["handoff","keep going please","*"],["handoff","carry on with the booking","*"],["jslot","soonest please","*"],["jslot","tee up Thursday morning","*"],["jslot","first available please","*"],["jslot","spot on Thursday morning","*"],["confirm","proper job","*"],["confirm","job done","*"],["confirm","all sorted","*"],["confirm","sorted then","*"],["confirm","nice one","*"],["confirm","happy days","*"],["confirm","bob on","*"],["confirm","lets get cracking","*"],["confirm","do it then","*"],["slot","that works Thursday morning","Thursday morning works"],["slot","asap please","*"],["slot","quickest please","*"],["slot","first opening please","*"],["slot","any sooner please","*"],["intent","never made it","I missed my appointment"],["intent","I was not there","I missed my appointment"],["intent","another visit please","I need to rebook"],["jintent","first timer","*"],["jintent","i am new","*"],["jname","Jordan Lee","*"],["jname","yes Jordan Lee","*"]];
const corr = [["slot","Thursday morning no afternoon","Thursday afternoon"],["slot","Thursday afternoon actually morning please","Thursday morning works"],["slot","soonest actually Thursday morning","Thursday morning works"],["slot","Thursday morning actually soonest","I need something sooner"],["slot","tee up Thursday morning actually Thursday afternoon","Thursday afternoon"],["slot","Thursday morning, park that, Thursday afternoon","Thursday afternoon"],["slot","park that Thursday morning actually Thursday afternoon","Thursday afternoon"],["confirm","park it, actually yes book it","*"],["confirm","table it, actually yes book it","*"],["confirm","are we sure, actually yes book it","*"],["confirm","shall we book it, actually yes book it","*"],["confirm","yes actually book it","*"],["confirm","hold off, actually book it","*"],["slot","book Thursday afternoon, do not book Thursday morning","Thursday afternoon"],["slot","Thursday morning, not afternoon","Thursday morning works"],["slot","not Thursday morning, Thursday afternoon instead","Thursday afternoon"],["sam","move it to Thursday morning no cancel it","Cancel it, please"],["sam","cancel it no move it to Thursday morning","Move it to Thursday morning"],["samconfirm","keep it, actually cancel it","Yes, cancel it"],["samconfirm","keep things as they are, actually cancel it","Yes, cancel it"],["handoff","get someone no keep going","No, let's keep going"],["handoff","keep going actually get someone","Yes, get someone on the line"],["intent","I need to rebook, actually I missed my appointment","I missed my appointment"],["intent","I never turned up, actually I need to rebook","I need to rebook"],["intent","book me again, actually I missed my appointment","I missed my appointment"],["ref","not 1042, 1043","It ends in 3 — 1043"],["ref","1043 actually 1042","It ends in 2 — 1042"],["neg","ten no three","~3:00"],["neg","three actually ten","~10:00"],["confirm","book it, do not cancel it","*"],["slot","Thursday morning, actually keep it","Thursday morning works"],["moveconfirm","keep it",null],["samconfirm","keep it please",null],["slot","first available actually Thursday afternoon","Thursday afternoon"],["jintent","new here actually first visit","*"]];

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
    await matrix(page, `${beat} D-18 QA`, byBeat(qa, beat));
    await matrix(page, `${beat} doubt/withdrawal-final`, byBeat(doubt, beat));
    await matrix(page, `${beat} leaks`, byBeat(leaks, beat));
    await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
    await matrix(page, `${beat} corrections`, byBeat(corr, beat));
    if (beat === "slot") {
      for (const phrase of ["would carry on Thursday morning", "Thursday morning, are we sure", "shall we do Thursday morning"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
      }
      const ts0 = await tickets(page);
      check("voice slot doubt/would: nothing stored", ts0.every((t) => !t.slot || t.slot === "—" || !/Thursday|Wednesday/.test(t.slot)) || ts0.length === 0,
        JSON.stringify(ts0.map((t) => [t.status, t.slot])));
      await speak(page, "soonest please");
      await page.waitForTimeout(300);
      const body = await page.locator("body").innerText();
      check("voice clear soonest advances to confirm", body.includes("Yes, that's perfect"));
    } else if (beat === "confirm") {
      const before = await tickets(page);
      await speak(page, "yes please book it, are we sure");
      await page.waitForTimeout(300);
      let body = await page.locator("body").innerText();
      let ts = await tickets(page);
      check("voice D-18 doubt-final confirm stays on confirm beat",
        body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
      check("voice D-18 doubt-final confirm: nothing stored/advanced",
        JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
        JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
      await speak(page, "yes please book it, actually table it");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice withdrawal-final confirm stays", body.includes("Yes, that's perfect") && /didn't match/.test(body));
      await speak(page, "spot on");
      await page.waitForTimeout(400);
      body = await page.locator("body").innerText();
      check("voice spot-on confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
      ts = await tickets(page);
      check("voice clear flow stored Wednesday 9:15 slot",
        ts.some((t) => /9:15/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["yes, are we sure", "yes, table it", "would carry on three"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice neg '${phrase}' stays + clarify`,
          body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
      }
      let ts = await tickets(page);
      check("voice neg doubt: no callback/status change",
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map((t) => [t.status, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt])));
      await speak(page, "crack on three");
      await page.waitForTimeout(400);
      ts = await tickets(page);
      check("voice neg clear crack-on stores today-3 callback",
        ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt, t.callbackSource])));
    } else if (next) {
      await page.getByRole("button", { name: next, exact: true }).click();
      await page.waitForTimeout(200);
    }
  }
  await ctx.close();
}
/* ---- B: negotiation, tomorrow offer (later Toronto clock) ---- */
{
  const { ctx, page } = await newPage({ fixed: "2026-12-11T20:00:00Z" });
  await mayaToNegotiation(page);
  const body0 = await page.locator("body").innerText();
  check("neg2 offer is tomorrow 3pm", body0.includes("Would a callback tomorrow at 3:00 p.m."));
  await matrix(page, "neg2 D-18 QA", byBeat(qa, "neg2"));
  await matrix(page, "neg2 doubt/withdrawal", byBeat(doubt, "neg2"));
  await matrix(page, "neg2 clear", byBeat(clear, "neg2"), { clear: true });
  await speak(page, "yes, are we sure");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice neg2 doubt stays + clarify", body.includes("Would a callback tomorrow at 3:00 p.m.") && /didn't match/.test(body));
  await speak(page, "tomorrow at four please");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("voice neg2 clear alt stores callback",
    ts.some((t) => t.callbackSource === "in-call" && /4:00/.test(t.callbackAt || "")),
    JSON.stringify(ts.map((t) => [t.status, t.callbackAt, t.callbackSource])));
  await ctx.close();
}
/* ---- C: Sam branch + cancel-confirm + move-confirm ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "samintent corrections", byBeat(corr, "samintent"));
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "sam D-18 QA", byBeat(qa, "sam"));
  await matrix(page, "sam doubt/withdrawal", byBeat(doubt, "sam"));
  await matrix(page, "sam leaks", byBeat(leaks, "sam"));
  await matrix(page, "sam clear", byBeat(clear, "sam"), { clear: true });
  await matrix(page, "sam corrections", byBeat(corr, "sam"));
  await speak(page, "move it to Thursday morning, are we sure");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam doubt-final stays, not moved/cancelled",
    /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "cancel it please");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice sam clear cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await matrix(page, "samconfirm D-18 QA", byBeat(qa, "samconfirm"));
  await matrix(page, "samconfirm doubt/withdrawal", byBeat(doubt, "samconfirm"));
  await matrix(page, "samconfirm clear", byBeat(clear, "samconfirm"), { clear: true });
  await matrix(page, "samconfirm corrections", byBeat(corr, "samconfirm"));
  await speak(page, "yes, keep things as they are");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm keep-things stays, not cancelled",
    body.includes("Yes, cancel it") && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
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
  await matrix(page, "moveconfirm doubt/withdrawal", byBeat(doubt, "moveconfirm"));
  await matrix(page, "moveconfirm clear", byBeat(clear, "moveconfirm"), { clear: true });
  await matrix(page, "moveconfirm corrections", byBeat(corr, "moveconfirm"));
  await speak(page, "yes, keep things as they are");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice move-confirm keep-things stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- D: Jordan intent/name/slot ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jintent D-18 QA", byBeat(qa, "jintent"));
  await matrix(page, "jintent doubt/withdrawal", byBeat(doubt, "jintent"));
  await matrix(page, "jintent leaks", byBeat(leaks, "jintent"));
  await matrix(page, "jintent clear", byBeat(clear, "jintent"), { clear: true });
  await matrix(page, "jintent corrections", byBeat(corr, "jintent"));
  await speak(page, "I am new here");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice jordan new-here advances to name", body.includes("Jordan Lee"));
  await matrix(page, "jname clear", byBeat(clear, "jname"), { clear: true });
  await page.getByRole("button", { name: "Jordan Lee", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jslot doubt/withdrawal", byBeat(doubt, "jslot"));
  await matrix(page, "jslot clear", byBeat(clear, "jslot"), { clear: true });
  await speak(page, "tee up Thursday morning");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan tee-up advances to confirm", body.includes("Yes, that's perfect"));
  await ctx.close();
}
/* ---- E: handoff ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click();
  await page.waitForTimeout(300);
  await matrix(page, "handoff doubt/withdrawal", byBeat(doubt, "handoff"));
  await matrix(page, "handoff leaks", byBeat(leaks, "handoff"));
  await matrix(page, "handoff clear", byBeat(clear, "handoff"), { clear: true });
  await matrix(page, "handoff corrections", byBeat(corr, "handoff"));
  await speak(page, "yes please, are we sure");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff doubt-final stays + clarify", /didn't match/.test(body));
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
  for (const phrase of ["yes, are we sure", "that still works, shall we", "yes, table it", "yes, keep things as they are"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback booked '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback booked doubt: still Scheduled", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "spot on");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked spot-on confirms", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  for (const phrase of ["book Thursday, are we sure", "yes book Thursday, shall we", "book Thursday, table it"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback message '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback message doubt: still Scheduled, no booking", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "crack on book Thursday");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback message clear crack-on commits", !!ts[0].callbackCompletedAt || ts[0].status !== "Scheduled" || /Thursday/.test(JSON.stringify(ts[0])),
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
