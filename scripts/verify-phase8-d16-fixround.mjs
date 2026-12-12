// Phase 8 D-16 fix-round builder probe: negation-final correction
// (a trailing negated imperative overrides any earlier affirmation —
// zero rejected-value commits), intent corrections to the final
// intent, residual benign-vocab leak classes (can-modal suitability,
// bare unavailability, copula-less rejection, third-party pronoun,
// third-person name, check/see-first dependency, approximators,
// provisional-later), and over-clarification (confirm affirmations
// without "yes", novel verbs, clock forms, of-course/by-all-means;
// commit rate measured, target >=90%). Includes every D-16 example
// from the independent D-15 re-QA, 60+ fresh invented leak forms,
// 100+ fresh clear forms, 40+ negation-final/correction cases across
// beats, D-9-D-15 regression samples, and E2E checks (negation-final
// confirm stores/advances nothing, hedged slot stores nothing, clear
// speech completes). Headless, stubbed SpeechRecognition — no mic,
// real audio never claimed.
// Run: node scripts/verify-phase8-d16-fixround.mjs [baseUrl]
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

/* ---- D-16 QA examples (independent D-15 re-QA) ---- */
const QA_SLOT_LEAKS = ["Thursday morning can work", "Thursday morning can suit me",
  "Thursday morning can be good", "Thursday afternoon can suit",
  "I am unavailable Thursday morning", "I am unavailable Thursday afternoon",
  "unavailable Thursday morning", "off the table Thursday morning",
  "Thursday morning off the table", "book Thursday morning for her",
  "book Thursday morning for them", "Thursday morning for her please",
  "reserve Thursday afternoon for her", "check first, Thursday morning",
  "I need to see, Thursday morning", "need to see Thursday morning",
  "see first Thursday morning", "Thursday morning, or something like that",
  "Thursday morning, or something", "something like Thursday morning",
  "reserve Thursday morning, I can change it later",
  "book Thursday morning, I can move it later",
  "Thursday morning please, I can cancel later"];
const QA_CLEAR_SLOT = ["snag Thursday morning", "register me for Thursday morning",
  "sort Thursday morning please", "shift it to Thursday morning",
  "push it to Thursday afternoon", "Thursday at 2pm", "2pm Thursday",
  "2 p.m. Thursday", "Thursday at 10:30 a.m.", "Thursday at 2:00 p.m. please",
  "ten thirty a.m. Thursday", "of course Thursday morning",
  "by all means Thursday morning", "alrighty Thursday morning",
  "that will do nicely, Thursday morning"];
const QA_CLEAR_CONFIRM = ["go for it", "do it please", "proceed please",
  "please proceed", "confirmed, thank you", "that is right, yes",
  "that is correct", "exactly right, yes please", "book away please",
  "brilliant, yes please", "of course, book it"];

/* ---- fresh invented leak forms, by class (60+) ---- */
const FRESH_LEAK_SLOT = [
  // can-modal suitability variants
  "Thursday afternoon can be good", "Wednesday can work", "it can suit me Thursday morning",
  "Thursday morning can fit", "Thursday afternoon can be suitable", "Thursday morning can be arranged",
  // bare unavailability variants
  "unavailable Thursday afternoon", "unavailable Wednesday", "we are unavailable Thursday morning",
  "I am unavailable Wednesday morning",
  // copula-less / leading rejection predicates
  "off the table Thursday afternoon", "Thursday afternoon off the table",
  "ruled out Thursday morning", "Thursday morning not an option",
  "not an option Thursday morning", "a no go Thursday morning", "Thursday morning a no go",
  "crossed off Thursday afternoon", "Thursday afternoon crossed off",
  // third-party pronoun / possessive mediation
  "book Thursday afternoon for them", "snag Thursday morning for her",
  "Thursday afternoon for them please", "her appointment Thursday morning",
  "their booking Thursday afternoon", "his visit Thursday morning",
  "she wants Thursday morning", "he needs Thursday afternoon", "they want Thursday morning",
  // dependency check/see-first variants
  "see first Thursday afternoon", "confirm first Thursday afternoon",
  "need to see first Thursday morning", "I have to see Thursday morning",
  "check first Thursday afternoon", "verify first Thursday morning",
  // approximators
  "Thursday afternoon or something", "something like Thursday afternoon",
  "Thursday morning or whatever", "or something like that Thursday morning",
  "Thursday morning or anything like that", "something like Wednesday",
  // provisional-later
  "book Thursday morning I can move it later", "Thursday morning please I can cancel later",
  "reserve Thursday afternoon we can change it later", "Thursday morning decide later",
  "Thursday afternoon I can swap it later", "grab Thursday morning change it later",
];
const FRESH_LEAK_OTHER = [
  ["confirm", "yes that can work"], ["confirm", "it can work"], ["confirm", "book it I can change it later"],
  ["confirm", "yes or something like that"],
  ["neg", "tomorrow at four can work"], ["neg", "tomorrow at ten can work"], ["neg", "three can work"],
  ["neg", "unavailable tomorrow at ten"], ["neg", "I am unavailable three"],
  ["neg", "check first three"], ["neg", "I need to see three"],
  ["neg", "something like three"], ["neg", "three or something"],
  ["neg", "three I can change it later"], ["neg", "call her at three"],
  ["name", "her name is Maya Patel"], ["name", "his name is Maya Patel"],
  ["name", "she is Maya Patel"], ["name", "he is Maya Patel"],
  ["name", "this is about Maya Patel"], ["name", "it is about Maya Patel"],
  ["name", "Maya Patel is her name"], ["name", "about Maya Patel please"],
  ["name", "her name is Sam Rivera"], ["name", "she is Sam Rivera"],
  ["sam", "move it to Thursday morning for her"], ["sam", "cancel it for her"],
  ["sam", "shift it to Thursday afternoon for them"], ["sam", "her appointment Thursday morning"],
  ["sam", "Thursday morning can work"], ["sam", "off the table Thursday morning"],
  ["intent", "I missed my appointment for her"], ["intent", "rebook or something like that"],
  ["handoff", "get someone for her"], ["handoff", "a person can work"],
  ["ref", "her reference ends in two"], ["ref", "1042 or something like that"],
];

/* ---- negation-final / correction battery (40+, all beats) ---- */
const CORRECTIONS = [
  ["confirm", "yes perfect, no, do not book it", null],
  ["confirm", "yes, actually do not book it", null],
  ["confirm", "yes do not book it", null],
  ["confirm", "perfect actually dont book it", null],
  ["confirm", "yes please book it wait do not book it", null],
  ["confirm", "book it no do not book it", null],
  ["confirm", "yes actually never book it", null],
  ["confirm", "yes actually I do not want it", null],
  ["confirm", "yes actually forget it", null],
  ["confirm", "yes wait never mind", null],
  ["confirm", "go for it actually do not book it", null],
  ["confirm", "confirmed actually do not confirm it", null],
  ["confirm", "yes actually book it", "Yes — please book it"],
  ["confirm", "book it no wait", null],
  ["slot", "Thursday morning, actually do not book it", null],
  ["slot", "Thursday afternoon no do not book it", null],
  ["slot", "book Thursday morning actually do not book Thursday morning", null],
  ["slot", "Thursday morning wait dont book it", null],
  ["slot", "snag Thursday morning actually do not book it", null],
  ["slot", "Thursday morning no afternoon", "Thursday afternoon"],
  ["slot", "Thursday afternoon actually morning please", "Thursday morning works"],
  ["slot", "ten thirty no two", "Thursday afternoon"],
  ["slot", "two no ten thirty", "Thursday morning works"],
  ["slot", "do not book Thursday morning, book Thursday afternoon", "Thursday afternoon"],
  ["sam", "move it to Thursday morning actually do not move it", null],
  ["sam", "cancel it actually do not cancel it", null],
  ["sam", "Thursday morning actually do not move it", null],
  ["sam", "cancel it no move it to Thursday morning", "Move it to Thursday morning"],
  ["sam", "move it to Thursday morning no cancel it", "Cancel it, please"],
  ["samconfirm", "yes cancel it, no, do not cancel it", null],
  ["samconfirm", "yes actually do not cancel it", null],
  ["samconfirm", "cancel it wait do not cancel it", null],
  ["neg", "yes actually do not add it", null],
  ["neg", "three actually do not add it", null],
  ["neg", "today at three wait do not call me", null],
  ["neg", "yes perfect no do not add it", null],
  ["neg", "ten no three", "~3:00"],
  ["neg", "three actually ten", "~10:00"],
  ["neg", "yes no callback", "No callback needed"],
  ["handoff", "get someone actually do not get someone", null],
  ["handoff", "yes actually do not get a person", null],
  ["handoff", "keep going actually do not keep going", null],
  ["handoff", "get someone no keep going", "No, let's keep going"],
  ["handoff", "keep going actually get someone", "Yes, get someone on the line"],
  ["intent", "I need to rebook, actually I missed my appointment", "I missed my appointment"],
  ["intent", "I missed my appointment actually I need to rebook", "I need to rebook"],
  ["intent", "rebook actually missed my appointment", "I missed my appointment"],
  ["samintent", "I need to change my appointment, actually I need to reschedule", "I need to reschedule"],
  ["samintent", "I need to reschedule actually change my appointment", "I need to change my appointment"],
  ["name", "Maya Patel actually do not book it", null],
  ["name", "Maya Patel no Jordan Lee", null],
  ["ref", "1042 actually do not book it", null],
  ["ref", "not 1042, 1043", "It ends in 3 — 1043"],
  ["ref", "1043 actually 1042", "It ends in 2 — 1042"],
];

/* ---- fresh clear speech (100+, commit rate) ---- */
const CLEAR_SLOT = [...QA_CLEAR_SLOT,
  "snag Thursday afternoon please", "register me for Thursday afternoon",
  "shift it to Thursday afternoon", "push it to Thursday morning",
  "sort me out Thursday morning", "jot Thursday morning please",
  "diarise Thursday morning", "certainly Thursday morning",
  "definitely Thursday afternoon", "absolutely Thursday morning",
  "surely Thursday morning", "please book me in Thursday morning",
  "put me down for Thursday afternoon", "sign me up for Thursday morning",
  "count me in for Thursday morning", "make it Thursday morning",
  "let us do Thursday afternoon", "I would like Thursday morning",
  "I will take Thursday afternoon", "take Thursday morning please",
  "go with Thursday morning", "stick with Thursday afternoon",
  "settle on Thursday morning", "Thursday morning it is",
  "the Thursday morning one please", "morning on Thursday please",
  "Thursday morning suits me", "Thursday morning is good for me",
  "Thursday morning is perfect", "book me Thursday morning",
  "add me Thursday afternoon", "schedule me Thursday morning",
  "arrange Thursday morning please", "fix me up Thursday morning",
  "Thursday at ten thirty", "ten thirty Thursday", "2:00 Thursday",
  "Thursday 2pm please", "10:30 Thursday morning", "9:15 Wednesday",
  "Wednesday at 9:15 a.m.", "good morning Thursday morning please",
  "thanks Thursday morning", "thank you Thursday afternoon",
  "hello Thursday morning please", "yes Thursday morning",
  "yeah Thursday afternoon please", "okay Thursday morning",
  "alright Thursday afternoon", "perfect Thursday morning",
  "lovely Thursday afternoon", "great Thursday morning",
  "I can do Thursday morning", "I can make Thursday afternoon",
  "can I book Thursday morning", "can we do Thursday afternoon",
  "could we do Thursday morning", "would you book Thursday afternoon please",
];
const CLEAR_OTHER = [
  ...QA_CLEAR_CONFIRM.map((s) => ["confirm", s]),
  ["confirm", "go for it please"], ["confirm", "do it"], ["confirm", "proceed"],
  ["confirm", "confirmed please"], ["confirm", "lovely yes"], ["confirm", "perfect yes please"],
  ["confirm", "sounds perfect"], ["confirm", "yes indeed"], ["confirm", "absolutely yes"],
  ["confirm", "certainly"], ["confirm", "definitely"], ["confirm", "go ahead"],
  ["confirm", "lock it in"], ["confirm", "done deal"], ["confirm", "please do"],
  ["confirm", "yes do it"], ["confirm", "okay do it"], ["confirm", "alright go for it"],
  ["confirm", "by all means"], ["confirm", "of course"],
  ["neg", "three please"], ["neg", "today at three"], ["neg", "3pm today"],
  ["neg", "tomorrow at ten"], ["neg", "10am tomorrow"], ["neg", "yes three works"],
  ["neg", "go for it"], ["neg", "of course three"], ["neg", "proceed please"],
  ["intent", "I missed my appointment please"], ["intent", "I need to rebook please"],
  ["intent", "rebook please"], ["intent", "I have missed my appointment"],
  ["intent", "hello I missed my appointment"],
  ["name", "Maya"], ["name", "Maya Patel"], ["name", "it's Maya"],
  ["name", "my name is Maya"], ["name", "Maya speaking"], ["name", "this is Maya"],
  ["name", "Maya here"], ["name", "I am Maya Patel"], ["name", "the name is Maya Patel"],
  ["ref", "1042"], ["ref", "ends in two"], ["ref", "last digit is three"], ["ref", "two"],
  ["sam", "move it to Thursday morning"], ["sam", "shift it to Thursday afternoon"],
  ["sam", "push it to Thursday morning"], ["sam", "cancel it please"],
  ["sam", "please cancel it"], ["sam", "move Thursday morning please"],
  ["handoff", "get someone"], ["handoff", "a person please"],
  ["handoff", "someone on the line"], ["handoff", "keep going"],
  ["handoff", "no keep going"], ["handoff", "go for it"],
];

/* ---- D-9-D-15 regression sample ---- */
const REGRESSION = [
  ["slot", "let me confirm with work Thursday morning", null],
  ["slot", "Thursday morning so to speak", null],
  ["slot", "were it up to me Thursday morning", null],
  ["slot", "I take it Thursday morning", null],
  ["slot", "Thursday morning could suit", null],
  ["slot", "on the whole Thursday morning", null],
  ["slot", "Thursday morning is over", null],
  ["slot", "for now Thursday morning", null],
  ["slot", "my gut says Thursday morning", null],
  ["slot", "fifty fifty Thursday morning", null],
  ["slot", "tentatively Thursday morning", null],
  ["slot", "maybe Thursday morning", null],
  ["slot", "if I can make it Thursday morning", null],
  ["slot", "don't book Thursday morning", null],
  ["slot", "not Thursday morning", null],
  ["slot", "Thursday morning doesn't work", null],
  ["slot", "ten is out", null],
  ["slot", "Thursday morning is ruled out", null],
  ["slot", "don't book my daughter in for Thursday morning", null],
  ["slot", "my husband needs Thursday morning", null],
  ["slot", "pencil me in for Thursday morning", null],
  ["slot", "not Thursday morning, Thursday afternoon instead", "Thursday afternoon"],
  ["slot", "Thursday morning is out, Thursday afternoon", "Thursday afternoon"],
  ["slot", "Thursday morning instead of Thursday afternoon", "Thursday morning works"],
  ["slot", "definitely Thursday morning", "Thursday morning works"],
  ["slot", "Thursday morning if possible", "Thursday morning works"],
  ["slot", "as soon as possible", "I need something sooner"],
  ["slot", "no doubt Thursday morning", "Thursday morning works"],
  ["slot", "how about Thursday morning", "Thursday morning works"],
  ["slot", "half past ten Thursday", "Thursday morning works"],
  ["slot", "unavailable Thursday morning, Thursday afternoon", "Thursday afternoon"],
  ["slot", "off the table Thursday morning, Thursday afternoon", "Thursday afternoon"],
  ["slot", "Thursday morning off the table, Thursday afternoon", "Thursday afternoon"],
  ["neg", "not ten, three", "~3:00"], ["neg", "ten is out, three", "~3:00"],
  ["neg", "don't add it", "No callback needed"], ["neg", "no thanks", "No callback needed"],
  ["name", "I'm calling for Maya Patel", null],
  ["sam", "move my brother's appointment to Thursday morning", null],
  ["sam", "cancel my mother's appointment", null],
];

/* ---- A: Maya intent/name/ref/slot/confirm ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "intent leaks", byBeat(FRESH_LEAK_OTHER, "intent"));
  await matrix(page, "intent corrections", byBeat(CORRECTIONS, "intent"));
  await matrix(page, "intent clear", byBeatStar(CLEAR_OTHER, "intent"), { clear: true });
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
  await matrix(page, "slot D-16 QA leaks", nulls(QA_SLOT_LEAKS));
  await matrix(page, "slot fresh leaks", nulls(FRESH_LEAK_SLOT));
  await matrix(page, "slot corrections", byBeat(CORRECTIONS, "slot"));
  await matrix(page, "slot clear", stars(CLEAR_SLOT), { clear: true });
  await matrix(page, "slot regression", byBeat(REGRESSION, "slot"));
  /* E2E: hedged slot speech advances nothing, stores nothing */
  for (const phrase of ["Thursday morning can work", "I am unavailable Thursday morning", "book Thursday morning for her"]) {
    await speak(page, phrase);
    const body = await page.locator("body").innerText();
    check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("voice slot hedges: nothing stored", ts.every((t) => !t.slot || t.slot === "—" || !/Thursday/.test(t.slot)) || ts.length === 0,
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "snag Thursday morning");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice clear slot advances to confirm", body.includes("Yes, that's perfect"));
  await matrix(page, "confirm leaks", byBeat(FRESH_LEAK_OTHER, "confirm"));
  await matrix(page, "confirm corrections", byBeat(CORRECTIONS, "confirm"));
  await matrix(page, "confirm clear", byBeatStar(CLEAR_OTHER, "confirm"), { clear: true });
  /* E2E HIGH: negation-final confirm stores/advances nothing */
  const before = await tickets(page);
  await speak(page, "yes, actually do not book it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice negation-final confirm stays on confirm beat",
    body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
  check("voice negation-final confirm: nothing stored/advanced",
    JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
    JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "go for it");
  await page.waitForTimeout(400);
  body = await page.locator("body").innerText();
  check("voice affirmation confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
  ts = await tickets(page);
  check("voice clear flow stored Thursday 10:30 slot",
    ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await ctx.close();
}
/* ---- B: negotiation ---- */
{
  const { ctx, page } = await newPage({});
  await mayaToNegotiation(page);
  await matrix(page, "neg leaks", byBeat(FRESH_LEAK_OTHER, "neg"));
  await matrix(page, "neg corrections", byBeat(CORRECTIONS, "neg"));
  await matrix(page, "neg clear", byBeatStar(CLEAR_OTHER, "neg"), { clear: true });
  await matrix(page, "neg regression", byBeat(REGRESSION, "neg"));
  const before = await tickets(page);
  for (const phrase of ["tomorrow at ten can work", "yes actually do not add it"]) {
    await speak(page, phrase);
    const body = await page.locator("body").innerText();
    check(`voice neg '${phrase}' stays + clarify`,
      body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("voice neg hedges: no callback/status change",
    JSON.stringify(ts.map((t) => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map((t) => [t.status, t.callbackAt ?? null])),
    JSON.stringify(ts.map((t) => [t.status, t.callbackAt])));
  await speak(page, "tomorrow at ten please");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("voice neg clear stores tomorrow-10 callback",
    ts.some((t) => t.callbackSource === "in-call" && /10:00/.test(t.callbackAt || "")),
    JSON.stringify(ts.map((t) => [t.status, t.callbackAt, t.callbackSource])));
  await ctx.close();
}
/* ---- C: Sam branch + cancel-confirm + handoff ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "sam intent corrections", byBeat(CORRECTIONS, "samintent"));
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "sam leaks", byBeat(FRESH_LEAK_OTHER, "sam"));
  await matrix(page, "sam corrections", byBeat(CORRECTIONS, "sam"));
  await matrix(page, "sam clear", byBeatStar(CLEAR_OTHER, "sam"), { clear: true });
  await matrix(page, "sam regression", byBeat(REGRESSION, "sam"));
  await speak(page, "cancel it actually do not cancel it");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam negation-final stays, not cancelled",
    /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "cancel it please");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice sam clear cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await matrix(page, "samconfirm corrections", byBeat(CORRECTIONS, "samconfirm"));
  await speak(page, "yes cancel it, no, do not cancel it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm negation-final stays, not cancelled",
    body.includes("Yes, cancel it") && ts.every((t) => t.status !== "Cancelled"),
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
/* ---- D: callback scenes (seeded, stubbed voice) ---- */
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
  for (const phrase of ["yes actually do not confirm it", "that can work", "go for it actually do not confirm it"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback booked '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback booked negation-final: still Scheduled", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "go for it");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked affirmation confirms", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  for (const phrase of ["book Thursday for her", "Thursday can work", "book Thursday actually do not book it"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback message '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback message hedges: still Scheduled, no booking", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "snag Thursday please");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback message clear book commits", !!ts[0].callbackCompletedAt || ts[0].status !== "Scheduled" || /Thursday/.test(JSON.stringify(ts[0])),
    JSON.stringify([ts[0].status, ts[0].slot, ts[0].outcome]));
  await ctx.close();
}
/* ---- E: 390px + console + clear-commit rate ---- */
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
