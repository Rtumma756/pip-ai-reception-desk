// Phase 8 D-13 fix-round builder probe: non-ly hedge/conditional
// guard, relative-clause/third-party noun mediation, trailing
// predicative negation ("is out/off/impossible"). Includes the 40
// D-13 phrases from the independent D-12 re-QA, 70+ unseen invented
// constructions, preserved positives/idioms/alternatives, and E2E
// checks that hedged utterances store no callback/booking and
// advance no beat. Headless, stubbed clock + stubbed
// SpeechRecognition/getUserMedia — no mic, real audio never claimed.
// Run: node scripts/verify-phase8-d13-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3113";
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
async function matrix(page, label, cases, classify = (g) => g) {
  for (const [spoken, want] of cases) {
    const got = await match(page, spoken);
    const kind = classify(got);
    check(`${label} "${spoken}" -> ${want}`, kind === want, `got ${JSON.stringify(got)}`);
  }
}
const negKind = (got) =>
  got === null ? null : got.startsWith("Yes") ? "agree" : got.startsWith("No callback") ? "decline" : "alt";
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
const THU_AM = "Thursday morning works";
const THU_PM = "Thursday afternoon";

/* ---- A: Maya journey — intent/name/case-ref/slot/confirm ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "intent D13+unseen", [
    ["I assume I missed my appointment", null],
    ["I believe I missed my appointment", null],
    ["my hunch is I missed my appointment", null],
    ["weather permitting I missed my appointment", null],
    ["I missed my appointment", "I missed my appointment"],
    ["definitely I missed my appointment", "I missed my appointment"],
  ]);
  await page.getByRole("button", { name: "I missed my appointment", exact: true }).click();
  await matrix(page, "name D13+unseen", [
    ["for all I know Maya Patel", null],
    ["I imagine it's Maya Patel", null],
    ["to my knowledge Maya Patel", null],
    ["Maya Patel", "Maya Patel"],
    ["surely Maya Patel", "Maya Patel"],
  ]);
  await page.getByRole("button", { name: "Maya Patel", exact: true }).click();
  await matrix(page, "case-ref D13+unseen", [
    ["at a guess 1043", null],
    ["odds are 1042", null],
    ["best guess it ends in three", null],
    ["if I remember right 1042", null],
    ["it ends in two", "It ends in 2 — 1042"],
    ["definitely 1043", "It ends in 3 — 1043"],
  ]);
  await page.getByRole("button", { name: "It ends in 2 — 1042", exact: true }).click();
  await matrix(page, "slot D13 QA", [
    ["in a way Thursday morning", null],
    ["with luck Thursday afternoon", null],
    ["I suspect Thursday morning", null],
    ["I imagine Thursday afternoon", null],
    ["on balance Thursday morning", null],
    ["god willing Thursday morning", null],
    ["as far as I know Thursday morning", null],
    ["in all likelihood Thursday afternoon", null],
    ["if I can make it Thursday morning", null],
    ["depending on work Thursday morning", null],
    ["assuming I can get away Thursday afternoon", null],
    ["Thursday morning at a guess", null],
    ["Thursday afternoon, chances are", null],
    ["don't book my daughter in for Thursday morning", null],
    ["Thursday morning booking is off", null],
    ["Thursday afternoon is out", null],
    ["Thursday morning move is impossible", null],
  ]);
  await matrix(page, "slot unseen hedges/conditionals", [
    ["weather permitting Thursday morning", null],
    ["traffic allowing Thursday afternoon", null],
    ["barring a disaster Thursday morning", null],
    ["short of a miracle Thursday afternoon", null],
    ["unless my shift changes Thursday morning", null],
    ["in case I get cover Thursday afternoon", null],
    ["as long as I get cover Thursday morning", null],
    ["once I know my rota Thursday afternoon", null],
    ["when I get cover Thursday morning", null],
    ["pending approval Thursday afternoon", null],
    ["awaiting confirmation Thursday morning", null],
    ["I need to check my shift Thursday afternoon", null],
    ["check with my boss Thursday morning", null],
    ["ask my manager Thursday afternoon", null],
    ["it depends Thursday morning", null],
    ["up to my boss Thursday afternoon", null],
    ["it hinges on work Thursday morning", null],
    ["best case Thursday afternoon", null],
    ["at best Thursday morning", null],
    ["wait and see Thursday afternoon", null],
    ["play it by ear Thursday morning", null],
    ["up in the air Thursday afternoon", null],
    ["not set in stone Thursday morning", null],
    ["unsure Thursday afternoon", null],
    ["undecided Thursday morning", null],
    ["tentative Thursday afternoon", null],
    ["a provisional Thursday morning", null],
    ["could be Thursday afternoon", null],
    ["Thursday morning should be fine", null],
    ["seems Thursday morning", null],
    ["it appears Thursday afternoon", null],
    ["sounds like Thursday morning", null],
    ["from what I gather Thursday afternoon", null],
    ["by all accounts Thursday morning", null],
    ["they say Thursday afternoon", null],
    ["word is Thursday morning", null],
    ["my feeling is Thursday afternoon", null],
    ["in some sense Thursday morning", null],
    ["to some extent Thursday afternoon", null],
    ["for the most part Thursday morning", null],
    ["by and large Thursday afternoon", null],
    ["all things considered Thursday morning", null],
    ["in general Thursday afternoon", null],
    ["as a rule Thursday morning", null],
    ["touch wood Thursday afternoon", null],
    ["knock on wood Thursday morning", null],
    ["with a bit of luck Thursday afternoon", null],
    ["all going well Thursday morning", null],
    ["going to plan Thursday afternoon", null],
    ["in an ideal world Thursday morning", null],
    ["supposing I can get away Thursday afternoon", null],
    ["should my shift change Thursday morning", null],
    ["before I commit Thursday afternoon", null],
    ["until I hear back Thursday morning", null],
    ["I would say Thursday afternoon", null],
    ["I'd say Thursday morning", null],
    ["not fully sure Thursday afternoon", null],
    ["not convinced Thursday morning", null],
    ["hesitant Thursday afternoon", null],
    ["I doubt Thursday morning", null],
    ["leaning towards Thursday afternoon", null],
    ["aiming for Thursday morning", null],
    ["hoping for Thursday afternoon", null],
    ["pencil me in Thursday morning", null],
    ["Thursday morning or so", null],
    ["around Thursday afternoon", null],
    ["Thursdayish morning", null],
    ["I believe Thursday morning", null],
    ["I feel Thursday afternoon", null],
    ["I fear Thursday morning", null],
    ["I hope Thursday afternoon", null],
    ["I expect Thursday morning", null],
    ["I wonder Thursday afternoon", null],
    ["I bet Thursday morning", null],
    ["my hunch is Thursday afternoon", null],
    ["odds are Thursday morning", null],
    ["best guess Thursday afternoon", null],
  ]);
  await matrix(page, "slot noun-mediation/third-party/trailing unseen", [
    ["don't move the appointment that I made to Thursday afternoon", null],
    ["don't book an appointment for my son Thursday morning", null],
    ["don't book my wife in for Thursday afternoon", null],
    ["book my daughter in for Thursday morning", null],
    ["book her in Thursday afternoon", null],
    ["don't reschedule the visit we booked to Thursday morning", null],
    ["don't move my visit with the doctor to Thursday afternoon", null],
    ["Thursday morning is not an option", null],
    ["Thursday afternoon is unavailable", null],
    ["Thursday morning is a no go", null],
    ["Thursday afternoon won't do", null],
    ["Thursday morning is off the table", null],
  ]);
  await matrix(page, "slot preserved positives", [
    ["Thursday morning", THU_AM],
    ["definitely Thursday morning", THU_AM],
    ["certainly Thursday afternoon", THU_PM],
    ["absolutely Thursday morning", THU_AM],
    ["surely Thursday afternoon", THU_PM],
    ["gladly Thursday morning", THU_AM],
    ["happily Thursday afternoon", THU_PM],
    ["positively Thursday morning", THU_AM],
    ["naturally Thursday afternoon", THU_PM],
    ["readily Thursday morning", THU_AM],
    ["can't wait Thursday morning", THU_AM],
    ["no doubt Thursday afternoon", THU_PM],
    ["Thursday morning if possible", THU_AM],
    ["something sooner if possible", "I need something sooner"],
    ["as soon as possible", "I need something sooner"],
    ["how about Thursday morning", THU_AM],
    ["Thursday morning is out, Thursday afternoon", THU_PM],
    ["don't book my daughter Thursday morning, Thursday afternoon", null],
    ["not Thursday morning, Thursday afternoon instead", THU_PM],
  ]);
  await page.getByRole("button", { name: "Thursday morning works", exact: true }).click();
  await matrix(page, "confirm D13+unseen", [
    ["in a way book it", null],
    ["weather permitting book it", null],
    ["I suspect yes", null],
    ["book it is out", null],
    ["yes, that's perfect", "Yes, that's perfect"],
    ["definitely book it", "Yes — please book it"],
  ]);
  await ctx.close();
}

/* ---- B: negotiation — D13 QA + unseen + preserved ---- */
{
  const { ctx, page } = await newPage({});
  await mayaToNegotiation(page);
  await matrix(page, "neg D13 QA", [
    ["at a guess ten", null],
    ["chances are four instead", null],
    ["I assume ten", null],
    ["for all I know ten", null],
    ["all being well four instead", null],
    ["fingers crossed ten", null],
    ["from what I hear ten", null],
    ["subject to my shift ten", null],
    ["provided I get cover four instead", null],
    ["ten if I can make it", null],
    ["ten is out", null],
  ], negKind);
  await matrix(page, "neg unseen", [
    ["weather permitting ten", null],
    ["unless work runs late four instead", null],
    ["odds are ten", null],
    ["my hunch is four instead", null],
    ["pending my rota ten", null],
    ["I believe ten", null],
    ["leaning towards four instead", null],
    ["ten or so", null],
    ["around ten", null],
    ["tenish", null],
    ["call my wife at ten", null],
    ["four is impossible", null],
    ["ten is not an option", null],
    ["at a guess yes", null],
    ["maybe no callback", null],
    ["I suspect no thanks", null],
  ], negKind);
  await matrix(page, "neg preserved", [
    ["ten", "alt"],
    ["definitely ten", "alt"],
    ["surely four instead", null], // four = alt only when consistent; today-offer alt is tomorrow 10
    ["no problem ten", "alt"],
    ["can't wait tomorrow morning", "alt"],
    ["no doubt tomorrow morning", "alt"],
    ["ten is out, three", "agree"],
    ["could we do tomorrow at 10:00 a.m. instead", "alt"],
    ["yes", "agree"],
    ["don't add it", "decline"],
    ["no thanks", "decline"],
    ["definitely no callback", "decline"],
    ["not three, not ten either", null],
  ], negKind);
  /* E2E: hedged/trailing utterances advance nothing, store nothing */
  const before = await tickets(page);
  for (const phrase of ["at a guess ten", "ten is out", "weather permitting ten"]) {
    await speak(page, phrase);
    const body = await page.locator("body").innerText();
    check(`voice '${phrase}' beat stays + clarify`,
      body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
  }
  const ts = await tickets(page);
  check("voice hedges: no callback/status change",
    JSON.stringify(ts.map(t => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map(t => [t.status, t.callbackAt ?? null])),
    JSON.stringify(ts.map(t => [t.status, t.callbackAt])));
  await ctx.close();
}

/* ---- C: Jordan first-visit + Sam branch ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jordan intent D13+unseen", [
    ["with luck a new patient", null],
    ["I imagine a first visit", null],
    ["weather permitting a new patient", null],
    ["I'd like to book a first visit", "I'd like to book a first visit"],
  ]);
  await page.getByRole("button", { name: "I'm a new patient", exact: true }).click();
  await page.getByRole("button", { name: "Jordan Lee", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jordan slot D13", [
    ["don't book my daughter in for Thursday morning", null],
    ["book my son Thursday afternoon", null],
    ["chances are Thursday morning", null],
    ["Thursday afternoon is out", null],
  ]);
  /* E2E third-party stays on slot beat */
  await speak(page, "don't book my daughter in for Thursday morning");
  const body = await page.locator("body").innerText();
  check("voice third-party booking stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "sam D13+unseen", [
    ["don't move the appointment I have to Thursday afternoon", null],
    ["I suspect cancel it", null],
    ["I imagine reschedule", null],
    ["weather permitting cancel it", null],
    ["don't move the appointment I have to Thursday afternoon, Thursday morning", "Move it to Thursday morning"],
    ["move the appointment I have to Thursday afternoon", "Move it to Thursday afternoon"],
    ["cancel it, please", "Cancel it, please"],
    ["definitely cancel it", "Cancel it, please"],
  ]);
  await speak(page, "don't move the appointment I have to Thursday afternoon");
  const body = await page.locator("body").innerText();
  check("voice relative-clause negation stays + clarify", /didn't match/.test(body) && body.includes("Move it to Thursday morning"));
  const ts = await tickets(page);
  check("voice relative-clause negation: no booking/callback stored",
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
  await matrix(page, "handoff D13+unseen", [
    ["with luck get someone", null],
    ["weather permitting get someone", null],
    ["I suspect get someone", null],
    ["a person is out", "No, let's keep going"],
    ["yes, please get someone on the line", "Yes, get someone on the line"],
    ["don't get someone", "No, let's keep going"],
    ["no doubt, get someone", "Yes, get someone on the line"],
  ]);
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
  for (const phrase of ["chances are a different time", "weather permitting a different time", "don't change it, don't confirm it"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback booked '${phrase}' stays`, /CONNECTED|Connected/.test(body) && /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback booked hedges: still Scheduled, not completed", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "a different time is out");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked 'a different time is out' confirms -> Resolved", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({})] });
  await openCallback(page);
  await speak(page, "Thursday is out");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("callback booked 'Thursday is out' -> different time, stays Scheduled",
    ts[0].status === "Scheduled" && /different time/.test(ts[0].outcome || ""), JSON.stringify([ts[0].status, ts[0].outcome]));
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  for (const phrase of ["in a way book it", "on balance help with something else", "book Thursday is out", "help is impossible", "book my daughter Thursday"]) {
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

/* ---- F: 390px + console ---- */
{
  const { ctx, page } = await newPage({ width: 390 });
  await mayaToNegotiation(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("390px zero overflow at negotiation", overflow <= 0, String(overflow));
  await ctx.close();
}
const realErrors = consoleErrors.filter((e) => !/pip-demo\.gif|pip-mascot\.gif|Failed to load resource/.test(e));
check("zero in-app console/page errors", realErrors.length === 0, realErrors.join(" ; ").slice(0, 300));

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
