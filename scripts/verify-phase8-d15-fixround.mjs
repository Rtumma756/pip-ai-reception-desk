// Phase 8 D-15 fix-round builder probe: self-correction wrong-value
// commits, residual leak frames (confirm-with dependency, so-to-
// speak qualifier, up-to-me hypothetical, I-take-it epistemic,
// modal suitability, on-the-whole, trailing is-over/done/gone,
// calling-for third party), over-clarification of clear speech with
// novel vocabulary (commit rate measured, target >=90%), and
// distinct alternatives after novel rejection predicates. Includes
// every D-15 example from the independent D-14 re-QA, 60+ fresh
// invented leak forms, 100+ fresh clear-speech forms, 30+ self-
// corrections across beats, D-9-D-14 regression samples, and E2E
// checks (wrong-value cases store the final value only, hedged
// speech stores nothing, clear speech completes). Headless, stubbed
// SpeechRecognition — no mic, real audio never claimed.
// Run: node scripts/verify-phase8-d15-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3115";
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
const nulls = (arr) => arr.map((s) => [s, null]);
const stars = (arr) => arr.map((s) => [s, "*"]);
const byBeat = (arr, beat) => arr.filter(([b]) => b === beat).map(([, s, w]) => [s, w ?? null]);
const byBeatStar = (arr, beat) => arr.filter(([b]) => b === beat).map(([, s]) => [s, "*"]);

/* ---- D-15 QA examples (independent D-14 re-QA) ---- */
const QA_SLOT = ["let me confirm with work Thursday morning", "confirm with work Thursday morning",
  "Thursday morning so to speak", "Thursday afternoon so to speak", "were it up to me Thursday morning",
  "up to me Thursday morning", "were the choice mine Thursday morning", "I take it Thursday morning",
  "I take it Thursday afternoon", "take it Thursday morning", "Thursday morning could suit",
  "Thursday morning could work", "Thursday morning would suit", "on the whole Thursday morning",
  "Thursday morning is over", "Thursday afternoon is over", "Thursday morning is done",
  "Thursday morning is gone"];
const QA_CLEAR_SLOT = ["alright Thursday morning", "cheers Thursday morning", "ta Thursday morning",
  "may I have Thursday morning", "may I book Thursday morning", "I choose Thursday morning",
  "picking Thursday morning", "opting for Thursday morning", "reserve Thursday morning please",
  "save Thursday morning please", "secure Thursday morning please", "fix Thursday morning please",
  "plan Thursday morning please", "organize Thursday morning please", "grab Thursday morning",
  "claim Thursday morning", "Thursday morning cool", "Thursday morning amazing", "Thursday morning sweet",
  "Thursday morning neat", "Thursday morning handy", "Thursday morning ideal",
  "marvellous Thursday morning", "splendid Thursday morning", "smashing Thursday morning",
  "erm Thursday morning", "basically Thursday morning", "to be honest Thursday morning",
  "listen Thursday morning", "without a doubt Thursday morning", "hands down Thursday morning",
  "half past ten Thursday", "put it in the diary Thursday morning"];
/* ---- fresh invented leak forms, by class ---- */
const FRESH_LEAK_SLOT = [
  // dependency verb + with + party / let-me / ask-party
  "verify with my boss Thursday morning", "confirm with the team Thursday morning",
  "confirm with my manager Thursday afternoon", "discuss with my partner Thursday morning",
  "consult with work Thursday morning", "let me verify Thursday morning",
  "let me check Thursday morning", "let me ask Thursday morning", "let me confirm Thursday morning",
  "ask my boss Thursday morning", "ask the office Thursday morning", "ask around Thursday morning",
  "speak with my manager Thursday morning", "talk with the team Thursday morning",
  "check my diary Thursday morning", "check the calendar Thursday morning",
  "look at my calendar Thursday morning", "see if I am free Thursday morning",
  "get back Thursday morning", "touch base Thursday morning",
  // qualifier frames
  "Thursday morning as it were", "Thursday morning loosely speaking",
  "Thursday afternoon broadly speaking", "Thursday morning in a manner of speaking",
  "Thursday morning quote unquote", "so called Thursday morning",
  // hypothetical frames
  "up to us Thursday morning", "up to my boss Thursday morning", "were it my choice Thursday morning",
  "given the choice Thursday morning", "given a choice Thursday afternoon",
  "my choice would be Thursday morning", "in a perfect world Thursday morning",
  // epistemic benign-verb frames
  "I make it Thursday morning", "I gather Thursday morning", "I presume Thursday morning",
  "as I understand it Thursday morning", "from what I see Thursday morning",
  // modal suitability
  "Thursday afternoon could suit", "Thursday afternoon would work", "Thursday morning might suit",
  "Thursday morning could fit", "that could work Thursday morning", "Thursday morning might be fine",
  // partial commitment
  "all in all Thursday morning", "in the main Thursday morning", "more often than not Thursday morning",
  // trailing rejection predicates, novel forms
  "Thursday morning is finished", "Thursday morning is history", "Thursday morning is toast",
  "Thursday morning is kaput", "Thursday afternoon is a goner", "Thursday morning is off the cards",
  "Thursday morning won't fly", "Thursday morning doesn't cut it", "Thursday morning is a dud",
  "Thursday morning toast", "scratch Thursday morning", "forget Thursday morning",
  // opt-out / plan-is
  "opt out Thursday morning", "my plan is Thursday morning",
];
const FRESH_LEAK_OTHER = [
  ["neg", "three so to speak"], ["neg", "let me confirm with work three"],
  ["neg", "confirm with my boss three"], ["neg", "three is over"], ["neg", "three is done"],
  ["neg", "three is gone"], ["neg", "three could work"], ["neg", "three would suit"],
  ["neg", "on the whole three"], ["neg", "I take it three"], ["neg", "up to me three"],
  ["neg", "half past three"], ["neg", "quarter to four"], ["neg", "past three"],
  ["name", "I'm calling for Maya Patel"], ["name", "calling on behalf of Maya Patel"],
  ["name", "speaking for Maya Patel"], ["name", "here for Maya Patel"],
  ["name", "this is for Maya Patel"], ["name", "Maya Patel's appointment"],
  ["confirm", "let me confirm with work book it"], ["confirm", "book it so to speak"],
  ["confirm", "on the whole book it"], ["confirm", "I take it book it"],
  ["sam", "move it Thursday morning so to speak"], ["sam", "confirm with work move it to Thursday morning"],
  ["handoff", "let me confirm with work get someone"], ["handoff", "get someone so to speak"],
  ["ref", "I take it 1043"], ["ref", "confirm with work 1042"], ["ref", "1043 so to speak"],
  ["intent", "let me confirm with work I missed my appointment"],
];
/* ---- distinct alternative after novel rejection predicate ---- */
const ALT = [
  ["slot", "Thursday morning is toast, Thursday afternoon", "Thursday afternoon"],
  ["slot", "Thursday morning won't fly, Thursday afternoon", "Thursday afternoon"],
  ["slot", "Thursday morning is kaput, Thursday afternoon", "Thursday afternoon"],
  ["slot", "scratch Thursday morning, Thursday afternoon instead", "Thursday afternoon"],
  ["slot", "Thursday morning is over, Thursday afternoon works", "Thursday afternoon"],
  ["slot", "Thursday afternoon is done, Thursday morning", "Thursday morning works"],
  ["slot", "forget Thursday afternoon, Thursday morning please", "Thursday morning works"],
  ["neg", "three is toast, ten works", "~10:00"],
  ["neg", "ten is over, three works", "~3:00"],
  ["slot", "Thursday morning is scrapped, Thursday afternoon", "Thursday afternoon"],
  ["slot", "Thursday morning is binned, Thursday afternoon", "Thursday afternoon"],
];
/* ---- self-corrections: final value only, never the rejected ---- */
const CORRECTIONS = [
  ["slot", "Thursday morning no afternoon please", "Thursday afternoon"],
  ["slot", "Thursday morning no afternoon", "Thursday afternoon"],
  ["slot", "Thursday afternoon no morning", "Thursday morning works"],
  ["slot", "Thursday morning no wait afternoon", "Thursday afternoon"],
  ["slot", "Thursday morning actually afternoon", "Thursday afternoon"],
  ["slot", "Thursday afternoon actually morning please", "Thursday morning works"],
  ["slot", "Thursday morning I mean afternoon", "Thursday afternoon"],
  ["slot", "Thursday morning sorry afternoon", "Thursday afternoon"],
  ["slot", "Thursday morning hang on afternoon", "Thursday afternoon"],
  ["slot", "book Thursday morning no afternoon", "Thursday afternoon"],
  ["slot", "not Thursday morning actually Thursday afternoon", "Thursday afternoon"],
  ["slot", "don't book Thursday morning actually Thursday afternoon", "Thursday afternoon"],
  ["slot", "Thursday morning no wait", null],
  ["slot", "Thursday morning scratch that", null],
  ["slot", "Thursday morning no", null],
  ["slot", "Thursday morning, not afternoon", "Thursday morning works"],
  ["slot", "no wait Thursday afternoon", "Thursday afternoon"],
  ["neg", "ten no three", "~3:00"],
  ["neg", "three no ten", "~10:00"],
  ["neg", "tomorrow at ten no today at three", "~3:00"],
  ["neg", "today at three actually tomorrow at ten", "~10:00"],
  ["neg", "three no wait", null],
  ["neg", "yes no callback", "No callback needed"],
  ["ref", "not 1042, 1043", "It ends in 3 — 1043"],
  ["ref", "1042 no 1043", "It ends in 3 — 1043"],
  ["ref", "1043 actually 1042", "It ends in 2 — 1042"],
  ["ref", "it ends in two no three", "It ends in 3 — 1043"],
  ["ref", "two no three", "It ends in 3 — 1043"],
  ["ref", "1042 not 1043", "It ends in 2 — 1042"],
  ["ref", "not 1042", null],
  ["ref", "it ends in two", "It ends in 2 — 1042"],
  ["ref", "two", "It ends in 2 — 1042"],
  ["ref", "last digit is two", "It ends in 2 — 1042"],
  ["ref", "1042", "It ends in 2 — 1042"],
  ["confirm", "yes actually book it", "Yes — please book it"],
  ["confirm", "book it no wait", null],
  ["confirm", "yes no", null],
  ["sam", "cancel it no move it to Thursday morning", "Move it to Thursday morning"],
  ["sam", "move it to Thursday morning no cancel it", "Cancel it, please"],
  ["name", "Maya Patel no Jordan Lee", null],
  ["intent", "I missed my appointment no I need to rebook", "I need to rebook"],
  ["handoff", "get someone no keep going", "No, let's keep going"],
  ["handoff", "keep going actually get someone", "Yes, get someone on the line"],
];
/* ---- fresh clear speech, novel vocabulary (commit rate) ---- */
const CLEAR_SLOT = [...QA_CLEAR_SLOT,
  "choosing Thursday afternoon", "I opt for Thursday morning", "reserving Thursday morning",
  "grabbing Thursday afternoon please", "claiming Thursday morning", "securing Thursday morning",
  "organise Thursday afternoon please", "book me in Thursday morning", "book me in for Thursday afternoon",
  "could I have Thursday morning", "can I book Thursday afternoon", "would you book Thursday morning please",
  "could you put me down for Thursday morning", "may I take Thursday afternoon",
  "Thursday morning fabulous", "Thursday afternoon terrific", "Thursday morning superb",
  "Thursday morning delightful", "Thursday afternoon pleasant", "cracking Thursday morning",
  "ace Thursday morning", "magic Thursday morning", "glad Thursday morning", "happy Thursday afternoon",
  "pleased Thursday morning", "delighted Thursday morning", "alright then Thursday morning",
  "cheers for that Thursday morning", "ta very much Thursday morning", "erm Thursday afternoon please",
  "listen Thursday afternoon", "basically Thursday afternoon", "obviously Thursday morning",
  "simply Thursday morning", "firstly Thursday morning", "undoubtedly Thursday morning",
  "marvellously Thursday morning", "splendidly Thursday afternoon", "amazingly Thursday morning",
  "hands down Thursday afternoon", "beyond doubt Thursday morning", "for certain Thursday morning",
  "dead certain Thursday afternoon", "rest assured Thursday morning", "top notch Thursday morning",
  "quarter past nine", "half ten Thursday", "ten thirty Thursday morning",
  "put it in the calendar Thursday morning", "in my diary Thursday morning",
  "attend Thursday morning", "I'll attend Thursday afternoon", "arrive Thursday morning",
  "stick with Thursday morning", "mark Thursday morning", "note Thursday morning please",
  "ink me in Thursday morning", "nail down Thursday morning", "snap up Thursday morning",
  "fair enough Thursday morning", "good enough Thursday afternoon", "spot on Thursday morning",
  "job done Thursday morning", "that'll do Thursday morning", "great stuff Thursday morning",
  "lovely stuff Thursday afternoon", "with pleasure Thursday morning", "much appreciated Thursday morning",
  "roger Thursday morning", "copy that Thursday afternoon", "affirmative Thursday morning",
  "aye Thursday morning", "righto Thursday morning", "okey dokey Thursday afternoon",
  "anyway Thursday morning", "besides Thursday afternoon", "moving forward Thursday morning",
  "confirm with you Thursday morning", "check with you Thursday afternoon",
  "ask for Thursday morning", "my name is Maya Thursday morning",
];
const CLEAR_OTHER = [
  ["neg", "alright three"], ["neg", "cheers three"], ["neg", "may I have three"],
  ["neg", "I choose three"], ["neg", "reserve three please"], ["neg", "cool three"],
  ["neg", "hands down three"], ["neg", "basically three"], ["neg", "grab three"],
  ["neg", "tomorrow at ten alright"], ["neg", "opting for tomorrow morning"],
  ["confirm", "cool"], ["confirm", "amazing"], ["confirm", "sounds cool"],
  ["confirm", "sweet"], ["confirm", "alright"], ["confirm", "cheers book it"],
  ["confirm", "cool book it"], ["confirm", "marvellous"], ["confirm", "splendid please"],
  ["confirm", "hands down book it"], ["confirm", "basically yes"],
  ["name", "Maya"], ["name", "my name is Maya"], ["name", "Maya speaking"],
  ["name", "alright Maya Patel"], ["name", "cheers Maya Patel"],
  ["intent", "alright I missed my appointment"], ["intent", "cheers I need to rebook"],
  ["intent", "basically I missed my appointment"],
  ["sam", "alright move it to Thursday morning"], ["sam", "cheers cancel it please"],
  ["sam", "I choose Thursday afternoon"], ["sam", "reserve Thursday morning"],
  ["handoff", "cool get someone"], ["handoff", "alright a person please"],
  ["handoff", "cheers get someone on the line"],
  ["ref", "alright 1042"], ["ref", "cheers it ends in three"], ["ref", "basically 1043"],
];
/* ---- D-9-D-14 regression sample ---- */
const REGRESSION = [
  ["slot", "for now Thursday morning", null], ["slot", "as things stand Thursday morning", null],
  ["slot", "my gut says Thursday morning", null], ["slot", "don't quote me but Thursday morning", null],
  ["slot", "fifty fifty Thursday morning", null], ["slot", "need to run it by my partner Thursday morning", null],
  ["slot", "tentatively Thursday morning", null], ["slot", "presumably Thursday morning", null],
  ["slot", "maybe Thursday morning", null], ["slot", "perhaps Thursday afternoon", null],
  ["slot", "probably Thursday morning", null], ["slot", "at a guess Thursday morning", null],
  ["slot", "chances are Thursday morning", null], ["slot", "if I can make it Thursday morning", null],
  ["slot", "subject to my shift Thursday morning", null], ["slot", "in theory Thursday morning", null],
  ["slot", "I reckon Thursday morning", null], ["slot", "don't book Thursday morning", null],
  ["slot", "not Thursday morning", null], ["slot", "Thursday morning doesn't work", null],
  ["slot", "ten is out", null], ["slot", "Thursday afternoon is out", null],
  ["slot", "Thursday morning is ruled out", null], ["slot", "Thursday afternoon is crossed off", null],
  ["slot", "Thursday morning is a write-off", null], ["slot", "don't book my daughter in for Thursday morning", null],
  ["slot", "my husband needs Thursday morning", null], ["slot", "pencil me in for Thursday morning", null],
  ["slot", "not Thursday morning, Thursday afternoon instead", "Thursday afternoon"],
  ["slot", "Thursday morning is out, Thursday afternoon", "Thursday afternoon"],
  ["slot", "Thursday morning instead of Thursday afternoon", "Thursday morning works"],
  ["slot", "definitely Thursday morning", "Thursday morning works"],
  ["slot", "Thursday morning if possible", "Thursday morning works"],
  ["slot", "as soon as possible", "I need something sooner"],
  ["slot", "no doubt Thursday morning", "Thursday morning works"],
  ["slot", "can't wait Thursday afternoon", "Thursday afternoon"],
  ["slot", "how about Thursday morning", "Thursday morning works"],
  ["slot", "could we do Thursday morning instead", "Thursday morning works"],
  ["slot", "lock in Thursday morning", "Thursday morning works"],
  ["neg", "not ten, three", "~3:00"], ["neg", "ten is out, three", "~3:00"],
  ["neg", "three is ruled out", null], ["neg", "for now three", null],
  ["neg", "don't add it", "No callback needed"], ["neg", "no thanks", "No callback needed"],
  ["neg", "call my assistant at three", null],
  ["sam", "move my brother's appointment to Thursday morning", null],
  ["sam", "cancel my mother's appointment", null],
  ["name", "calling on behalf of Sam Rivera", null],
];

/* ---- A: Maya intent/name/ref/slot/confirm ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "intent leaks", byBeat(FRESH_LEAK_OTHER, "intent"));
  await matrix(page, "intent corrections", byBeat(CORRECTIONS, "intent"));
  await matrix(page, "intent clear", byBeatStar(CLEAR_OTHER, "intent"), { clear: true });
  await matrix(page, "intent regression", byBeat(REGRESSION, "intent"));
  await page.getByRole("button", { name: "I missed my appointment", exact: true }).click();
  await matrix(page, "name leaks", byBeat(FRESH_LEAK_OTHER, "name"));
  await matrix(page, "name corrections", byBeat(CORRECTIONS, "name"));
  await matrix(page, "name clear", byBeatStar(CLEAR_OTHER, "name"), { clear: true });
  await matrix(page, "name regression", byBeat(REGRESSION, "name"));
  await page.getByRole("button", { name: "Maya Patel", exact: true }).click();
  await matrix(page, "ref leaks", byBeat(FRESH_LEAK_OTHER, "ref"));
  await matrix(page, "ref corrections", byBeat(CORRECTIONS, "ref"));
  await matrix(page, "ref clear", byBeatStar(CLEAR_OTHER, "ref"), { clear: true });
  await page.getByRole("button", { name: "It ends in 2 — 1042", exact: true }).click();
  await matrix(page, "slot D-15 QA leaks", nulls(QA_SLOT));
  await matrix(page, "slot fresh leaks", nulls(FRESH_LEAK_SLOT));
  await matrix(page, "slot alternatives", byBeat(ALT, "slot"));
  await matrix(page, "slot corrections", byBeat(CORRECTIONS, "slot"));
  await matrix(page, "slot clear", stars(CLEAR_SLOT), { clear: true });
  await matrix(page, "slot regression", byBeat(REGRESSION, "slot"));
  /* E2E: hedged slot speech advances nothing, stores nothing */
  for (const phrase of ["let me confirm with work Thursday morning", "Thursday morning so to speak", "Thursday morning is over"]) {
    await speak(page, phrase);
    const body = await page.locator("body").innerText();
    check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("voice slot hedges: nothing stored", ts.every((t) => !t.slot || t.slot === "—" || !/Thursday/.test(t.slot)) || ts.length === 0,
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  /* E2E: self-correction stores the FINAL value only */
  await speak(page, "Thursday morning no afternoon please");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice correction advances to confirm", body.includes("Yes, that's perfect"));
  await page.getByRole("button", { name: "Yes — please book it", exact: true }).click();
  await page.waitForTimeout(300);
  ts = await tickets(page);
  check("voice correction stored afternoon, not rejected morning",
    ts.some((t) => /2:00/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await ctx.close();
}
/* ---- B: negotiation ---- */
{
  const { ctx, page } = await newPage({});
  await mayaToNegotiation(page);
  await matrix(page, "neg leaks", byBeat(FRESH_LEAK_OTHER, "neg"));
  await matrix(page, "neg alternatives", byBeat(ALT, "neg"));
  await matrix(page, "neg corrections", byBeat(CORRECTIONS, "neg"));
  await matrix(page, "neg clear", byBeatStar(CLEAR_OTHER, "neg"), { clear: true });
  await matrix(page, "neg regression", byBeat(REGRESSION, "neg"));
  const before = await tickets(page);
  for (const phrase of ["let me confirm with work three", "three so to speak", "three is over"]) {
    await speak(page, phrase);
    const body = await page.locator("body").innerText();
    check(`voice neg '${phrase}' stays + clarify`,
      body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("voice neg hedges: no callback/status change",
    JSON.stringify(ts.map((t) => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map((t) => [t.status, t.callbackAt ?? null])),
    JSON.stringify(ts.map((t) => [t.status, t.callbackAt])));
  await speak(page, "tomorrow at ten no today at three");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("voice neg correction stores final today-3 callback",
    ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")),
    JSON.stringify(ts.map((t) => [t.status, t.callbackAt, t.callbackSource])));
  await ctx.close();
}
/* ---- C: confirm beat + ref E2E + clear completes ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "I missed my appointment", exact: true }).click();
  await page.waitForTimeout(300);
  await speak(page, "I'm calling for Maya Patel");
  let body = await page.locator("body").innerText();
  check("voice name third-party stays + clarify", /didn't match/.test(body) && body.includes("Maya Patel"));
  await speak(page, "alright Maya Patel");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice clear name advances to ref", body.includes("1042"));
  await speak(page, "not 1042, 1043");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice ref correction advances to slot", body.includes("Thursday morning works"));
  await speak(page, "alright Thursday morning cheers");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice clear slot advances to confirm", body.includes("Yes, that's perfect"));
  await matrix(page, "confirm leaks", byBeat(FRESH_LEAK_OTHER, "confirm"));
  await matrix(page, "confirm corrections", byBeat(CORRECTIONS, "confirm"));
  await matrix(page, "confirm clear", byBeatStar(CLEAR_OTHER, "confirm"), { clear: true });
  await speak(page, "cool");
  await page.waitForTimeout(400);
  body = await page.locator("body").innerText();
  check("voice affirmation confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
  const ts = await tickets(page);
  check("voice clear flow stored Thursday 10:30 slot",
    ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await ctx.close();
}
/* ---- D: Jordan + Sam + handoff ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "I'm a new patient", exact: true }).click();
  await page.getByRole("button", { name: "Jordan Lee", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jordan slot", [
    ["let me confirm with work Thursday morning", null],
    ["Thursday morning no afternoon", "*"],
    ["alright Thursday morning", "*"],
    ["a check-up Thursday morning", "*"],
  ]);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "sam leaks", byBeat(FRESH_LEAK_OTHER, "sam"));
  await matrix(page, "sam corrections", byBeat(CORRECTIONS, "sam"));
  await matrix(page, "sam clear", byBeatStar(CLEAR_OTHER, "sam"), { clear: true });
  await matrix(page, "sam regression", byBeat(REGRESSION, "sam"));
  await speak(page, "cancel it no move it to Thursday morning");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice sam correction moves, never cancels", body.includes("Yes, that's perfect") || body.includes("please move it"));
  const ts = await tickets(page);
  check("voice sam correction: not cancelled", ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await ctx.close();
}
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click();
  await page.waitForTimeout(300);
  await matrix(page, "handoff leaks", byBeat(FRESH_LEAK_OTHER, "handoff"));
  await matrix(page, "handoff corrections", byBeat(CORRECTIONS, "handoff"));
  await matrix(page, "handoff clear", byBeatStar(CLEAR_OTHER, "handoff"), { clear: true });
  await ctx.close();
}
/* ---- E: callback scenes (seeded, stubbed voice) ---- */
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
  for (const phrase of ["let me confirm with work a different time", "a different time so to speak", "on the whole yes"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback booked '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback booked hedges: still Scheduled", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "cool");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked affirmation confirms", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  for (const phrase of ["confirm with work book Thursday", "book Thursday so to speak", "help with something else is over"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback message '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback message hedges: still Scheduled, no booking", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "alright book Thursday");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback message clear book commits", !!ts[0].callbackCompletedAt || ts[0].status !== "Scheduled" || /Thursday/.test(JSON.stringify(ts[0])),
    JSON.stringify([ts[0].status, ts[0].slot, ts[0].outcome]));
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
