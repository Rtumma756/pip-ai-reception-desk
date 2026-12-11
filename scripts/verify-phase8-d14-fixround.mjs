// Phase 8 D-14 fix-round builder probe: provisional/epistemic/
// dependency frames, possessive third-party mediation, trailing
// rejection predicates, plus the D-14 residue backstop (commit only
// when the utterance is fully explained by benign frames + choice
// words; unexplained clause material clarifies). Includes every
// D-14 example from the independent D-13 re-QA, 79 fresh invented
// slot frames plus fresh third-party/trailing/other-beat forms,
// 156 preserved positives (over-clarification measured), distinct
// alternatives, D-9–D-13 regression samples, and E2E checks that
// hedged utterances store nothing and advance no beat while clear
// speech completes. Headless, stubbed SpeechRecognition — no mic,
// real audio never claimed.
// Run: node scripts/verify-phase8-d14-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3114";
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
let positives = 0, positivesOk = 0;
async function matrix(page, label, cases) {
  for (const [spoken, want] of cases) {
    const got = await match(page, spoken);
    const ok = want === null ? got === null : want === "*" ? got !== null : got === want;
    if (want !== null) { positives++; if (ok) positivesOk++; }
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
const byBeat = (arr, beat) => arr.filter(([b]) => b === beat).map(([, s]) => [s, null]);
const byBeatStar = (arr, beat) => arr.filter(([b]) => b === beat).map(([, s]) => [s, "*"]);

const SLOT_QA = ["for now Thursday morning", "Thursday morning to be confirmed", "Thursday morning at this stage", "Thursday morning for the moment", "as things stand Thursday morning", "for the time being Thursday morning", "plan A is Thursday morning", "the idea is Thursday morning", "my gut says Thursday morning", "something tells me Thursday morning", "off the top of my head Thursday morning", "don't quote me but Thursday morning", "off the record Thursday morning", "I figure Thursday morning", "I want to say Thursday morning", "let's say Thursday morning", "call it Thursday morning for now", "on paper Thursday afternoon", "at first glance Thursday morning", "ten to one Thursday morning", "nine times out of ten Thursday morning", "in most cases Thursday morning", "fifty fifty Thursday morning", "it's a coin toss Thursday morning", "who knows Thursday morning", "hard to say Thursday morning", "on the fence Thursday morning", "all else equal Thursday morning", "absent any hiccups Thursday morning", "weather holding Thursday morning", "babysitter willing Thursday morning", "need to run it by my partner Thursday morning", "run it past my boss Thursday morning", "clear it with work first Thursday morning", "on the assumption Thursday morning", "working on the basis of Thursday morning", "shooting for Thursday morning", "cross my fingers Thursday morning", "Thursday morning ish", "gun to my head Thursday morning"];
const SLOT_FRESH = ["in my book Thursday morning", "by my reckoning Thursday morning", "to my mind Thursday morning", "from my perspective Thursday morning", "the way I see it Thursday morning", "as I understand it Thursday morning", "forced to pick Thursday morning", "at a push Thursday morning", "in a pinch Thursday morning", "near enough Thursday morning", "childcare sorted Thursday morning", "trains running Thursday morning", "my manager approves Thursday morning", "once my rota lands Thursday morning", "after I check my diary Thursday morning", "pencilled in Thursday morning", "soft hold Thursday morning", "Thursday morning still fluid", "Thursday morning subject to change", "Thursday morning liable to change", "Thursday morning could shift", "ideally Thursday morning", "preferably Thursday morning", "Thursday morning preference only", "just a preference Thursday morning", "Thursday morning gravitating", "Thursday morning veering", "Thursday morning torn", "Thursday morning not confirmed", "Thursday morning not agreed", "Thursday morning yet to be confirmed", "Thursday morning confirmation pending", "Thursday morning dependent", "Thursday morning hinging on work", "Thursday morning rests on my rota", "cover permitting Thursday morning", "Thursday morning down to my boss", "Thursday morning out of my hands", "Thursday morning not my call", "Thursday morning someone else decides", "Thursday morning decision pending", "Thursday morning jury is out", "Thursday morning watch this space", "Thursday morning will confirm", "Thursday morning confirm later", "Thursday morning let you know", "Thursday morning get back to you", "Thursday morning check back", "Thursday morning on hold", "Thursday morning placeholder", "Thursday morning or thereabouts", "Thursday morning around then", "Thursday morning ballpark", "Thursday morning eighty percent", "Thursday morning chances", "odds on Thursday morning", "Thursday morning fair bet", "Thursday morning stars aligning", "Thursday morning luck holding", "Thursday morning plan permitting", "backup Thursday morning", "fallback Thursday morning", "Thursday morning worst case", "Thursday morning in an ideal world", "Thursday morning pending my rota", "Thursday morning approval pending", "Thursday morning partner permitting", "Thursday morning health permitting", "Thursday morning diary allowing", "Thursday morning schedule allowing", "Thursday morning work cooperating", "Thursday morning awaiting a decision", "Thursday morning verdict pending", "Thursday morning update soon", "Thursday morning TBC", "Thursday morning in pencil", "Thursday morning soft booked", "Thursday-ish morning", "Thursday morning thereabouts"];
const THIRD = [["sam", "move my brother's appointment to Thursday morning"], ["sam", "cancel my mother's appointment"], ["slot", "my husband needs Thursday morning"], ["slot", "my wife would like Thursday afternoon"], ["neg", "call my assistant at three"], ["neg", "ring my partner tomorrow at ten"], ["message", "help my son with something else"], ["sam", "don't move the appointment from Friday to Thursday morning"], ["slot", "book my sister Thursday morning"], ["sam", "move my father's appointment to Thursday morning"], ["sam", "cancel my dad's appointment"], ["slot", "my sister needs Thursday morning"], ["slot", "my brother wants Thursday afternoon"], ["slot", "my colleague would like Thursday morning"], ["neg", "call my secretary at three"], ["neg", "ring my manager tomorrow at ten"], ["neg", "phone my boss at three"], ["message", "help my daughter with something else"], ["slot", "book her Thursday morning"], ["slot", "book them Thursday afternoon"], ["slot", "she needs Thursday morning"], ["slot", "he wants Thursday afternoon"], ["slot", "they need Thursday morning"], ["slot", "for my son Thursday morning"], ["slot", "Thursday morning for my daughter"], ["sam", "cancel my wife's appointment"], ["sam", "reschedule my husband's appointment to Thursday morning"], ["slot", "my neighbour needs Thursday morning"], ["slot", "my client needs Thursday morning"], ["slot", "book Sarah Thursday morning"], ["slot", "Sarah needs Thursday morning"], ["neg", "call Sarah at three"], ["message", "help Emma with something else"]];
const TRAILING = [["slot", "Thursday morning is ruled out"], ["neg", "three is ruled out"], ["sam", "Thursday morning move is ruled out"], ["slot", "Thursday afternoon is crossed off"], ["slot", "Thursday morning is a write-off"], ["slot", "Thursday morning is vetoed"], ["slot", "Thursday morning is rejected"], ["slot", "Thursday morning is excluded"], ["slot", "Thursday morning is scrapped"], ["slot", "Thursday morning is shelved"], ["slot", "Thursday morning is off limits"], ["slot", "Thursday morning is out of the question"], ["slot", "Thursday morning is a non-starter"], ["slot", "Thursday morning is dead in the water"], ["slot", "Thursday morning is not on"], ["slot", "Thursday morning is a no"], ["slot", "Thursday morning is unworkable"], ["slot", "Thursday morning is impractical"], ["slot", "Thursday morning is inconvenient"], ["slot", "Thursday morning ruled out"], ["slot", "Thursday morning crossed off"], ["neg", "ten crossed off"], ["confirm", "book it is ruled out"], ["sam", "cancel it is ruled out"], ["message", "help is ruled out"], ["message", "book Thursday is ruled out"]];
const ALT = [["slot", "Thursday morning is ruled out, Thursday afternoon works", "Thursday afternoon"], ["slot", "Thursday afternoon is vetoed, Thursday morning works", "Thursday morning works"], ["neg", "three is ruled out, ten works", "*"], ["neg", "ten is crossed off, three works", "*"], ["slot", "Thursday afternoon crossed off, Thursday morning", "Thursday morning works"], ["slot", "not Friday, Thursday morning", "Thursday morning works"], ["slot", "Thursday morning instead of Thursday afternoon", "Thursday morning works"], ["slot", "instead of Thursday afternoon, Thursday morning", "Thursday morning works"], ["sam", "move my appointment from Friday to Thursday morning", "Move it to Thursday morning"], ["slot", "don't book Thursday afternoon, book Thursday morning", "Thursday morning works"], ["slot", "Thursday morning, not Thursday afternoon", "Thursday morning works"], ["neg", "tomorrow morning is out, three", "*"]];
const POS_SLOT = ["Thursday morning", "definitely Thursday morning", "certainly Thursday afternoon", "absolutely Thursday morning", "surely Thursday afternoon", "gladly Thursday morning", "happily Thursday afternoon", "positively Thursday morning", "naturally Thursday afternoon", "readily Thursday morning", "literally Thursday morning", "honestly Thursday morning", "frankly Thursday afternoon", "precisely Thursday morning", "perfectly Thursday morning", "lovely Thursday morning", "come what may Thursday morning", "Thursday morning if possible", "how about Thursday morning", "no doubt Thursday afternoon", "can't wait Thursday morning", "lock in Thursday morning", "sign me up Thursday morning", "count me in Thursday morning", "put me down for Thursday morning", "Thursday morning done deal", "Thursday morning rain or shine", "Thursday morning no matter what", "Thursday morning whatever happens", "why not Thursday morning", "without fail Thursday morning", "no question Thursday morning", "one hundred percent Thursday morning", "sounds like a plan Thursday morning", "changed my mind Thursday morning", "trust me Thursday morning", "believe me Thursday morning", "Thursday morning mark my words", "final answer Thursday morning", "Thursday morning end of story", "Thursday morning no ifs or buts", "Thursday morning sure thing", "you bet Thursday morning", "Thursday morning crystal clear", "Thursday morning bottom line", "Thursday morning done and dusted", "Thursday morning all set", "all good Thursday morning", "Thursday morning good to go", "let's do Thursday morning", "let's go with Thursday morning", "I'll go Thursday morning", "Thursday morning for me", "my pick is Thursday morning", "Thursday morning is my choice", "first choice Thursday morning", "Thursday morning final", "Thursday morning period", "Thursday morning full stop", "Thursday morning sorted", "Thursday morning agreed", "deal Thursday morning", "that's settled Thursday morning", "decided Thursday morning", "Thursday morning it is", "Thursday morning that's the one", "book me in for Thursday morning", "I want Thursday morning", "give me Thursday morning", "I'll take Thursday morning", "make it Thursday morning", "schedule Thursday morning", "confirm Thursday morning", "Thursday morning confirmed", "Thursday morning suits me", "Thursday morning works for me", "I'd love Thursday morning", "Thursday morning please and thank you", "hi there Thursday morning", "thanks Thursday morning", "sorry Thursday morning", "excuse me Thursday morning", "hold Thursday morning for me", "definite Thursday morning", "Thursday morning certain", "Thursday morning confident", "Thursday morning promise", "guaranteed Thursday morning", "Thursday morning grand", "brilliant Thursday morning", "excellent Thursday afternoon"];
const POS_OTHER = [["neg", "three"], ["neg", "yes three works"], ["neg", "today at three works"], ["neg", "call me at three"], ["neg", "ring me at three"], ["neg", "phone me at three"], ["neg", "tomorrow at ten please"], ["neg", "make it tomorrow morning"], ["neg", "tomorrow morning instead"], ["neg", "could we do tomorrow at ten instead"], ["neg", "how about tomorrow at ten"], ["neg", "definitely three"], ["neg", "no problem three"], ["neg", "can't wait three"], ["neg", "lock in three"], ["neg", "done deal three"], ["neg", "come what may three"], ["neg", "call me back at three"], ["neg", "add it"], ["neg", "please add it"], ["neg", "no callback"], ["neg", "no thanks"], ["neg", "don't call me"], ["neg", "skip it"], ["neg", "definitely no callback"], ["neg", "not ten, three"], ["neg", "ten is out, three"], ["confirm", "yes that's perfect"], ["confirm", "yes please book it"], ["confirm", "book it please"], ["confirm", "definitely book it"], ["confirm", "absolutely yes"], ["confirm", "yes"], ["confirm", "sure"], ["confirm", "lock it in"], ["confirm", "go ahead"], ["confirm", "done deal"], ["ref", "it ends in two"], ["ref", "1042"], ["ref", "definitely 1043"], ["ref", "last digit is three"], ["sam", "cancel it please"], ["sam", "definitely cancel it"], ["sam", "move it to Thursday morning"], ["sam", "move the appointment I have to Thursday afternoon"], ["handoff", "yes please get someone on the line"], ["handoff", "don't get someone"], ["handoff", "no doubt get someone"], ["handoff", "go ahead"], ["booked", "yes that time still works"], ["booked", "a different time is ruled out"], ["booked", "Thursday is ruled out"], ["booked", "don't change it"], ["booked", "lock it in"], ["message", "I need help with something else"], ["message", "book Thursday"], ["message", "lock it in"], ["intent", "I missed my appointment"], ["intent", "I need to rebook"], ["intent", "definitely I missed my appointment"], ["name", "Maya Patel"], ["name", "it's Maya Patel"], ["name", "this is Maya Patel"], ["name", "Maya Patel here"], ["name", "Maya Patel speaking"]];
const OTHER_HEDGE = [["neg", "for now three"], ["neg", "my gut says three"], ["neg", "fifty fifty three"], ["neg", "call it three"], ["neg", "let's say three"], ["neg", "on paper three"], ["neg", "shooting for three"], ["neg", "cross my fingers three"], ["neg", "three ish"], ["neg", "for the moment three"], ["neg", "as things stand three"], ["neg", "need to run it by my partner three"], ["neg", "clear it with work three"], ["neg", "weather holding three"], ["neg", "on the fence three"], ["neg", "coin toss three"], ["neg", "in my book three"], ["neg", "pencilled in three"], ["neg", "three pending my rota"], ["neg", "three will confirm"], ["neg", "three let you know"], ["confirm", "for now yes book it"], ["confirm", "my gut says book it"], ["confirm", "fifty fifty yes"], ["confirm", "on paper book it"], ["ref", "my gut says 1043"], ["ref", "for now 1042"], ["ref", "fifty fifty 1043"], ["ref", "on paper it ends in three"], ["intent", "for now I missed my appointment"], ["intent", "my gut says I missed my appointment"], ["name", "for now Maya Patel"], ["name", "my gut says Maya Patel"], ["handoff", "for now get someone"], ["handoff", "my gut says get someone"], ["handoff", "she wants a person"], ["booked", "for now a different time"], ["booked", "my gut says a different time"], ["message", "for now book Thursday"], ["message", "my gut says help with something else"], ["sam", "for now cancel it"], ["sam", "my gut says move it to Thursday morning"]];
const REGRESSION = [["slot", "at a guess Thursday morning", null], ["slot", "chances are Thursday morning", null], ["slot", "if I can make it Thursday morning", null], ["slot", "subject to my shift Thursday morning", null], ["slot", "tentatively Thursday morning", null], ["slot", "provisionally Thursday afternoon", null], ["slot", "in theory Thursday morning", null], ["slot", "presumably Thursday morning", null], ["slot", "apparently Thursday afternoon", null], ["slot", "seems like Thursday morning", null], ["slot", "I reckon Thursday morning", null], ["slot", "maybe Thursday morning", null], ["slot", "perhaps Thursday afternoon", null], ["slot", "probably Thursday morning", null], ["slot", "don't book Thursday morning", null], ["slot", "not Thursday morning", null], ["slot", "Thursday morning doesn't work", null], ["slot", "ten is out", null], ["slot", "Thursday afternoon is out", null], ["slot", "Thursday morning move is impossible", null], ["slot", "don't move the appointment I have to Thursday afternoon", null], ["slot", "don't book my daughter in for Thursday morning", null], ["neg", "at a guess ten", null], ["neg", "ten is out", null], ["slot", "not Thursday morning, Thursday afternoon instead", "Thursday afternoon"], ["slot", "Thursday morning is out, Thursday afternoon", "Thursday afternoon"], ["neg", "not ten, three", "*"], ["neg", "ten is out, three", "*"], ["neg", "don't add it", "No callback needed"], ["neg", "no thanks", "No callback needed"], ["slot", "definitely Thursday morning", "Thursday morning works"], ["slot", "Thursday morning if possible", "Thursday morning works"], ["slot", "as soon as possible", "I need something sooner"], ["slot", "no doubt Thursday morning", "Thursday morning works"], ["slot", "can't wait Thursday afternoon", "Thursday afternoon"]];

/* ---- A: Maya intent/name/ref/slot/confirm ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "intent", [...byBeat(OTHER_HEDGE, "intent"), ...byBeatStar(POS_OTHER, "intent")]);
  await page.getByRole("button", { name: "I missed my appointment", exact: true }).click();
  await matrix(page, "name", [...byBeat(OTHER_HEDGE, "name"), ...byBeatStar(POS_OTHER, "name")]);
  await page.getByRole("button", { name: "Maya Patel", exact: true }).click();
  await matrix(page, "ref", [...byBeat(OTHER_HEDGE, "ref"), ...byBeatStar(POS_OTHER, "ref")]);
  await page.getByRole("button", { name: "It ends in 2 — 1042", exact: true }).click();
  await matrix(page, "slot D-14 QA", nulls(SLOT_QA));
  await matrix(page, "slot fresh frames", nulls(SLOT_FRESH));
  await matrix(page, "slot third-party", byBeat(THIRD, "slot"));
  await matrix(page, "slot trailing", byBeat(TRAILING, "slot"));
  await matrix(page, "slot alternatives", ALT.filter(([b]) => b === "slot").map(([, s, w]) => [s, w]));
  await matrix(page, "slot positives", stars(POS_SLOT));
  await matrix(page, "slot regression", REGRESSION.filter(([b]) => b === "slot").map(([, s, w]) => [s, w]));
  /* E2E: hedged slot speech advances nothing */
  for (const phrase of ["for now Thursday morning", "my gut says Thursday morning", "Thursday morning is ruled out"]) {
    await speak(page, phrase);
    const body = await page.locator("body").innerText();
    check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
  }
  await speak(page, "Thursday morning");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice clear slot advances to confirm", body.includes("Yes, that's perfect"));
  await matrix(page, "confirm", [...byBeat(OTHER_HEDGE, "confirm"), ...byBeat(TRAILING, "confirm"), ...byBeatStar(POS_OTHER, "confirm")]);
  await ctx.close();
}
/* ---- B: negotiation ---- */
{
  const { ctx, page } = await newPage({});
  await mayaToNegotiation(page);
  await matrix(page, "neg hedges", byBeat(OTHER_HEDGE, "neg"));
  await matrix(page, "neg third-party", byBeat(THIRD, "neg"));
  await matrix(page, "neg trailing", byBeat(TRAILING, "neg"));
  await matrix(page, "neg alternatives", ALT.filter(([b]) => b === "neg").map(([, s, w]) => [s, w]));
  await matrix(page, "neg positives/declines", byBeatStar(POS_OTHER, "neg"));
  await matrix(page, "neg regression", REGRESSION.filter(([b]) => b === "neg").map(([, s, w]) => [s, w]));
  const before = await tickets(page);
  for (const phrase of ["for now three", "my gut says three", "three is ruled out"]) {
    await speak(page, phrase);
    const body = await page.locator("body").innerText();
    check(`voice neg '${phrase}' stays + clarify`,
      body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("voice neg hedges: no callback/status change",
    JSON.stringify(ts.map(t => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map(t => [t.status, t.callbackAt ?? null])),
    JSON.stringify(ts.map(t => [t.status, t.callbackAt])));
  await speak(page, "yes three works");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("voice clear neg stores in-call callback",
    ts.some(t => t.callbackSource === "in-call" && !!t.callbackAt),
    JSON.stringify(ts.map(t => [t.status, t.callbackAt, t.callbackSource])));
  await ctx.close();
}
/* ---- C: Jordan + Sam ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jordan intent", [["for now a new patient", null], ["my gut says a first visit", null], ["I'd like to book a first visit", "*"]]);
  await page.getByRole("button", { name: "I'm a new patient", exact: true }).click();
  await page.getByRole("button", { name: "Jordan Lee", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jordan slot", [["my husband needs Thursday morning", null], ["for now Thursday morning", null], ["Thursday morning is ruled out", null], ["a check-up Thursday morning", "*"]]);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "sam third-party", byBeat(THIRD, "sam"));
  await matrix(page, "sam trailing/hedges", [...byBeat(TRAILING, "sam"), ...byBeat(OTHER_HEDGE, "sam")]);
  await matrix(page, "sam alternatives", ALT.filter(([b]) => b === "sam").map(([, s, w]) => [s, w]));
  await matrix(page, "sam positives", byBeatStar(POS_OTHER, "sam"));
  await speak(page, "move my brother's appointment to Thursday morning");
  const body = await page.locator("body").innerText();
  check("voice sam third-party stays + clarify", /didn't match/.test(body) && body.includes("Move it to Thursday morning"));
  const ts = await tickets(page);
  check("voice sam third-party: nothing stored",
    ts.every(t => !t.callbackAt && t.status !== "Scheduled"),
    JSON.stringify(ts.map(t => [t.status, t.slot, t.callbackAt ?? null])));
  await ctx.close();
}
/* ---- D: handoff ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click();
  await page.waitForTimeout(300);
  await matrix(page, "handoff", [...byBeat(OTHER_HEDGE, "handoff"), ...byBeatStar(POS_OTHER, "handoff"),
    ["a person is ruled out", "No, let's keep going"], ["a person is crossed off", "No, let's keep going"]]);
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
  for (const phrase of ["for now a different time", "my gut says a different time", "fifty fifty yes"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback booked '${phrase}' stays`, /CONNECTED|Connected/.test(body) && /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback booked hedges: still Scheduled", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "a different time is ruled out");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked 'a different time is ruled out' confirms", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({})] });
  await openCallback(page);
  await speak(page, "Thursday is crossed off");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("callback booked 'Thursday is crossed off' -> different time",
    ts[0].status === "Scheduled" && /different time/.test(ts[0].outcome || ""), JSON.stringify([ts[0].status, ts[0].outcome]));
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  for (const phrase of ["for now book Thursday", "my gut says help with something else", "help my son with something else", "help is ruled out", "book Thursday is crossed off"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback message '${phrase}' stays`, /CONNECTED|Connected/.test(body) && /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback message hedges: still Scheduled, no booking", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "I need help with something else");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback message clear help still commits", ts[0].status === "Scheduled" && /team follow-up/.test(JSON.stringify(ts[0])));
  await ctx.close();
}
/* ---- F: 390px + console + over-clarification ---- */
{
  const { ctx, page } = await newPage({ width: 390 });
  await mayaToNegotiation(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("390px zero overflow at negotiation", overflow <= 0, String(overflow));
  await ctx.close();
}
const realErrors = consoleErrors.filter((e) => !/pip-demo\.gif|pip-mascot\.gif|Failed to load resource/.test(e));
check("zero in-app console/page errors", realErrors.length === 0, realErrors.join(" ; ").slice(0, 300));
console.log(`positives committed ${positivesOk}/${positives} (over-clarification ${positives - positivesOk})`);
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
